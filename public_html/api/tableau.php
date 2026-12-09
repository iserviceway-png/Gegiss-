<?php
declare(strict_types=1);

/**
 * GEGISS — Tableau de bord en direct (V1.105).
 *   GET  a=overview            → {kpi, en_ligne[], eglises_en_ligne[], series[], top_modules[], top_acteurs[], activite[], eglises[]}
 *   POST a=member_active {member_id, active}   → compte Espace membre actif / inactif (super administrateur ; admin de l'église pour ses membres)
 * Périmètre : le super administrateur voit toutes les églises ; l'administrateur ne voit que la sienne. Lecture seule (sauf member_active).
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
if (!$U['is_super']) { g_security_log('dashboard_denied', 'u=' . $U['id']); g_fail(403, 'Réservé au super administrateur.'); }
$act = (string) ($_GET['a'] ?? ($method === 'GET' ? 'overview' : ''));

const TB_ONLINE_SECONDS = 300;

/** Appareil lisible à partir du User-Agent. */
function tb_device(?string $ua): string
{
    $ua = (string) $ua;
    if ($ua === '') { return '—'; }
    $os = preg_match('/Windows/i', $ua) ? 'Windows' : (preg_match('/Android/i', $ua) ? 'Android' : (preg_match('/iPhone|iPad|iOS/i', $ua) ? 'iPhone/iPad' : (preg_match('/Mac OS X|Macintosh/i', $ua) ? 'Mac' : (preg_match('/Linux/i', $ua) ? 'Linux' : ''))));
    $br = preg_match('/Edg\//i', $ua) ? 'Edge' : (preg_match('/OPR\/|Opera/i', $ua) ? 'Opera' : (preg_match('/Firefox/i', $ua) ? 'Firefox' : (preg_match('/Chrome|CriOS/i', $ua) ? 'Chrome' : (preg_match('/Safari/i', $ua) ? 'Safari' : (preg_match('/HeadlessChrome/i', $ua) ? 'Chrome' : '')))));
    $kind = preg_match('/Mobile|Android|iPhone/i', $ua) ? 'mobile' : 'ordinateur';
    $x = trim($br . ($os !== '' ? ' · ' . $os : ''), ' ·');
    return ($x !== '' ? $x : 'Appareil inconnu') . ' (' . $kind . ')';
}

/** Genre d'opération + libellé lisible d'une ligne d'audit. */
function tb_kind(string $action): string
{
    $a = strtolower($action);
    if (in_array($a, ['consultation', 'church_consulted', 'member_qr_scan'], true)) { return 'consultation'; }
    if (str_starts_with($a, 'impersonation')) { return 'securite'; }
    if (preg_match('/(^|_)(delete|deleted|retiree|supprime|supprimee|removed)$|^delete$|_deleted|_retiree|hymnes_supprime/', $a)) { return 'suppression'; }
    if (preg_match('/^insert$|_created$|_ajoutee$|_import$|_imported$|_codes_bulk|_generated$/', $a)) { return 'ajout'; }
    if (preg_match('/^update$|_updated$|_modifiee$|_saved$|_set$|_changed$|_activated$|_deactivated$|^donnees_save$|_restored$|_transferred$|_verified$|_request_/', $a)) { return 'modification'; }
    return 'autre';
}
const TB_ENT = ['users' => 'Utilisateurs', 'members' => 'Membres', 'visitors' => 'Visiteurs', 'baptisms' => 'Baptêmes', 'finance_entries' => 'Finance', 'finance_transfers' => 'Trésorerie', 'finance_openings' => 'Trésorerie', 'momo_payments' => 'Gegiss Pay',
    'churches' => 'Églises', 'roles' => 'Rôles', 'server_backups' => 'Sauvegardes', 'user_module_rights' => 'Droits', 'fiscal_closings' => 'Clôtures', 'hymn_packages' => 'Hymnes', 'member_requests' => 'Demandes membres', 'ecran' => 'Écran', 'app_global_records' => 'Listes système'];
function tb_label(string $entity, ?string $eid): string
{
    if ($entity === 'app_records' && $eid !== null && $eid !== '') { return 'Données · ' . explode(':', $eid)[0]; }
    if ($entity === 'ecran') { return 'Écran « ' . $eid . ' »'; }
    return TB_ENT[$entity] ?? $entity;
}

if ($method === 'POST') {
    $in = g_input();
    if ($act === 'app_lock') {   // blocage de toute l'application : seuls les super administrateurs gardent l'accès
        ua_forbid_impersonation($U, 'bloquer l\'application');
        $on = filter_var($in['locked'] ?? null, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if ($on === null) { g_fail(422, 'locked (true/false) requis.'); }
        g_tx($pdo, function () use ($pdo, $U, $on) {
            g_query($pdo, "DELETE FROM app_settings WHERE church_id IS NULL AND setting_key = 'app_blocked'");
            if ($on) { g_query($pdo, "INSERT INTO app_settings (church_id, setting_key, setting_value) VALUES (NULL, 'app_blocked', 'true')"); }
            ua_audit($pdo, $U, $on ? 'app_blocked' : 'app_unblocked', 'app_settings', 'app_blocked', []);
        });
        g_json(200, ['ok' => true, 'bloquee' => $on]);
    }
    if ($act !== 'member_active') { g_fail(404, 'Action inconnue.'); }
    ua_forbid_impersonation($U, 'activer ou désactiver un compte membre');
    $mid = (int) ($in['member_id'] ?? 0);
    $on = filter_var($in['active'] ?? null, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
    if ($on === null) { g_fail(422, 'active (true/false) requis.'); }
    $m = g_query($pdo, 'SELECT id, church_id, full_name FROM members WHERE id = ?', [$mid])->fetch();
    if (!$m || ($U['is_super'] ? false : (int) $m['church_id'] !== (int) $U['church_id'])) { g_fail(404, 'Membre introuvable.'); }
    g_tx($pdo, function () use ($pdo, $U, $m, $on) {
        if (!g_query($pdo, 'SELECT 1 FROM member_access WHERE member_id = ?', [(int) $m['id']])->fetchColumn()) {
            g_query($pdo, 'INSERT INTO member_access (member_id, church_id, qr_active) VALUES (?,?,?)', [(int) $m['id'], (int) $m['church_id'], false]);
        }
        g_query($pdo, 'UPDATE member_access SET is_active = ? WHERE member_id = ?', [$on, (int) $m['id']]);
        ua_audit($pdo, $U, $on ? 'member_activated' : 'member_deactivated', 'members', (string) $m['id'], ['nom' => $m['full_name']]);
    });
    g_json(200, ['ok' => true, 'member_id' => (int) $m['id'], 'actif' => $on]);
}
if ($act === 'comptes') {   // recherche de comptes utilisateurs et de membres (super : toutes les églises ; admin : la sienne)
    $q = mb_substr(trim((string) ($_GET['q'] ?? '')), 0, 60);
    $sc = $U['is_super'] ? null : (int) $U['church_id'];
    $like = '%' . str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], mb_strtolower($q)) . '%';
    $w = $sc === null ? '' : ' AND x.church_id = ' . $sc;
    $us = g_query($pdo, "SELECT x.id, x.login, x.full_name, x.is_active, r.code AS role, c.nom AS eglise FROM users x JOIN roles r ON r.id = x.role_id LEFT JOIN churches c ON c.id = x.church_id
        WHERE (LOWER(x.login) LIKE ? OR LOWER(x.full_name) LIKE ?)" . $w . ' ORDER BY x.full_name LIMIT 30', [$like, $like])->fetchAll();
    $ms = [];
    try {
        $ms = g_query($pdo, "SELECT x.id, x.full_name, c.nom AS eglise, COALESCE(a.is_active, TRUE) AS is_active FROM members x LEFT JOIN churches c ON c.id = x.church_id LEFT JOIN member_access a ON a.member_id = x.id
            WHERE LOWER(x.full_name) LIKE ?" . $w . ' ORDER BY x.full_name LIMIT 30', [$like])->fetchAll();
    } catch (Throwable $e) { $ms = []; }
    $b = static fn ($v) => filter_var($v, FILTER_VALIDATE_BOOLEAN);
    g_json(200, ['ok' => true,
        'utilisateurs' => array_map(static fn ($r) => ['id' => (int) $r['id'], 'login' => $r['login'], 'nom' => $r['full_name'], 'role' => $r['role'], 'eglise' => $r['eglise'] ?: '—', 'actif' => $b($r['is_active'])], $us),
        'membres' => array_map(static fn ($r) => ['id' => (int) $r['id'], 'nom' => $r['full_name'], 'eglise' => $r['eglise'] ?: '—', 'actif' => $b($r['is_active'])], $ms)]);
}
if ($act !== 'overview') { g_fail(404, 'Action inconnue.'); }

$scope = $U['is_super'] ? null : (int) $U['church_id'];
$cw = $scope === null ? '' : ' AND u.church_id = ' . $scope;          // entier : pas d'injection
$now = time();
$onlineCut = gmdate('Y-m-d H:i:s', $now - TB_ONLINE_SECONDS);
$nowS = gmdate('Y-m-d H:i:s', $now);
$dayStart = gmdate('Y-m-d 00:00:00', $now);
$weekStart = gmdate('Y-m-d 00:00:00', $now - 6 * 86400);

// ── connectés ───────────────────────────────────────────────────────────────
$sess = g_query($pdo, "SELECT s.id, s.user_id, s.user_agent, s.ip, s.created_at, s.last_seen, s.last_view, s.impersonator_id, u.login, u.full_name, r.code AS role, u.church_id, c.nom AS eglise
    FROM user_sessions s JOIN users u ON u.id = s.user_id JOIN roles r ON r.id = u.role_id LEFT JOIN churches c ON c.id = u.church_id
    WHERE s.revoked_at IS NULL AND s.expires_at > ? AND s.last_seen IS NOT NULL AND s.last_seen > ?" . $cw . ' ORDER BY s.last_seen DESC LIMIT 300', [$nowS, $onlineCut])->fetchAll();
$byUser = [];
foreach ($sess as $s) { if (!isset($byUser[$s['user_id']])) { $byUser[$s['user_id']] = $s; } }
$uids = array_map('intval', array_keys($byUser));
$last = []; $todayN = [];
if ($uids) {
    $in = implode(',', $uids);   // entiers
    foreach (g_query($pdo, "SELECT a.user_id, a.action, a.entity, a.entity_id, a.created_at FROM audit_logs a WHERE a.id IN (SELECT MAX(id) FROM audit_logs WHERE user_id IN ($in) AND action <> 'consultation' AND NOT (entity = 'app_records' AND entity_id IN ('histo')) GROUP BY user_id)")->fetchAll() as $a) { $last[(int) $a['user_id']] = $a; }
    foreach (g_query($pdo, "SELECT user_id, COUNT(*) AS n FROM audit_logs WHERE user_id IN ($in) AND created_at >= ? AND action <> 'consultation' AND NOT (entity = 'app_records' AND entity_id IN ('histo')) GROUP BY user_id", [$dayStart])->fetchAll() as $a) { $todayN[(int) $a['user_id']] = (int) $a['n']; }
}
$enLigne = []; $egl = [];
foreach ($byUser as $uid => $s) {
    $la = $last[(int) $uid] ?? null;
    $enLigne[] = ['id' => (int) $uid, 'login' => $s['login'], 'nom' => $s['full_name'], 'role' => $s['role'], 'eglise' => $s['eglise'] ?: '—', 'eglise_id' => $s['church_id'] !== null ? (int) $s['church_id'] : null,
        'appareil' => tb_device($s['user_agent']), 'ip' => $s['ip'], 'depuis' => $s['created_at'], 'vu' => $s['last_seen'], 'ecran' => $s['last_view'],
        'derniere_operation' => $la ? ['genre' => tb_kind((string) $la['action']), 'quoi' => tb_label((string) $la['entity'], $la['entity_id']), 'action' => $la['action'], 'quand' => $la['created_at']] : null,
        'operations_aujourdhui' => $todayN[(int) $uid] ?? 0, 'sous_identite' => !empty($s['impersonator_id'])];
    $k = $s['eglise'] ?: '—'; $egl[$k] = ($egl[$k] ?? 0) + 1;
}
arsort($egl);

// ── activité (7 jours) ───────────────────────────────────────────────────────
$rows = g_query($pdo, "SELECT a.id, a.user_id, a.actor, a.action, a.entity, a.entity_id, a.created_at, a.user_agent, u.full_name, r.code AS role, c.nom AS eglise, u.church_id
    FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id LEFT JOIN roles r ON r.id = u.role_id LEFT JOIN churches c ON c.id = u.church_id
    WHERE a.created_at >= ? AND a.user_id IS NOT NULL AND NOT (a.entity = 'app_records' AND a.entity_id IN ('histo'))" . $cw . ' ORDER BY a.id DESC LIMIT 20000', [$weekStart])->fetchAll();
$series = []; $kinds = ['ajout' => 0, 'modification' => 0, 'suppression' => 0, 'consultation' => 0];
for ($i = 6; $i >= 0; $i--) { $series[gmdate('Y-m-d', $now - $i * 86400)] = ['ajout' => 0, 'modification' => 0, 'suppression' => 0, 'consultation' => 0]; }
$mods = []; $acteurs = []; $feed = []; $uaCache = [];
foreach ($rows as $r) {
    $k = tb_kind((string) $r['action']); $d = substr((string) $r['created_at'], 0, 10);
    if (isset($series[$d]) && isset($series[$d][$k])) { $series[$d][$k]++; }
    if (substr((string) $r['created_at'], 0, 10) === substr($dayStart, 0, 10) && isset($kinds[$k])) { $kinds[$k]++; }
    if ($k !== 'consultation' && $k !== 'autre' && $k !== 'securite') {
        $m = tb_label((string) $r['entity'], $r['entity_id']); $mods[$m] = ($mods[$m] ?? 0) + 1;
        $key = (string) $r['user_id']; if (!isset($acteurs[$key])) { $acteurs[$key] = ['nom' => $r['full_name'] ?: $r['actor'], 'role' => $r['role'], 'eglise' => $r['eglise'] ?: '—', 'n' => 0]; } $acteurs[$key]['n']++;
    }
    if (count($feed) < 60 && $k !== 'autre') {
        $ua = $r['user_agent'];
        if (!$ua) { $uid = (int) $r['user_id']; if (!array_key_exists($uid, $uaCache)) { $uaCache[$uid] = (string) g_query($pdo, 'SELECT user_agent FROM user_sessions WHERE user_id = ? ORDER BY id DESC LIMIT 1', [$uid])->fetchColumn(); } $ua = $uaCache[$uid]; }
        $feed[] = ['quand' => $r['created_at'], 'qui' => $r['full_name'] ?: $r['actor'], 'role' => $r['role'], 'eglise' => $r['eglise'] ?: '—', 'genre' => $k, 'quoi' => tb_label((string) $r['entity'], $r['entity_id']), 'action' => $r['action'], 'appareil' => tb_device($ua)];
    }
}
arsort($mods); usort($acteurs, static fn ($a, $b) => $b['n'] <=> $a['n']);

// ── totaux ────────────────────────────────────────────────────────────────────
$n = static fn (string $sql, array $a = []): int => (int) g_query($pdo, $sql, $a)->fetchColumn();
$churchesAll = $U['is_super'] ? g_query($pdo, 'SELECT id, nom, is_active FROM churches ORDER BY nom LIMIT 2000')->fetchAll() : g_query($pdo, 'SELECT id, nom, is_active FROM churches WHERE id = ?', [$scope])->fetchAll();
$onlineIds = array_flip(array_filter(array_map(static fn ($e) => $e['eglise_id'], $enLigne)));
$eglises = array_map(static fn ($c) => ['id' => (int) $c['id'], 'nom' => $c['nom'], 'actif' => filter_var($c['is_active'], FILTER_VALIDATE_BOOLEAN), 'en_ligne' => isset($onlineIds[(int) $c['id']]), 'connectes' => count(array_filter($enLigne, static fn ($e) => $e['eglise_id'] === (int) $c['id']))], $churchesAll);
$cs = $scope === null ? '' : ' WHERE church_id = ' . $scope;
$usersTotal = $n('SELECT COUNT(*) FROM users u WHERE 1=1' . $cw); $usersOn = $n('SELECT COUNT(*) FROM users u WHERE u.is_active = ?' . $cw, [true]);
$membersTotal = $n('SELECT COUNT(*) FROM members' . $cs);
$membersOff = 0;
try { $membersOff = $n('SELECT COUNT(*) FROM member_access a WHERE a.is_active = ?' . ($scope === null ? '' : ' AND a.church_id = ' . $scope), [false]); } catch (Throwable $e) { /* migration 27 absente */ }

g_json(200, ['ok' => true, 'maintenant' => $nowS, 'bloquee' => ua_blocked($pdo), 'portee' => $scope === null ? 'toutes' : 'eglise',
    'kpi' => ['connectes' => count($enLigne), 'eglises_en_ligne' => count($egl), 'eglises_total' => count($churchesAll), 'eglises_actives' => count(array_filter($eglises, static fn ($e) => $e['actif'])),
        'utilisateurs' => $usersTotal, 'utilisateurs_actifs' => $usersOn, 'membres' => $membersTotal, 'membres_inactifs' => $membersOff,
        'ajouts' => $kinds['ajout'], 'modifications' => $kinds['modification'], 'suppressions' => $kinds['suppression'], 'consultations' => $kinds['consultation']],
    'en_ligne' => $enLigne, 'eglises_en_ligne' => array_map(static fn ($k, $v) => ['nom' => $k, 'connectes' => $v], array_keys($egl), array_values($egl)),
    'series' => array_map(static fn ($d, $v) => ['jour' => $d] + $v, array_keys($series), array_values($series)),
    'top_modules' => array_map(static fn ($k, $v) => ['nom' => $k, 'n' => $v], array_slice(array_keys($mods), 0, 8), array_slice(array_values($mods), 0, 8)),
    'top_acteurs' => array_slice($acteurs, 0, 8), 'activite' => $feed, 'eglises' => $eglises]);
