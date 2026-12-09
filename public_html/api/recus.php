<?php
declare(strict_types=1);

/**
 * GEGISS - Recus Dimes et Offrandes (V02/12-G) : registre partage, numerotation automatique 000001... PAR EGLISE.
 *   Public (jeton d'application) :  POST a=verifier {church_id, no, code}  -> authenticite d'un recu (nom abrege + montants)
 *   Personnel (X-User-Token, droit « finance ») :
 *     GET  a=list [church_id]
 *     POST a=emit  {church_id?, recus:[{nom, mid?, adr?, egl?, from, to, natures, by:{DEV:{dime,off,aut}}}]}  -> attribue les numeros (idempotent par donateur+periode+natures)
 *     POST a=send  {no, canal: app|mail|whatsapp, church_id?}  -> rend le recu visible dans l'espace du membre / l'envoie par e-mail / prepare le message WhatsApp
 * Le numero est attribue par le serveur sous verrou : jamais deux fois le meme numero dans une eglise.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';
require_once dirname(__DIR__, 2) . '/config/courrier.php';
require_once dirname(__DIR__, 2) . '/config/fedauth.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$act = (string) ($_GET['a'] ?? '');
if (g_is_pg($pdo)) { g_query($pdo, "SELECT set_config('app.scope', 'all', false)"); }

const RC_MAX = 300;

function rc_clean_by($by): array
{
    if (!is_array($by)) { g_fail(422, 'Montants invalides.'); }
    $o = [];
    foreach ($by as $dev => $v) {
        $dev = strtoupper(trim((string) $dev));
        if (!preg_match('/^[A-Z$]{1,5}$/', $dev) || !is_array($v)) { g_fail(422, 'Devise invalide.'); }
        $row = [];
        foreach (['dime', 'off', 'aut'] as $k) {
            $x = $v[$k] ?? 0;
            if (!is_numeric($x) || (float) $x < 0 || (float) $x > 1e11) { g_fail(422, 'Montant invalide.'); }
            $row[$k] = round((float) $x, 2);
        }
        if (array_sum($row) > 0) { $o[$dev] = $row; }
    }
    if (!$o) { g_fail(422, 'Un reçu doit contenir au moins un montant.'); }
    ksort($o);
    return $o;
}
function rc_code(int $church, int $no, string $key, string $from, string $to, array $by): string
{
    $h = hash_hmac('sha256', $church . '|' . $no . '|' . $key . '|' . $from . '|' . $to . '|' . json_encode($by), fed_secret());
    return strtoupper(substr($h, 0, 10));
}
function rc_total(array $by): array { $t = []; foreach ($by as $d => $v) { $t[$d] = round($v['dime'] + $v['off'] + $v['aut'], 2); } return $t; }
function rc_out(array $r): array
{
    $by = json_decode((string) $r['amounts'], true) ?: [];
    return ['no' => (int) $r['receipt_no'], 'church_id' => (int) $r['church_id'], 'mid' => $r['member_id'] !== null ? (int) $r['member_id'] : null, 'nom' => $r['donor_name'], 'adr' => (string) ($r['address'] ?? ''),
        'egl' => (string) ($r['church_label'] ?? ''), 'from' => substr((string) $r['period_from'], 0, 10), 'to' => substr((string) $r['period_to'], 0, 10), 'natures' => $r['natures'], 'by' => $by, 'tot' => rc_total($by),
        'code' => $r['verify_code'], 'date' => substr((string) $r['created_at'], 0, 10), 'envoye' => $r['sent_at'] ? substr((string) $r['sent_at'], 0, 10) : null, 'mail' => $r['mail_at'] ? substr((string) $r['mail_at'], 0, 10) : null];
}
function rc_text(array $o, string $url): string
{
    $fm = static fn ($n) => number_format((float) $n, 2, ',', ' ');
    $l = ['REÇU DÎMES ET OFFRANDES N° ' . str_pad((string) $o['no'], 6, '0', STR_PAD_LEFT), $o['egl'], 'Nom : ' . $o['nom'], 'Période : ' . $o['from'] . ' au ' . $o['to']];
    foreach ($o['by'] as $d => $v) {
        $l[] = '[' . $d . '] Dîme : ' . $fm($v['dime']) . ' | Offrandes combinées : ' . $fm($v['off']) . ' | Autres : ' . $fm($v['aut']) . ' | Total : ' . $fm($o['tot'][$d]);
    }
    $l[] = 'Code de vérification : ' . $o['code'] . ($url !== '' ? "\nVérifier : " . $url : '');
    $l[] = 'Reçu avec remerciements.';
    return implode("\n", $l);
}
function rc_url(array $o): string
{
    $b = rtrim(g_env('APP_URL', ''), '/');
    return $b === '' ? '' : $b . '/?recu=' . $o['church_id'] . '-' . $o['no'] . '-' . $o['code'];
}
function rc_sel(): string { return 'SELECT * FROM donation_receipts'; }

/* ---------- public : verification d'authenticite ---------- */
if ($act === 'verifier' && $method === 'POST') {
    if (g_rate_count('recu_ver:' . g_client_ip(), 3600) > 60) { g_fail(429, 'Trop de vérifications. Réessayez plus tard.'); }
    $in = g_input();
    $ch = g_int($in['church_id'] ?? null, 'church_id', 1, 2147483647);
    $no = g_int($in['no'] ?? null, 'no', 1, 2147483647);
    $code = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string) ($in['code'] ?? '')));
    $r = g_query($pdo, rc_sel() . ' WHERE church_id = ? AND receipt_no = ?', [$ch, $no])->fetch();
    if (!$r || !hash_equals((string) $r['verify_code'], $code)) { g_json(200, ['ok' => true, 'valide' => false]); }
    $o = rc_out($r);
    $p = preg_split('/\s+/', trim((string) $o['nom']));
    $nom = ($p[0] ?? '') . (count($p) > 1 ? ' ' . mb_substr((string) end($p), 0, 1) . '.' : '');
    g_json(200, ['ok' => true, 'valide' => true, 'no' => $o['no'], 'nom' => $nom, 'egl' => $o['egl'], 'from' => $o['from'], 'to' => $o['to'], 'tot' => $o['tot'], 'date' => $o['date']]);
}

/* ---------- personnel ---------- */
$U = ua_user($pdo);
if ($act === 'list' && $method === 'GET') {
    if (!ua_can($U, 'finance', 'view')) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' recus.view'); g_fail(403, 'Accès refusé : droit « finance » non accordé.'); }
    $church = ua_church_scope($U, $_GET['church_id'] ?? null);
    $rows = $church === null ? g_query($pdo, rc_sel() . ' ORDER BY church_id, receipt_no DESC LIMIT 2000')->fetchAll() : g_query($pdo, rc_sel() . ' WHERE church_id = ? ORDER BY receipt_no DESC LIMIT 2000', [$church])->fetchAll();
    g_json(200, ['ok' => true, 'recus' => array_map('rc_out', $rows)]);
}
if ($method !== 'POST' || !in_array($act, ['emit', 'send'], true)) { g_fail(404, 'Action inconnue.'); }
if (!ua_can($U, 'finance', 'add')) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' recus.add'); g_fail(403, 'Accès refusé : droit « finance / ajouter » non accordé.'); }
$in = g_input(1000000);
$church = ua_church_write($pdo, $U, $in['church_id'] ?? null);
if ($church === null) { g_fail(422, 'Choisissez d\'abord l\'église concernée (church_id).'); }

if ($act === 'emit') {
    $L = $in['recus'] ?? null;
    if (!is_array($L) || !$L || count($L) > RC_MAX) { g_fail(422, 'Liste de reçus invalide (1 à ' . RC_MAX . ').'); }
    $out = g_tx($pdo, function () use ($pdo, $L, $church, $U) {
        g_query($pdo, 'SELECT pg_advisory_xact_lock(?)', [900000 + $church]);
        $res = [];
        foreach ($L as $x) {
            if (!is_array($x)) { g_fail(422, 'Reçu invalide.'); }
            $nom = mb_substr(trim((string) ($x['nom'] ?? '')), 0, 200);
            $from = (string) ($x['from'] ?? ''); $to = (string) ($x['to'] ?? '');
            if ($nom === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $to) || $from > $to) { g_fail(422, 'Nom ou période invalide.'); }
            $nat = in_array($x['natures'] ?? 'tout', ['tout', 'dime', 'off', 'aut'], true) ? (string) ($x['natures'] ?? 'tout') : 'tout';
            $by = rc_clean_by($x['by'] ?? null);
            $key = ua_norm($nom);
            $mid = null;
            if (isset($x['mid']) && $x['mid'] !== '' && $x['mid'] !== null) {
                $q = g_query($pdo, 'SELECT id FROM members WHERE church_id = ? AND (legacy_id = ? OR id::text = ?)', [$church, (string) $x['mid'], (string) $x['mid']])->fetchColumn();
                $mid = $q ? (int) $q : null;
            }
            if ($mid === null) { $q = g_query($pdo, 'SELECT id FROM members WHERE church_id = ? AND lower(btrim(full_name)) = lower(?) LIMIT 1', [$church, $nom])->fetchColumn(); $mid = $q ? (int) $q : null; }
            $ex = g_query($pdo, rc_sel() . ' WHERE church_id = ? AND donor_key = ? AND period_from = ? AND period_to = ? AND natures = ?', [$church, $key, $from, $to, $nat])->fetch();
            if ($ex) {
                $no = (int) $ex['receipt_no'];
                g_query($pdo, 'UPDATE donation_receipts SET amounts = ?, verify_code = ?, member_id = COALESCE(?, member_id), address = ?, church_label = ? WHERE id = ?',
                    [json_encode($by), rc_code($church, $no, $key, $from, $to, $by), $mid, mb_substr((string) ($x['adr'] ?? ''), 0, 250), mb_substr((string) ($x['egl'] ?? ''), 0, 200), (int) $ex['id']]);
                $id = (int) $ex['id'];
            } else {
                $no = (int) g_query($pdo, 'SELECT COALESCE(MAX(receipt_no), 0) + 1 FROM donation_receipts WHERE church_id = ?', [$church])->fetchColumn();
                g_query($pdo, 'INSERT INTO donation_receipts (church_id, receipt_no, member_id, donor_name, donor_key, address, church_label, period_from, period_to, natures, amounts, verify_code, issued_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
                    [$church, $no, $mid, $nom, $key, mb_substr((string) ($x['adr'] ?? ''), 0, 250), mb_substr((string) ($x['egl'] ?? ''), 0, 200), $from, $to, $nat, json_encode($by), rc_code($church, $no, $key, $from, $to, $by), (int) $U['id']]);
                $id = (int) g_query($pdo, 'SELECT id FROM donation_receipts WHERE church_id = ? AND receipt_no = ?', [$church, $no])->fetchColumn();
            }
            $res[] = rc_out(g_query($pdo, rc_sel() . ' WHERE id = ?', [$id])->fetch());
        }
        return $res;
    });
    g_json(200, ['ok' => true, 'recus' => $out]);
}

/* send */
$no = g_int($in['no'] ?? null, 'no', 1, 2147483647);
$canal = (string) ($in['canal'] ?? 'app');
$r = g_query($pdo, rc_sel() . ' WHERE church_id = ? AND receipt_no = ?', [$church, $no])->fetch();
if (!$r) { g_fail(404, 'Reçu introuvable.'); }
if ($r['member_id'] === null) { g_fail(422, 'Ce donateur n\'est pas enregistré comme membre : envoi impossible.'); }
$m = g_query($pdo, 'SELECT full_name, phone, email FROM members WHERE id = ? AND church_id = ?', [(int) $r['member_id'], $church])->fetch();
if (!$m) { g_fail(404, 'Membre introuvable.'); }
$o = rc_out($r);
if ($canal === 'mail') {
    $mail = trim((string) ($m['email'] ?? ''));
    if (!filter_var($mail, FILTER_VALIDATE_EMAIL)) { g_fail(422, 'Ce membre n\'a pas d\'adresse e-mail valide dans sa fiche.'); }
    cr_send_mail($mail, 'Votre reçu Dîmes et Offrandes n° ' . str_pad((string) $no, 6, '0', STR_PAD_LEFT), rc_text($o, rc_url($o)), 'RECU-' . $no);
    g_query($pdo, 'UPDATE donation_receipts SET sent_at = COALESCE(sent_at, CURRENT_TIMESTAMP), mail_at = CURRENT_TIMESTAMP, sent_by = ? WHERE id = ?', [(int) $U['id'], (int) $r['id']]);
    g_json(200, ['ok' => true, 'canal' => 'mail']);
}
g_query($pdo, 'UPDATE donation_receipts SET sent_at = COALESCE(sent_at, CURRENT_TIMESTAMP), sent_by = ? WHERE id = ?', [(int) $U['id'], (int) $r['id']]);
if ($canal === 'whatsapp') {
    $tel = preg_replace('/\D/', '', (string) ($m['phone'] ?? ''));
    if (strlen($tel) < 8) { g_fail(422, 'Ce membre n\'a pas de numéro de téléphone valide.'); }
    g_json(200, ['ok' => true, 'canal' => 'whatsapp', 'tel' => $tel, 'texte' => rc_text($o, rc_url($o))]);
}
g_json(200, ['ok' => true, 'canal' => 'app']);
