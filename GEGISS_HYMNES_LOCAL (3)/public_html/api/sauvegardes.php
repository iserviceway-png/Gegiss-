<?php
declare(strict_types=1);

/**
 * GEGISS — sauvegardes et restaurations SERVEUR, chiffrées et authentifiées (V1.67, R2).
 * Session de compte obligatoire (X-User-Token) ; droits « sauvegarde.* » relus en base ; église imposée par le compte.
 *   GET  a=list                          → sauvegardes de l'église (jamais de contenu)
 *   POST a=create  {kind, snapshot?}     → client | securite (instantané du navigateur, nettoyé) ou serveur (export des données de l'église)
 *   POST a=verify  {id}                  → intégrité + authenticité (empreinte, GCM, église, auteur) sans rien révéler
 *   POST a=restore_check {id}            → vérification à blanc : rapport + billet (10 min), AUCUNE écriture
 *   POST a=restore_apply {id,ticket[,safety_id]} → application (sauvegarde de sécurité obligatoire avant)
 *   POST a=trash|untrash {id}            → mise en corbeille (le fichier chiffré n'est JAMAIS supprimé)
 * Jamais restaurés depuis un instantané : comptes, droits, sessions, mots de passe, fiches membres du navigateur.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';
require_once dirname(__DIR__, 2) . '/config/backupcrypt.php';

const SV_KINDS = ['client', 'securite', 'serveur'];

function sv_fail(int $s, string $m): never { g_json($s, ['ok' => false, 'error' => $m, 'err' => $m]); }

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
if ($method === 'POST') { ua_forbid_impersonation($U, 'modifier les comptes, les églises ou les sauvegardes'); }   // V1.105
$act = (string) ($_GET['a'] ?? ($method === 'GET' ? 'list' : ''));
$in = $method === 'POST' ? g_input(40 * 1048576) : [];

function sv_church(array $U, array $in): int
{
    $c = ua_church_scope($U, $in['church_id'] ?? ($_GET['church_id'] ?? null));
    if ($c === null) { sv_fail(422, 'church_id requis.'); }
    return $c;
}
function sv_row(PDO $pdo, int $church, string $uid): array
{
    if (!preg_match('/^[a-f0-9]{32}$/', $uid)) { sv_fail(422, 'Identifiant invalide.'); }
    $r = g_query($pdo, 'SELECT * FROM server_backups WHERE uid = ? AND church_id = ?', [$uid, $church])->fetch();
    if (!$r) { g_security_log('backup_not_found_or_other_church', 'uid=' . substr($uid, 0, 8)); sv_fail(404, 'Sauvegarde introuvable.'); }
    return $r;
}
function sv_summary(array $r): array { $s = $r['summary']; return is_array($s) ? $s : (json_decode((string) $s, true) ?: []); }

/** Lit, vérifie l'empreinte, déchiffre (AAD = église, auteur, type, date) et décode. Retourne [payload|null, raison]. */
function sv_open(array $r): array
{
    $path = bk_path((int) $r['church_id'], (string) $r['uid']);
    $blob = is_file($path) ? file_get_contents($path) : false;
    if ($blob === false) { return [null, 'fichier introuvable']; }
    if (!hash_equals((string) $r['sha256'], hash('sha256', $blob))) { return [null, 'empreinte SHA-256 différente : fichier altéré']; }
    $s = sv_summary($r);
    $plain = bk_decrypt($blob, bk_aad((string) $r['uid'], (int) $r['church_id'], (string) $r['kind'], (int) $r['created_by'], (int) ($s['ts'] ?? 0)));
    if ($plain === null) { return [null, 'authentification refusée : fichier altéré, mauvaise clé, ou église/auteur/type/date modifiés']; }
    $json = function_exists('gzdecode') ? @gzdecode($plain) : false;
    $d = json_decode($json === false ? '' : $json, true);
    if (!is_array($d) || ($d['format'] ?? '') !== 'gegiss-sauvegarde-serveur' || (int) ($d['church_id'] ?? 0) !== (int) $r['church_id']) { return [null, 'contenu invalide ou église différente']; }
    return [$d, 'ok'];
}

function sv_clean(mixed $v, int $depth = 0): mixed
{
    if (!is_array($v) || $depth > 4) { return $v; }
    foreach (['pinh', 'pin', 'pw', 'pwd', 'password', 'token', 'qrKey'] as $k) { unset($v[$k]); }
    foreach ($v as $k => $x) { if (is_array($x)) { $v[$k] = sv_clean($x, $depth + 1); } }
    return $v;
}
/** Instantané du navigateur : comptes, droits, fiches membres et secrets ne sont JAMAIS conservés. */
function sv_snapshot(array $snap): array
{
    $stripped = [];
    $db = is_array($snap['db'] ?? null) ? $snap['db'] : null;
    if ($db === null) { sv_fail(422, 'Instantané invalide : « db » manquant.'); }
    foreach (['users', 'membres', 'qrKey'] as $k) { if (array_key_exists($k, $db)) { unset($db[$k]); $stripped[] = 'db.' . $k; } }
    if (isset($db['trash']) && is_array($db['trash'])) {
        $db['trash'] = array_values(array_filter($db['trash'], fn ($t) => !is_array($t) || (($t['c'] ?? $t['col'] ?? '') !== 'membres')));
    }
    $db = sv_clean($db);
    $out = ['format' => 'gegiss-sauvegarde', 'db' => $db];
    foreach (['created', 'church', 'v'] as $k) { if (isset($snap[$k]) && is_scalar($snap[$k])) { $out[$k] = $snap[$k]; } }
    if (isset($snap['aux']) && is_array($snap['aux'])) {
        $out['aux'] = array_filter($snap['aux'], fn ($v, $k) => is_string($k) && !preg_match('/(token|key|secret|api|relay|pw|pass|utok|fedtok|srvmode|premigration)/i', $k), ARRAY_FILTER_USE_BOTH);
    }
    return [$out, $stripped];
}

function sv_export_server(PDO $pdo, int $church): array
{
    $members = g_query($pdo, 'SELECT * FROM members WHERE church_id = ? ORDER BY id', [$church])->fetchAll();
    $leg = [];
    foreach ($members as &$m) {
        $leg[(int) $m['id']] = $m['legacy_id'];
        $x = is_string($m['extra']) ? (json_decode($m['extra'], true) ?: []) : (array) $m['extra'];
        unset($x['pinh'], $x['pin'], $x['pwd'], $x['pw']);
        $m['extra'] = json_encode($x, JSON_UNESCAPED_UNICODE);
    }
    unset($m);
    $acc = [];
    foreach (g_query($pdo, 'SELECT member_id, qr_version, qr_active FROM member_access WHERE church_id = ?', [$church])->fetchAll() as $a) {   // jamais pin_hash
        $acc[] = ['legacy_id' => $leg[(int) $a['member_id']] ?? null, 'qr_version' => (int) $a['qr_version'], 'qr_active' => filter_var($a['qr_active'], FILTER_VALIDATE_BOOLEAN)];
    }
    $req = [];
    foreach (g_query($pdo, 'SELECT member_id, kind, subject, message, status, response, created_at FROM member_requests WHERE church_id = ? ORDER BY id', [$church])->fetchAll() as $q) {
        $q['legacy_id'] = $leg[(int) $q['member_id']] ?? null; unset($q['member_id']); $req[] = $q;
    }
    $relay = g_query($pdo, 'SELECT k, id, u, srv, a, b, del, body, recipient_church_id, recipient_fed_code FROM relay_items WHERE owner_church_id = ? ORDER BY srv', [$church])->fetchAll();
    foreach ($members as &$m) { unset($m['id'], $m['church_id'], $m['department_id'], $m['created_by']); }
    unset($m);
    return ['members' => $members, 'member_access' => $acc, 'member_requests' => $req, 'relay_items' => $relay];
}

function sv_create(PDO $pdo, array $U, int $church, string $kind, array $data, array $extraSummary = []): array
{
    $uid = bin2hex(random_bytes(16));
    $ts = time();
    $payload = ['format' => 'gegiss-sauvegarde-serveur', 'v' => 1, 'kind' => $kind, 'church_id' => $church, 'created' => gmdate('c', $ts), 'data' => $data];
    $json = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    if ($json === false || strlen($json) > BK_MAX_PLAIN * 2) { sv_fail(413, 'Données trop volumineuses ou invalides.'); }
    $counts = [];
    $src = $kind === 'serveur' ? $data : ($data['db'] ?? []);
    foreach ($src as $k => $v) { if (is_array($v) && array_is_list($v)) { $counts[(string) $k] = count($v); } }
    $blob = bk_encrypt(gzencode($json, 6), bk_aad($uid, $church, $kind, (int) $U['id'], $ts));
    [, $sha] = bk_store($church, $uid, $blob);
    $summary = ['ts' => $ts, 'counts' => $counts, 'bytes_plain' => strlen($json)] + $extraSummary;
    g_query($pdo, 'INSERT INTO server_backups (uid, church_id, kind, created_by, author_login, size_bytes, sha256, format_version, summary, status) VALUES (?,?,?,?,?,?,?,?,?,?)',
        [$uid, $church, $kind, $U['id'], mb_substr((string) $U['login'], 0, 80), strlen($blob), $sha, 1, json_encode($summary), 'ok']);
    $row = g_query($pdo, 'SELECT * FROM server_backups WHERE uid = ?', [$uid])->fetch();
    [$d, $why] = sv_open($row);                                        // vérification immédiate : relecture + déchiffrement
    if ($d === null) {
        g_query($pdo, "UPDATE server_backups SET status = 'echec' WHERE uid = ?", [$uid]);
        g_security_log('backup_selfcheck_fail', 'uid=' . substr($uid, 0, 8));
        sv_fail(500, 'La sauvegarde créée n\'a pas pu être vérifiée : ' . $why);
    }
    g_query($pdo, 'UPDATE server_backups SET verified_at = ? WHERE uid = ?', [gmdate('Y-m-d H:i:s'), $uid]);
    ua_audit($pdo, $U, 'server_backup_created', 'server_backups', $uid, ['kind' => $kind, 'church_id' => $church, 'size' => strlen($blob)]);
    return ['uid' => $uid, 'kind' => $kind, 'size' => strlen($blob), 'sha256' => $sha, 'verifiee' => true, 'resume' => $summary];
}

function sv_member_cols(): array { return ['full_name', 'gender', 'status', 'category', 'member_no', 'birth_date', 'age', 'phone', 'address', 'is_baptised', 'baptised_at', 'joined_at', 'from_baptism', 'extra']; }

/** Rapport à blanc d'une restauration « serveur » : aucune écriture. */
function sv_diff(PDO $pdo, int $church, array $d): array
{
    $cur = [];
    foreach (g_query($pdo, 'SELECT legacy_id, full_name, status, phone, extra FROM members WHERE church_id = ?', [$church])->fetchAll() as $m) { $cur[(string) $m['legacy_id']] = $m; }
    $add = $upd = $same = 0; $inBackup = [];
    foreach ($d['members'] ?? [] as $m) {
        $lid = (string) ($m['legacy_id'] ?? ''); $inBackup[$lid] = true;
        if (!isset($cur[$lid])) { $add++; continue; }
        $c = $cur[$lid];
        $same_ = (string) $c['full_name'] === (string) $m['full_name'] && (string) $c['status'] === (string) $m['status'] && (string) $c['phone'] === (string) $m['phone'];
        $same_ ? $same++ : $upd++;
    }
    $keep = count(array_diff_key($cur, $inBackup));
    $relayMiss = 0;
    foreach ($d['relay_items'] ?? [] as $r) { if (!g_query($pdo, 'SELECT 1 FROM relay_items WHERE k = ? AND id = ?', [$r['k'], $r['id']])->fetchColumn()) { $relayMiss++; } }
    return ['membres_a_recreer' => $add, 'membres_a_remettre_en_etat' => $upd, 'membres_inchanges' => $same, 'membres_presents_hors_sauvegarde_conserves' => $keep, 'messages_relais_a_recreer' => $relayMiss];
}

function sv_apply_server(PDO $pdo, array $U, int $church, array $d): array
{
    $fault = (g_env('APP_ENV') !== 'production' && g_env('BACKUP_TEST_FAULT') === '1' && isset($_SERVER['HTTP_X_TEST_FAULT'])) ? (int) $_SERVER['HTTP_X_TEST_FAULT'] : 0;   // injection de panne : tests uniquement
    $n = 0; $rep = ['membres_crees' => 0, 'membres_remis_en_etat' => 0, 'acces_qr_remis' => 0, 'demandes_recreees' => 0, 'messages_relais_recrees' => 0];
    $tick = function () use (&$n, $fault) { $n++; if ($fault > 0 && $n >= $fault) { throw new RuntimeException('Panne simulée (test) après ' . $n . ' opérations.'); } };
    g_tx($pdo, function () use ($pdo, $church, $d, $tick, &$rep, $U) {
        $cols = sv_member_cols();
        foreach ($d['members'] ?? [] as $m) {
            $lid = (string) ($m['legacy_id'] ?? '');
            if ($lid === '') { continue; }
            $vals = array_map(fn ($c) => $m[$c] ?? null, $cols);
            $ex = g_query($pdo, 'SELECT id FROM members WHERE church_id = ? AND legacy_id = ?', [$church, $lid])->fetchColumn();
            if ($ex) {
                g_query($pdo, 'UPDATE members SET ' . implode(', ', array_map(fn ($c) => $c . ' = ?', $cols)) . ' WHERE id = ? AND church_id = ?', array_merge($vals, [(int) $ex, $church]));
                $rep['membres_remis_en_etat']++;
            } else {
                g_query($pdo, 'INSERT INTO members (church_id, legacy_id, ' . implode(', ', $cols) . ') VALUES (?,?,' . implode(',', array_fill(0, count($cols), '?')) . ')', array_merge([$church, $lid], $vals));
                $rep['membres_crees']++;
            }
            $tick();
        }
        foreach ($d['member_access'] ?? [] as $a) {          // seulement version/état du QR ; JAMAIS le code personnel
            $mid = $a['legacy_id'] ? g_query($pdo, 'SELECT id FROM members WHERE church_id = ? AND legacy_id = ?', [$church, (string) $a['legacy_id']])->fetchColumn() : false;
            if (!$mid) { continue; }
            if (g_query($pdo, 'SELECT 1 FROM member_access WHERE member_id = ?', [(int) $mid])->fetchColumn()) {
                g_query($pdo, 'UPDATE member_access SET qr_version = CASE WHEN ? > qr_version THEN ? ELSE qr_version END, qr_active = ? WHERE member_id = ?', [(int) $a['qr_version'], (int) $a['qr_version'], (bool) $a['qr_active'], (int) $mid]);
            } else {
                g_query($pdo, 'INSERT INTO member_access (member_id, church_id, qr_version, qr_active) VALUES (?,?,?,?)', [(int) $mid, $church, (int) $a['qr_version'], (bool) $a['qr_active']]);
            }
            $rep['acces_qr_remis']++; $tick();
        }
        foreach ($d['member_requests'] ?? [] as $q) {
            $mid = $q['legacy_id'] ? g_query($pdo, 'SELECT id FROM members WHERE church_id = ? AND legacy_id = ?', [$church, (string) $q['legacy_id']])->fetchColumn() : false;
            if (!$mid || g_query($pdo, 'SELECT 1 FROM member_requests WHERE member_id = ? AND subject = ? AND created_at = ?', [(int) $mid, $q['subject'], $q['created_at']])->fetchColumn()) { continue; }
            g_query($pdo, 'INSERT INTO member_requests (church_id, member_id, kind, subject, message, status, response, created_at) VALUES (?,?,?,?,?,?,?,?)',
                [$church, (int) $mid, $q['kind'], $q['subject'], $q['message'], $q['status'], $q['response'], $q['created_at']]);
            $rep['demandes_recreees']++; $tick();
        }
        foreach ($d['relay_items'] ?? [] as $r) {            // seulement ce qui manque : jamais d'écrasement d'un message existant
            if (g_query($pdo, 'SELECT 1 FROM relay_items WHERE k = ? AND id = ?', [$r['k'], $r['id']])->fetchColumn()) { continue; }
            g_query($pdo, 'INSERT INTO relay_items (k, id, u, srv, a, b, del, body, owner_church_id, recipient_church_id, recipient_fed_code) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
                [$r['k'], $r['id'], $r['u'], (int) floor(microtime(true) * 1000), $r['a'], $r['b'], $r['del'], $r['body'], $church, $r['recipient_church_id'], $r['recipient_fed_code']]);
            $rep['messages_relais_recrees']++; $tick();
        }
        ua_audit($pdo, $U, 'server_backup_restored', 'churches', (string) $church, $rep);
    });
    return $rep;
}

/* ─────────────────────────── actions ─────────────────────────── */
if ($method === 'GET' && $act === 'list') {
    ua_require($U, 'sauvegarde', 'view');
    $church = sv_church($U, []);
    $out = [];
    foreach (g_query($pdo, 'SELECT uid, kind, author_login, size_bytes, sha256, status, created_at, verified_at, summary FROM server_backups WHERE church_id = ? ORDER BY id DESC LIMIT 200', [$church])->fetchAll() as $r) {
        $s = sv_summary($r);
        $out[] = ['id' => $r['uid'], 'type' => $r['kind'], 'auteur' => $r['author_login'], 'taille' => (int) $r['size_bytes'], 'empreinte' => substr((string) $r['sha256'], 0, 16), 'statut' => $r['status'], 'date' => $r['created_at'], 'verifiee' => $r['verified_at'], 'resume' => $s['counts'] ?? []];
    }
    g_json(200, ['ok' => true, 'sauvegardes' => $out]);
}
if ($method !== 'POST') { sv_fail(404, 'Action inconnue.'); }

function sv_need(array $U, string $right): void { if (!ua_can($U, 'sauvegarde', $right)) { g_security_log('right_denied', 'u=' . $U['id'] . ' sauvegarde.' . $right); sv_fail(403, 'Accès refusé : droit insuffisant.'); } }

switch ($act) {
    case 'create': {
        sv_need($U, 'add');
        $church = sv_church($U, $in);
        if (g_rate_count('bkcreate', 86400, true) > 60) { sv_fail(429, 'Trop de sauvegardes aujourd\'hui.'); }
        $kind = (string) ($in['kind'] ?? '');
        if (!in_array($kind, SV_KINDS, true)) { sv_fail(422, 'Type de sauvegarde inconnu.'); }
        $extra = [];
        if ($kind === 'serveur') { $data = sv_export_server($pdo, $church); }
        else {
            $snap = $in['snapshot'] ?? null;
            if (is_array($snap) && isset($snap['b'])) {                       // {gz:1,b:base64} comme l'application le produit
                $raw = base64_decode((string) $snap['b'], true);
                $raw = $raw !== false && !empty($snap['gz']) ? @gzdecode($raw) : $raw;
                $snap = is_string($raw) ? json_decode($raw, true) : null;
            }
            if (!is_array($snap)) { sv_fail(422, 'Instantané invalide.'); }
            [$data, $stripped] = sv_snapshot($snap);
            $extra = ['retire' => $stripped];
        }
        g_json(201, ['ok' => true] + sv_create($pdo, $U, $church, $kind, $data, $extra));
    }
    case 'verify': {
        sv_need($U, 'view');
        $church = sv_church($U, $in);
        $r = sv_row($pdo, $church, (string) ($in['id'] ?? ''));
        [$d, $why] = sv_open($r);
        if ($d === null) { g_security_log('backup_verify_fail', 'uid=' . substr((string) $r['uid'], 0, 8) . ' ' . substr($why, 0, 40)); sv_fail(409, 'Vérification échouée : ' . $why); }
        g_query($pdo, 'UPDATE server_backups SET verified_at = ? WHERE uid = ?', [gmdate('Y-m-d H:i:s'), $r['uid']]);
        ua_audit($pdo, $U, 'server_backup_verified', 'server_backups', (string) $r['uid']);
        g_json(200, ['ok' => true, 'verifiee' => true, 'type' => $r['kind'], 'resume' => sv_summary($r)['counts'] ?? []]);
    }
    case 'restore_check': {
        sv_need($U, 'edit');
        $church = sv_church($U, $in);
        $r = sv_row($pdo, $church, (string) ($in['id'] ?? ''));
        if ($r['status'] !== 'ok') { sv_fail(409, 'Cette sauvegarde n\'est pas utilisable (statut « ' . $r['status'] . ' »).'); }
        [$d, $why] = sv_open($r);
        if ($d === null) { g_security_log('backup_verify_fail', 'uid=' . substr((string) $r['uid'], 0, 8)); sv_fail(409, 'Restauration refusée : ' . $why); }
        $iat = time();
        $rep = ['type' => $r['kind'], 'date' => $r['created_at'], 'jamais_ecrase' => ['comptes utilisateurs', 'droits et rôles', 'sessions et mots de passe', 'codes personnels des membres'], 'ecriture' => false];
        $isServer = isset($d['data']['members']);
        if ($isServer) { $rep['changements'] = sv_diff($pdo, $church, $d['data']); $rep['securite'] = 'Une sauvegarde de sécurité de l\'état actuel sera créée automatiquement avant toute écriture ; l\'application est transactionnelle (tout ou rien).'; }
        else { $rep['contenu'] = sv_summary($r)['counts'] ?? []; $rep['fiches_membres'] = 'Les fiches membres actuelles du serveur sont conservées (non remplacées par un instantané du navigateur).'; $rep['securite'] = 'Avant d\'appliquer, envoyez l\'état actuel du navigateur comme sauvegarde de type « securite » et fournissez son identifiant.'; }
        ua_audit($pdo, $U, 'server_backup_restore_checked', 'server_backups', (string) $r['uid']);
        g_json(200, ['ok' => true, 'rapport' => $rep, 'billet' => bk_ticket((int) $U['id'], (string) $r['uid'], $church, $iat), 'valide_secondes' => 600]);
    }
    case 'restore_apply': {
        sv_need($U, 'edit');
        $church = sv_church($U, $in);
        $r = sv_row($pdo, $church, (string) ($in['id'] ?? ''));
        $iat = bk_ticket_ok((string) ($in['ticket'] ?? ''), (int) $U['id'], (string) $r['uid'], $church);
        if ($iat === null) { g_security_log('backup_ticket_invalid', 'u=' . $U['id']); sv_fail(403, 'Billet de restauration absent, expiré ou invalide : refaites la vérification à blanc.'); }
        if ($r['status'] !== 'ok') { sv_fail(409, 'Sauvegarde inutilisable.'); }
        [$d, $why] = sv_open($r);
        if ($d === null) { sv_fail(409, 'Restauration refusée : ' . $why); }
        if (isset($d['data']['members'])) {
            $safety = sv_create($pdo, $U, $church, 'securite', sv_export_server($pdo, $church), ['avant_restauration' => $r['uid']]);   // sauvegarde de sécurité AVANT
            try {
                $rep = sv_apply_server($pdo, $U, $church, $d['data']);
            } catch (Throwable $e) {
                g_security_log('backup_restore_failed', 'uid=' . substr((string) $r['uid'], 0, 8));
                g_json(500, ['ok' => false, 'error' => 'Restauration interrompue : aucune donnée n\'a été modifiée (annulation complète). Sauvegarde de sécurité : ' . $safety['uid'], 'err' => 'Restauration interrompue : annulation complète.', 'securite_id' => $safety['uid']]);
            }
            g_json(200, ['ok' => true, 'applique' => $rep, 'securite_id' => $safety['uid']]);
        }
        // instantané du navigateur : le serveur ne remplace rien ; il remet l'instantané NETTOYÉ, après preuve d'une sauvegarde de sécurité
        $sid = (string) ($in['safety_id'] ?? '');
        $s = $sid !== '' ? sv_row($pdo, $church, $sid) : null;
        if (!$s || $s['kind'] !== 'securite' || (int) $s['created_by'] !== (int) $U['id'] || ($s['status'] ?? '') !== 'ok' || strtotime((string) $s['created_at']) < $iat - 2) {
            g_security_log('backup_no_safety', 'u=' . $U['id']);
            sv_fail(428, 'Sauvegarde de sécurité requise : envoyez d\'abord l\'état actuel (type « securite »), créé après la vérification à blanc.');
        }
        $snapshot = $d['data'];
        ua_audit($pdo, $U, 'server_backup_restore_client', 'server_backups', (string) $r['uid'], ['securite' => $sid]);
        $json = json_encode($snapshot, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
        g_json(200, ['ok' => true, 'snapshot' => ['gz' => 1, 'b' => base64_encode(gzencode($json, 6))], 'securite_id' => $sid, 'conserve_cote_serveur' => ['comptes', 'droits', 'fiches membres']]);
    }
    case 'trash': case 'untrash': {
        sv_need($U, 'delete');
        $church = sv_church($U, $in);
        $r = sv_row($pdo, $church, (string) ($in['id'] ?? ''));
        $to = $act === 'trash' ? 'corbeille' : 'ok';
        if ($act === 'untrash' && $r['status'] !== 'corbeille') { sv_fail(409, 'Cette sauvegarde n\'est pas dans la corbeille.'); }
        if ($act === 'trash' && $r['status'] !== 'ok') { sv_fail(409, 'Statut incompatible.'); }
        g_query($pdo, 'UPDATE server_backups SET status = ? WHERE uid = ?', [$to, $r['uid']]);
        ua_audit($pdo, $U, 'server_backup_' . $act, 'server_backups', (string) $r['uid']);
        g_json(200, ['ok' => true, 'statut' => $to, 'fichier_conserve' => true]);
    }
    default: sv_fail(404, 'Action inconnue.');
}
