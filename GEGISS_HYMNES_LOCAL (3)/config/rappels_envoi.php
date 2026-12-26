<?php
declare(strict_types=1);

/**
 * GEGISS - envoi des RAPPELS par e-mail (meme telephone ferme) : activites / evenements des 36 prochaines heures,
 * aux membres qui ont active les rappels dans leur espace membre. Un seul e-mail par membre et par activite.
 * Lancement : planificateur Windows (RAPPELS_PLANIFIER.bat) toutes les heures. Jamais appele par le navigateur.
 */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/courrier.php';

$pdo = g_db();
if (g_is_pg($pdo)) { g_query($pdo, "SELECT set_config('app.scope', 'all', false)"); }
$cf = cr_mail_conf();
if ($cf['transport'] === '') { fwrite(STDOUT, "Messagerie non configuree : lancez CONFIGURER_MESSAGERIE.bat puis relancez.\n"); exit(2); }
date_default_timezone_set(cr_cfg('FUSEAU', 'Africa/Kinshasa'));
$now = time(); $envoyes = 0; $deja = 0; $ev = [];

try {
    $rows = g_query($pdo, 'SELECT r.member_id, r.church_id, r.email, m.full_name, c.nom AS eglise FROM member_reminders r JOIN members m ON m.id = r.member_id LEFT JOIN churches c ON c.id = r.church_id WHERE r.active = ?', [true])->fetchAll();
} catch (Throwable $e) { fwrite(STDOUT, "Table des rappels absente : relancez la mise a jour GEGISS.\n"); exit(3); }

foreach ($rows as $r) {
    $cid = (int) $r['church_id'];
    if (!isset($ev[$cid])) {
        $ev[$cid] = [];
        foreach (g_query($pdo, "SELECT data FROM app_records WHERE church_id = ? AND coll IN ('acts','ev50')", [$cid])->fetchAll() as $x) {
            $d = is_string($x['data']) ? json_decode($x['data'], true) : $x['data'];
            if (!is_array($d) || (($d['st'] ?? '') === 'Annulé')) { continue; }
            $date = substr((string) ($d['date'] ?? ''), 0, 10);
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) { continue; }
            $h = (string) ($d['h'] ?? $d['heure'] ?? '');
            $hh = preg_match('/^(\d{1,2})[:h](\d{2})/', $h, $m) ? sprintf('%02d:%02d', (int) $m[1], (int) $m[2]) : '08:00';
            $ts = strtotime($date . ' ' . $hh . ':00');
            if ($ts === false || $ts < $now || $ts - $now > 36 * 3600) { continue; }
            $ev[$cid][] = ['ts' => $ts, 'date' => $date, 'h' => $h, 'titre' => mb_substr((string) ($d['titre'] ?? $d['nom'] ?? $d['objet'] ?? 'Activite'), 0, 120), 'lieu' => mb_substr((string) ($d['lieu'] ?? ''), 0, 100)];
        }
    }
    foreach ($ev[$cid] as $e) {
        $ref = substr(sha1($cid . '|' . $e['date'] . '|' . $e['titre']), 0, 40);
        if (g_query($pdo, 'SELECT 1 FROM member_reminder_log WHERE member_id = ? AND ref = ?', [(int) $r['member_id'], $ref])->fetchColumn()) { $deja++; continue; }
        $quand = implode('/', array_reverse(explode('-', $e['date']))) . ($e['h'] !== '' ? ' a ' . $e['h'] : '');
        $body = 'Bonjour ' . $r['full_name'] . ",\n\nRappel de votre eglise" . ($r['eglise'] ? ' (' . $r['eglise'] . ')' : '') . " :\n\n  " . $e['titre'] . "\n  Le " . $quand . ($e['lieu'] !== '' ? "\n  Lieu : " . $e['lieu'] : '') . "\n\nPour ne plus recevoir ces e-mails, desactivez les rappels dans votre espace membre GEGISS.\n";
        cr_send_mail((string) $r['email'], 'Rappel : ' . $e['titre'] . ' - ' . $quand, $body, 'RAPPEL-' . (int) $r['member_id']);
        g_query($pdo, 'INSERT INTO member_reminder_log (member_id, ref) VALUES (?,?) ON CONFLICT DO NOTHING', [(int) $r['member_id'], $ref]);
        $envoyes++;
    }
}
fwrite(STDOUT, date('d/m/Y H:i') . " : $envoyes rappel(s) envoye(s), $deja deja envoye(s), " . count($rows) . " membre(s) abonne(s).\n");
