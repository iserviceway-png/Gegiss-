<?php
declare(strict_types=1);

/**
 * GEGISS - Acces « Chorale » et « École du Sabbat » depuis la page de connexion (V02/12-H).
 *   Public (jeton d'application) :
 *     GET  a=liste&kind=chorale                      -> toutes les chorales enregistrées sur le serveur
 *     GET  a=liste&kind=ecole[&church_id=N]          -> églises ayant des accès École du Sabbat / identifiants (moniteurs, secrétaires)
 *     POST a=login {kind, ref_id|acces_id, pin}      -> jeton d'espace (8 h) limité à UNE chorale / UNE classe
 *     GET  a=data  (en-tête X-Space-Token)           -> données de CET espace uniquement (jamais celles d'une autre chorale/classe)
 *   Superadmin (X-User-Token) :
 *     GET  a=admin                                   -> chorales, classes, accès enregistrés (sans les codes)
 *     POST a=acces_set {kind, ref_id, role, pin}     -> enregistre / change un code ; POST a=acces_del {id} ; POST a=acces_actif {id, actif}
 *     GET  a=mail_etat ; POST a=mail_test {to}       -> état de la messagerie et e-mail de test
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

const ES_ROLES = [
    'chorale' => ['president' => 'Président', 'tresorier' => 'Trésorier', 'secretaire' => 'Secrétaire'],
    'ecole'   => ['moniteur' => 'Moniteur', 'secretaire' => 'Secrétaire'],
];
function es_kind(mixed $k): string { $k = (string) $k; if (!isset(ES_ROLES[$k])) { g_fail(422, 'Type d\'espace inconnu.'); } return $k; }
function es_b64(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function es_token(array $p): string { $p['exp'] = time() + 8 * 3600; $b = es_b64(json_encode($p)); return $b . '.' . hash_hmac('sha256', $b, fed_secret()); }
function es_read(): array
{
    $t = (string) ($_SERVER['HTTP_X_SPACE_TOKEN'] ?? '');
    $p = explode('.', $t);
    if (count($p) !== 2 || !hash_equals(hash_hmac('sha256', $p[0], fed_secret()), $p[1])) { g_fail(401, 'Session d\'espace invalide. Reconnectez-vous.'); }
    $d = json_decode((string) base64_decode(strtr($p[0], '-_', '+/')), true);
    if (!is_array($d) || (int) ($d['exp'] ?? 0) < time()) { g_fail(401, 'Session d\'espace expirée. Reconnectez-vous.'); }
    return $d;
}
function es_pin(mixed $p): string
{
    $p = trim((string) $p);
    if (!preg_match('/^\d{4,8}$/', $p)) { g_fail(422, 'Le code doit comporter 4 à 8 chiffres.'); }
    return $p;
}

/** Chorales présentes dans les enregistrements de l'application (Musique) mais pas encore dans la table « choirs » : on les crée (rien n'est supprimé ni modifié). */
function es_sync_choirs(PDO $pdo): int
{
    $n = 0;
    try {
        $rows = g_query($pdo, "SELECT DISTINCT a.church_id, btrim(a.data->>'nom') AS nom FROM app_records a WHERE a.coll IN ('musChoeurs','choList') AND COALESCE(btrim(a.data->>'nom'),'') <> '' AND NOT EXISTS (SELECT 1 FROM choirs c WHERE c.church_id = a.church_id AND lower(btrim(c.name)) = lower(btrim(a.data->>'nom')))")->fetchAll();
        foreach ($rows as $r) { g_query($pdo, 'SELECT gm_chorale(?, ?)', [(int) $r['church_id'], $r['nom']]); $n++; }
    } catch (Throwable $e) { /* table ou fonction absente : sans effet */ }
    return $n;
}

/* ---------- public ---------- */
if ($act === 'liste' && $method === 'GET') {
    $kind = es_kind($_GET['kind'] ?? '');
    if ($kind === 'chorale') {
        es_sync_choirs($pdo);
        $rows = g_query($pdo, 'SELECT c.id, c.name, e.id AS church_id, e.nom FROM choirs c JOIN churches e ON e.id = c.church_id ORDER BY lower(e.nom), lower(c.name)')->fetchAll();
        g_json(200, ['ok' => true, 'items' => array_map(static fn ($r) => ['id' => (int) $r['id'], 'nom' => $r['name'], 'eglise' => $r['nom'], 'church_id' => (int) $r['church_id']], $rows)]);
    }
    if (!isset($_GET['church_id']) || $_GET['church_id'] === '') {
        $rows = g_query($pdo, "SELECT DISTINCT e.id, e.nom FROM portal_space_access a JOIN churches e ON e.id = a.church_id WHERE a.kind = 'ecole' AND a.active = TRUE ORDER BY e.nom")->fetchAll();
        g_json(200, ['ok' => true, 'eglises' => array_map(static fn ($r) => ['id' => (int) $r['id'], 'nom' => $r['nom']], $rows)]);
    }
    $ch = g_int($_GET['church_id'], 'church_id', 1, 2147483647);
    $rows = g_query($pdo, "SELECT id, role, ref_name FROM portal_space_access WHERE kind = 'ecole' AND church_id = ? AND active = TRUE ORDER BY lower(ref_name), role", [$ch])->fetchAll();
    g_json(200, ['ok' => true, 'items' => array_map(static fn ($r) => ['id' => (int) $r['id'], 'label' => ES_ROLES['ecole'][$r['role']] . ' — ' . $r['ref_name']], $rows)]);
}

if ($act === 'login' && $method === 'POST') {
    $ip = g_client_ip();
    if (g_rate_count('es_ip:' . $ip, 900) > 25) { g_fail(429, 'Trop de tentatives. Réessayez dans quelques minutes.'); }
    $in = g_input();
    $kind = es_kind($in['kind'] ?? '');
    $pin = trim((string) ($in['pin'] ?? ''));
    $bad = static function () use ($kind, $ip): void { g_security_log('space_login_fail', $kind . ' ip=' . $ip); g_fail(401, 'Identifiant ou code incorrect.'); };
    if ($kind === 'chorale') {
        $ref = g_int($in['ref_id'] ?? null, 'ref_id', 1, 2147483647);
        if (g_rate_count('es_ref:c' . $ref, 900) > 10) { g_fail(429, 'Trop de tentatives pour cette chorale. Réessayez dans 15 minutes.'); }
        $rows = g_query($pdo, "SELECT * FROM portal_space_access WHERE kind = 'chorale' AND ref_id = ? AND active = TRUE", [$ref])->fetchAll();
    } else {
        $aid = g_int($in['acces_id'] ?? null, 'acces_id', 1, 2147483647);
        if (g_rate_count('es_ref:a' . $aid, 900) > 10) { g_fail(429, 'Trop de tentatives pour cet identifiant. Réessayez dans 15 minutes.'); }
        $rows = g_query($pdo, "SELECT * FROM portal_space_access WHERE kind = 'ecole' AND id = ? AND active = TRUE", [$aid])->fetchAll();
    }
    $hit = null;
    foreach ($rows as $r) { if ($pin !== '' && password_verify($pin, (string) $r['pin_hash'])) { $hit = $r; break; } }
    if (!$hit) { $bad(); }
    g_query($pdo, 'UPDATE portal_space_access SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [(int) $hit['id']]);
    $eg = (string) g_query($pdo, 'SELECT nom FROM churches WHERE id = ?', [(int) $hit['church_id']])->fetchColumn();
    g_json(200, ['ok' => true, 'token' => es_token(['k' => $kind, 'ch' => (int) $hit['church_id'], 'ref' => (int) $hit['ref_id'], 'role' => $hit['role'], 'aid' => (int) $hit['id']]),
        'kind' => $kind, 'role' => $hit['role'], 'role_label' => ES_ROLES[$kind][$hit['role']], 'nom' => $hit['ref_name'], 'eglise' => $eg]);
}

if ($act === 'data' && $method === 'GET') {
    $S = es_read();
    $ch = (int) $S['ch']; $ref = (int) $S['ref']; $role = (string) $S['role'];
    $ok = g_query($pdo, 'SELECT 1 FROM portal_space_access WHERE id = ? AND active = TRUE', [(int) $S['aid']])->fetchColumn();
    if (!$ok) { g_fail(401, 'Cet accès a été désactivé.'); }
    $eg = (string) g_query($pdo, 'SELECT nom FROM churches WHERE id = ?', [$ch])->fetchColumn();
    if ($S['k'] === 'chorale') {
        $c = g_query($pdo, 'SELECT id, name FROM choirs WHERE id = ? AND church_id = ?', [$ref, $ch])->fetch();
        if (!$c) { g_fail(404, 'Chorale introuvable.'); }
        $out = ['kind' => 'chorale', 'role' => $role, 'role_label' => ES_ROLES['chorale'][$role], 'nom' => $c['name'], 'eglise' => $eg, 'tabs' => []];
        $out['choristes'] = array_map(static fn ($r) => ['nom' => $r['full_name'], 'voix' => $r['voice'], 'statut' => $r['status']], g_query($pdo, 'SELECT full_name, voice, status FROM choir_members WHERE choir_id = ? ORDER BY lower(full_name) LIMIT 500', [$ref])->fetchAll());
        $out['tabs'][] = 'choristes';
        if ($role === 'president' || $role === 'secretaire') {
            $out['presences'] = array_map(static fn ($r) => ['date' => substr((string) $r['d'], 0, 10), 'presents' => (int) $r['p'], 'total' => (int) $r['n']], g_query($pdo, 'SELECT rehearsal_date AS d, sum(CASE WHEN present THEN 1 ELSE 0 END) AS p, count(*) AS n FROM choir_attendance WHERE choir_id = ? GROUP BY rehearsal_date ORDER BY rehearsal_date DESC LIMIT 24', [$ref])->fetchAll());
            $out['pv'] = array_map(static fn ($r) => ['date' => substr((string) $r['meeting_date'], 0, 10), 'auteur' => $r['author'], 'texte' => mb_substr((string) $r['content'], 0, 1500)], g_query($pdo, 'SELECT meeting_date, author, content FROM choir_minutes WHERE choir_id = ? ORDER BY meeting_date DESC, id DESC LIMIT 15', [$ref])->fetchAll());
            array_push($out['tabs'], 'presences', 'pv');
        }
        if ($role === 'president' || $role === 'tresorier') {
            $out['contributions'] = array_map(static fn ($r) => ['date' => substr((string) $r['paid_on'], 0, 10), 'libelle' => $r['label'], 'montant' => (float) $r['amount'], 'devise' => $r['currency']], g_query($pdo, 'SELECT paid_on, label, amount, currency FROM choir_contributions WHERE choir_id = ? ORDER BY paid_on DESC, id DESC LIMIT 100', [$ref])->fetchAll());
            $out['solde'] = array_map(static fn ($r) => ['devise' => $r['currency'], 'total' => (float) $r['t']], g_query($pdo, 'SELECT currency, sum(amount) AS t FROM choir_contributions WHERE choir_id = ? GROUP BY currency ORDER BY currency', [$ref])->fetchAll());
            $out['tabs'][] = 'finances';
        }
        g_json(200, ['ok' => true] + $out);
    }
    $c = g_query($pdo, 'SELECT id, name, class_date, member_ids, amount_usd, amount_cdf, remarks FROM sabbath_classes WHERE id = ? AND church_id = ?', [$ref, $ch])->fetch();
    if (!$c) { g_fail(404, 'Classe introuvable.'); }
    $mem = g_query($pdo, 'SELECT m.full_name FROM members m WHERE m.church_id = ? AND jsonb_exists((SELECT member_ids FROM sabbath_classes WHERE id = ?), m.legacy_id) ORDER BY lower(m.full_name) LIMIT 300', [$ch, $ref])->fetchAll();
    $rap = g_query($pdo, 'SELECT report_date, content FROM sabbath_class_reports WHERE church_id = ? AND class_id = ? ORDER BY report_date DESC, id DESC LIMIT 20', [$ch, $ref])->fetchAll();
    g_json(200, ['ok' => true, 'kind' => 'ecole', 'role' => $role, 'role_label' => ES_ROLES['ecole'][$role], 'nom' => $c['name'], 'eglise' => $eg, 'tabs' => ['classe', 'rapports'],
        'classe' => ['date' => $c['class_date'] ? substr((string) $c['class_date'], 0, 10) : null, 'remarques' => $c['remarks'], 'usd' => $c['amount_usd'] !== null ? (float) $c['amount_usd'] : null, 'cdf' => $c['amount_cdf'] !== null ? (float) $c['amount_cdf'] : null],
        'membres' => array_map(static fn ($r) => $r['full_name'], $mem),
        'rapports' => array_map(static function ($r) { $x = is_string($r['content']) ? (json_decode($r['content'], true) ?: []) : (array) $r['content']; return ['date' => substr((string) $r['report_date'], 0, 10), 'contenu' => $x]; }, $rap)]);
}

if ($act === 'add' && $method === 'POST') {
    $S = es_read();
    $ch = (int) $S['ch']; $ref = (int) $S['ref']; $role = (string) $S['role'];
    if (!g_query($pdo, 'SELECT 1 FROM portal_space_access WHERE id = ? AND active = TRUE', [(int) $S['aid']])->fetchColumn()) { g_fail(401, 'Cet accès a été désactivé.'); }
    if (g_rate_count('es_add:' . (int) $S['aid'], 600) > 40) { g_fail(429, 'Trop d\'enregistrements. Patientez quelques minutes.'); }
    $in = g_input();
    $type = (string) ($in['type'] ?? '');
    $T = static fn (string $k, int $n): string => mb_substr(trim((string) ($in[$k] ?? '')), 0, $n);
    $date = $T('date', 10); if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) { $date = date('Y-m-d'); }
    $rid = 'esp' . bin2hex(random_bytes(6)); $ts = (int) round(microtime(true) * 1000);
    if ($S['k'] === 'chorale') {
        $c = g_query($pdo, 'SELECT name FROM choirs WHERE id = ? AND church_id = ?', [$ref, $ch])->fetch();
        if (!$c) { g_fail(404, 'Chorale introuvable.'); }
        if (!in_array($role, ['president', 'secretaire'], true)) { g_fail(403, 'Votre fonction ne permet pas cet enregistrement.'); }
        if ($type === 'pv') {
            $d = ['id' => $rid, 'chorale' => $c['name'], 'date' => $date, 'ordre' => $T('ordre', 2000), 'delib' => $T('delib', 4000), 'decis' => $T('decis', 4000), 'par' => ES_ROLES['chorale'][$role] . ' (espace chorale)', 'ts' => $ts];
            if ($d['ordre'] . $d['delib'] . $d['decis'] === '') { g_fail(422, 'Renseignez au moins un champ du procès-verbal.'); }
            $coll = 'choPv';
        } elseif ($type === 'choriste') {
            $nom = $T('nom', 120); if ($nom === '') { g_fail(422, 'Le nom du choriste est requis.'); }
            $d = ['id' => $rid, 'nom' => $nom, 'chorale' => $c['name'], 'voix' => $T('voix', 30), 'statut' => 'Actif', 'dateEntree' => $date, 'ts' => $ts];
            $coll = 'choChoristes';
        } else { g_fail(422, 'Type d\'enregistrement inconnu.'); }
    } else {
        if ($type !== 'rapport') { g_fail(422, 'Type d\'enregistrement inconnu.'); }
        $cl = g_query($pdo, 'SELECT legacy_id, name FROM sabbath_classes WHERE id = ? AND church_id = ?', [$ref, $ch])->fetch();
        if (!$cl) { g_fail(404, 'Classe introuvable.'); }
        $cid = g_query($pdo, "SELECT rid FROM app_records WHERE church_id = ? AND coll = 'ecoClasses' AND gm_cle(church_id, rid) = ? LIMIT 1", [$ch, (string) $cl['legacy_id']])->fetchColumn();
        if (!$cid) { g_fail(409, 'Cette classe n\'est pas encore synchronisée par le secrétariat.'); }
        $note = $T('note', 3000); if ($note === '') { g_fail(422, 'Écrivez votre rapport.'); }
        $d = ['id' => $rid, 'classId' => (string) $cid, 'classe' => $cl['name'], 'date' => $date, 'note' => $note, 'presents' => max(0, min(999, (int) ($in['presents'] ?? 0))), 'par' => ES_ROLES['ecole'][$role] . ' (espace classe)', 'ts' => $ts];
        $coll = 'ecoRapports';
    }
    g_query($pdo, 'INSERT INTO app_records (church_id, coll, rid, data, created_by, updated_by) VALUES (?, ?, ?, ?::jsonb, NULL, NULL)', [$ch, $coll, $rid, json_encode($d, JSON_UNESCAPED_UNICODE)]);
    g_json(200, ['ok' => true, 'id' => $rid]);
}

/* ---------- superadmin ---------- */
$U = ua_user($pdo);
if (empty($U['is_super'])) { g_security_log('right_denied', 'espaces.' . $act); g_fail(403, 'Réservé au super administrateur.'); }

if ($act === 'admin' && $method === 'GET') {
    es_sync_choirs($pdo);
    $ch = g_query($pdo, 'SELECT c.id, c.church_id, c.name, e.nom FROM choirs c JOIN churches e ON e.id = c.church_id ORDER BY lower(e.nom), lower(c.name)')->fetchAll();
    $cl = g_query($pdo, 'SELECT c.id, c.church_id, c.name, e.nom FROM sabbath_classes c JOIN churches e ON e.id = c.church_id ORDER BY lower(e.nom), lower(c.name)')->fetchAll();
    $ac = g_query($pdo, 'SELECT a.id, a.kind, a.church_id, e.nom AS eglise, a.ref_id, a.ref_name, a.role, a.active, a.updated_at, a.last_login FROM portal_space_access a JOIN churches e ON e.id = a.church_id ORDER BY a.kind, lower(e.nom), lower(a.ref_name), a.role')->fetchAll();
    $f = static fn ($r) => ['id' => (int) $r['id'], 'church_id' => (int) $r['church_id'], 'nom' => $r['name'], 'eglise' => $r['nom']];
    g_json(200, ['ok' => true, 'chorales' => array_map($f, $ch), 'classes' => array_map($f, $cl), 'acces' => array_map(static fn ($r) => ['id' => (int) $r['id'], 'kind' => $r['kind'], 'church_id' => (int) $r['church_id'], 'eglise' => $r['eglise'], 'ref_id' => (int) $r['ref_id'], 'ref_name' => $r['ref_name'],
        'role' => $r['role'], 'role_label' => ES_ROLES[$r['kind']][$r['role']] ?? $r['role'], 'actif' => in_array($r['active'], [true, 't', 1, '1'], true), 'maj' => $r['updated_at'], 'dernier' => $r['last_login']], $ac)]);
}
if ($act === 'acces_set' && $method === 'POST') {
    $in = g_input();
    $kind = es_kind($in['kind'] ?? '');
    $ref = g_int($in['ref_id'] ?? null, 'ref_id', 1, 2147483647);
    $role = (string) ($in['role'] ?? '');
    if (!isset(ES_ROLES[$kind][$role])) { g_fail(422, 'Fonction inconnue pour ce type d\'espace.'); }
    $pin = es_pin($in['pin'] ?? '');
    $r = $kind === 'chorale' ? g_query($pdo, 'SELECT church_id, name FROM choirs WHERE id = ?', [$ref])->fetch() : g_query($pdo, 'SELECT church_id, name FROM sabbath_classes WHERE id = ?', [$ref])->fetch();
    if (!$r) { g_fail(404, $kind === 'chorale' ? 'Chorale introuvable sur le serveur.' : 'Classe introuvable sur le serveur.'); }
    $h = ua_hash($pin);
    $ex = g_query($pdo, 'SELECT id FROM portal_space_access WHERE kind = ? AND ref_id = ? AND role = ?', [$kind, $ref, $role])->fetchColumn();
    if ($ex) { g_query($pdo, 'UPDATE portal_space_access SET pin_hash = ?, active = TRUE, updated_at = CURRENT_TIMESTAMP, ref_name = ?, created_by = ? WHERE id = ?', [$h, $r['name'], mb_substr((string) $U['full_name'], 0, 150), (int) $ex]); }
    else { g_query($pdo, 'INSERT INTO portal_space_access (kind, church_id, ref_id, ref_name, role, pin_hash, created_by) VALUES (?,?,?,?,?,?,?)', [$kind, (int) $r['church_id'], $ref, $r['name'], $role, $h, mb_substr((string) $U['full_name'], 0, 150)]); }
    ua_audit($pdo, $U, 'space_access_set', 'portal_space_access', $kind . ':' . $ref . ':' . $role, []);
    g_json(200, ['ok' => true]);
}
if ($act === 'acces_mail' && $method === 'POST') {
    $in = g_input();
    $to = strtolower(trim((string) ($in['email'] ?? '')));
    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) { g_fail(422, 'Adresse e-mail invalide.'); }
    $kind = es_kind($in['kind'] ?? ''); $role = (string) ($in['role'] ?? ''); $pin = es_pin($in['pin'] ?? '');
    $ref = g_int($in['ref_id'] ?? null, 'ref_id', 1, 2147483647);
    if (!isset(ES_ROLES[$kind][$role])) { g_fail(422, 'Fonction inconnue.'); }
    $r = g_query($pdo, 'SELECT a.ref_name, a.pin_hash, e.nom FROM portal_space_access a JOIN churches e ON e.id = a.church_id WHERE a.kind = ? AND a.ref_id = ? AND a.role = ?', [$kind, $ref, $role])->fetch();
    if (!$r || !password_verify($pin, (string) $r['pin_hash'])) { g_fail(409, 'Enregistrez d\'abord ce code, puis envoyez-le.'); }
    $c = cr_mail_conf();
    if (!in_array($c['transport'], ['smtp', 'mail'], true) || !filter_var($c['from'], FILTER_VALIDATE_EMAIL)) { g_fail(503, 'La messagerie n\'est pas encore reliée (CONFIGURER_MESSAGERIE.bat). Le code reste enregistré ; transmettez-le vous-même.'); }
    $esp = $kind === 'chorale' ? 'chorale' : 'classe de l\'École du Sabbat';
    cr_send_mail($to, 'GEGISS — votre code d\'accès', "Bonjour,\n\nVoici votre accès GEGISS pour la " . $esp . ' « ' . $r['ref_name'] . ' » (' . $r['nom'] . ") :\n\nFonction : " . ES_ROLES[$kind][$role] . "\nCode : " . $pin . "\n\nSur la page de connexion de GEGISS, cliquez sur le bouton " . ($kind === 'chorale' ? 'du milieu (chorale)' : 'Apple (École du Sabbat)') . ", choisissez votre " . $esp . ' puis saisissez ce code. Ne le communiquez à personne.' . "\n", 'CODE');
    ua_audit($pdo, $U, 'space_access_mail', 'portal_space_access', $kind . ':' . $ref . ':' . $role, []);
    g_json(200, ['ok' => true]);
}
if ($act === 'acces_del' && $method === 'POST') {
    $in = g_input();
    $id = g_int($in['id'] ?? null, 'id', 1, 2147483647);
    g_query($pdo, 'DELETE FROM portal_space_access WHERE id = ?', [$id]);
    ua_audit($pdo, $U, 'space_access_del', 'portal_space_access', (string) $id, []);
    g_json(200, ['ok' => true]);
}
if ($act === 'acces_actif' && $method === 'POST') {
    $in = g_input();
    $id = g_int($in['id'] ?? null, 'id', 1, 2147483647);
    g_query($pdo, 'UPDATE portal_space_access SET active = ? WHERE id = ?', [!empty($in['actif']) ? 'true' : 'false', $id]);
    g_json(200, ['ok' => true]);
}
if ($act === 'mail_etat' && $method === 'GET') {
    $c = cr_mail_conf();
    $ok = in_array($c['transport'], ['smtp', 'mail'], true) && filter_var($c['from'], FILTER_VALIDATE_EMAIL) && ($c['transport'] !== 'smtp' || $c['host'] !== '');
    g_json(200, ['ok' => true, 'transport' => $c['transport'] !== '' ? $c['transport'] : null, 'from' => $c['from'] !== '' ? $c['from'] : null, 'smtp_hote' => $c['transport'] === 'smtp' ? $c['host'] : null,
        'smtp_port' => $c['transport'] === 'smtp' ? $c['port'] : null, 'configure' => (bool) $ok]);
}
if ($act === 'mail_test' && $method === 'POST') {
    $in = g_input();
    $to = strtolower(trim((string) ($in['to'] ?? '')));
    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) { g_fail(422, 'Adresse e-mail invalide.'); }
    cr_send_mail($to, 'GEGISS — e-mail de test', "Bonjour,\n\nCeci est un e-mail de test envoyé par GEGISS.\nSi vous le lisez, la messagerie est bien reliée : les codes de réinitialisation arriveront dans votre boîte.\n", 'TEST');
    ua_audit($pdo, $U, 'mail_test', 'mail', $to, []);
    g_json(200, ['ok' => true]);
}
g_fail(404, 'Action inconnue.');
