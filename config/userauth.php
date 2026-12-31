<?php
declare(strict_types=1);

/**
 * GEGISS — authentification et droits des utilisateurs de l'application (table `users`) CÔTÉ SERVEUR.
 *  - mots de passe : Argon2id (bcrypt à défaut), politique minimale, verrouillage après 5 échecs ;
 *  - jeton signé HMAC (clé distincte de celle des responsables fédéraux) + session enregistrée et révocable (`user_sessions`) ;
 *  - droits relus en base à CHAQUE requête : rôle (role_permissions) surchargé par les droits fins de l'utilisateur (user_module_rights) ;
 *  - cloisonnement par église : un utilisateur ne voit/modifie que SON église (sauf compte super) ;
 *  - aucune élévation de privilège : on ne peut accorder que ce que l'on détient soi-même.
 * Fichier HORS dossier web. Requiert fedauth.php (outils de signature) et db.php/bootstrap.php.
 */
require_once __DIR__ . '/fedauth.php';
require_once __DIR__ . '/totp.php';

const UA_TTL = 28800;          // 8 h
const UA_MAX_FAILS = 5;
const UA_LOCK_SECONDS = 900;
const UA_ACTIONS = ['view', 'add', 'edit', 'delete'];

function ua_key(): string { return hash_hmac('sha256', 'gegiss-user-session-v1', fed_secret(), true); }

/** Clé de rapprochement d'une église (nom normalisé : minuscules, sans accents, alphanumérique). */
function ua_norm(string $s): string
{
    $t = function_exists('iconv') ? (string) @iconv('UTF-8', 'ASCII//TRANSLIT', $s) : $s;
    return substr(preg_replace('/[^a-z0-9]+/', '', strtolower($t !== '' ? $t : $s)), 0, 60);
}

function ua_password_ok(string $pw): bool
{
    return strlen($pw) >= 10 && strlen($pw) <= 200 && preg_match('/[a-z]/', $pw) && preg_match('/[A-Z]/', $pw) && preg_match('/\d/', $pw);
}

function ua_hash(string $pw): string { return password_hash($pw, defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT); }

function ua_temp_password(): string
{
    $a = 'abcdefghjkmnpqrstuvwxyz'; $b = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; $c = '23456789'; $all = $a . $b . $c;
    $pick = static fn (string $s): string => $s[random_int(0, strlen($s) - 1)];
    $o = [$pick($a), $pick($b), $pick($c)];
    for ($i = 0; $i < 11; $i++) { $o[] = $pick($all); }
    shuffle($o);
    return implode('', $o);
}

function ua_ts(string $x): int { return (int) strtotime($x . (preg_match('/[zZ]|[+-]\d\d(:?\d\d)?$/', $x) ? '' : ' UTC')); }

function ua_issue(PDO $pdo, int $userId): array
{
    $sid = bin2hex(random_bytes(24));
    $exp = time() + UA_TTL;
    g_query($pdo, 'INSERT INTO user_sessions (user_id, token_hash, ip, user_agent, expires_at) VALUES (?,?,?,?,?)',
        [$userId, hash('sha256', $sid), g_client_ip(), mb_substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 200), gmdate('Y-m-d H:i:s', $exp)]);
    $p = fed_b64e(json_encode(['typ' => 'u', 'sub' => $userId, 'exp' => $exp, 'sid' => $sid]));
    return ['token' => $p . '.' . fed_b64e(hash_hmac('sha256', $p, ua_key(), true)), 'exp' => $exp];
}

/** Effectifs par module : rôle (role_permissions) puis surcharge explicite (user_module_rights). */
function ua_rights(PDO $pdo, array $u): array
{
    $R = [];
    foreach (g_query($pdo, 'SELECT p.code FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = ? AND NOT EXISTS (SELECT 1 FROM roles rr WHERE rr.id = rp.role_id AND rr.code = \'admin\')', [(int) $u['role_id']])->fetchAll(PDO::FETCH_COLUMN) as $code) {
        if (preg_match('/^([a-zA-Z0-9_]+)\.(view|add|edit|delete)$/', (string) $code, $m)) { $R[$m[1]][$m[2]] = true; }
    }
    foreach (g_query($pdo, 'SELECT module, can_view, can_add, can_edit, can_delete FROM user_module_rights WHERE user_id = ?', [(int) $u['id']])->fetchAll() as $r) {
        $R[$r['module']] = ['view' => (bool) $r['can_view'], 'add' => (bool) $r['can_add'], 'edit' => (bool) $r['can_edit'], 'delete' => (bool) $r['can_delete']];
    }
    return $R;
}

/** Application bloquée par le super administrateur (app_settings / app_blocked). */
function ua_blocked(PDO $pdo): bool
{
    return (bool) g_query($pdo, "SELECT 1 FROM app_settings WHERE church_id IS NULL AND setting_key = 'app_blocked' LIMIT 1")->fetchColumn();
}

/** La derniere activation / desactivation de cette eglise est une desactivation faite par ce compte. */
function ua_closed_by(PDO $pdo, int $church, int $userId): bool
{
    $a = g_query($pdo, "SELECT user_id, action FROM audit_logs WHERE entity = 'churches' AND entity_id = ? AND action IN ('church_activated', 'church_deactivated', 'church_reactivated') ORDER BY id DESC LIMIT 1", [(string) $church])->fetch();
    return $a && $a['action'] === 'church_deactivated' && (int) $a['user_id'] === $userId;
}

/** Églises ACTIVES d'un compte : la sienne, plus (administrateur seulement) celles que le super administrateur lui a confiées. */
function ua_church_list(PDO $pdo, int $userId, string $role, int $primary): array
{
    $ids = [$primary];
    if ($role === 'admin' && ua_has_church_table($pdo)) {
        foreach (g_query($pdo, 'SELECT church_id FROM user_churches WHERE user_id = ?', [$userId])->fetchAll(PDO::FETCH_COLUMN) as $c) { $ids[] = (int) $c; }
    }
    $ids = array_values(array_unique($ids));
    $out = [];
    foreach (g_query($pdo, 'SELECT id, nom, is_active FROM churches WHERE id IN (' . implode(',', array_fill(0, count($ids), '?')) . ') ORDER BY nom', $ids)->fetchAll() as $r) {
        if (filter_var($r['is_active'], FILTER_VALIDATE_BOOLEAN) || ($role === 'admin' && ua_closed_by($pdo, (int) $r['id'], $userId))) { $out[] = ['id' => (int) $r['id'], 'nom' => $r['nom']]; }
    }
    return $out;
}

function ua_has_church_table(PDO $pdo): bool
{
    try { g_query($pdo, 'SELECT 1 FROM user_churches LIMIT 1'); return true; } catch (Throwable $e) { return false; }
}

/** L'utilisateur (non super) a-t-il accès à cette église ? */
function ua_in_scope(array $u, int $church): bool
{
    return $u['is_super'] || $church === (int) $u['church_id'] || in_array($church, $u['churches'] ?? [], true);
}

/** Filtre SQL « toutes mes églises » pour une liste demandée sans église précise : [condition, paramètres] ou null. */
function ua_multi_filter(array $u, string $col, $requested): ?array
{
    $ids = $u['churches'] ?? [];
    if ($u['is_super'] || count($ids) < 2 || ($requested !== null && $requested !== '')) { return null; }
    return [$col . ' IN (' . implode(',', array_fill(0, count($ids), '?')) . ')', $ids];
}

/** Authentifie la requête (en-tête X-User-Token) ; 401 sinon. $allowMustChange : autorise un compte devant changer son mot de passe. */
function ua_user(PDO $pdo, bool $allowMustChange = false): array
{
    $tok = trim((string) ($_SERVER['HTTP_X_USER_TOKEN'] ?? ''));
    $parts = explode('.', $tok);
    $d = null;
    if (count($parts) === 2 && hash_equals(fed_b64e(hash_hmac('sha256', $parts[0], ua_key(), true)), $parts[1])) {
        $d = json_decode(fed_b64d($parts[0]), true);
    }
    if (!is_array($d) || ($d['typ'] ?? '') !== 'u' || (int) ($d['exp'] ?? 0) < time() || empty($d['sid'])) {
        g_security_log('usertoken_fail');
        g_fail(401, 'Session utilisateur requise ou expirée : reconnectez-vous.');
    }
    $s = g_query($pdo, 'SELECT id, user_id, expires_at, revoked_at FROM user_sessions WHERE token_hash = ?', [hash('sha256', (string) $d['sid'])])->fetch();
    if (!$s || (int) $s['user_id'] !== (int) $d['sub'] || $s['revoked_at'] || ua_ts((string) $s['expires_at']) < time()) {
        g_security_log('usersession_revoked_use', 'u=' . (int) $d['sub']);
        g_fail(401, 'Session terminée ou révoquée : reconnectez-vous.');
    }
    $u = g_query($pdo, 'SELECT u.id, u.login, u.full_name, u.role_id, u.church_id, u.department, u.is_active, u.is_super, u.must_change_pw, u.legacy_id, r.code AS role, r.level AS role_level
        FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?', [(int) $d['sub']])->fetch();
    if (!$u || !filter_var($u['is_active'], FILTER_VALIDATE_BOOLEAN)) {
        g_security_log('user_inactive_use', 'u=' . (int) $d['sub']);
        g_fail(403, 'Compte désactivé par l\'administration.');
    }
    $u['is_super'] = filter_var($u['is_super'], FILTER_VALIDATE_BOOLEAN);
    $u['churches'] = []; $u['church_list'] = [];
    if (!$u['is_super'] && $u['church_id'] !== null) {
        /* administrateur rattaché à une ou plusieurs églises : l'église « active » de la requête est celle demandée si elle lui est attribuée, sinon la principale */
        $L = ua_church_list($pdo, (int) $u['id'], (string) $u['role'], (int) $u['church_id']);
        if (!$L) { g_security_log('church_inactive_use', 'u=' . (int) $d['sub']); g_fail(403, 'Votre église est désactivée par le super administrateur.'); }
        $ids = array_column($L, 'id');
        $req = $_GET['church_id'] ?? null;
        if ($req === null && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') { $b = json_decode((string) file_get_contents('php://input'), true); $req = is_array($b) ? ($b['church_id'] ?? null) : null; }
        $req = is_numeric($req) ? (int) $req : 0;
        $u['church_id'] = in_array($req, $ids, true) ? $req : (in_array((int) $u['church_id'], $ids, true) ? (int) $u['church_id'] : $ids[0]);
        $u['churches'] = $ids; $u['church_list'] = $L;
    }
    if (!$u['is_super'] && ua_blocked($pdo)) { g_fail(403, 'Application désactivée par le super administrateur.'); }
    $u['must_change_pw'] = filter_var($u['must_change_pw'], FILTER_VALIDATE_BOOLEAN);
    if ($u['must_change_pw'] && !$allowMustChange) { g_fail(403, 'Vous devez d\'abord changer votre mot de passe.'); }
    $u['id'] = (int) $u['id']; $u['church_id'] = $u['church_id'] !== null ? (int) $u['church_id'] : null; $u['role_id'] = (int) $u['role_id'];
    $u['sid_row'] = (int) $s['id'];
    $u['impersonator_id'] = null;
    try {   // V1.105 : présence en direct (rafraîchie au plus toutes les 30 s) et session « connecté en tant que » ; sans la migration 27 : ignoré
        $x = g_query($pdo, 'SELECT impersonator_id, last_seen FROM user_sessions WHERE id = ?', [(int) $s['id']])->fetch();
        $u['impersonator_id'] = !empty($x['impersonator_id']) ? (int) $x['impersonator_id'] : null;
        if (empty($x['last_seen']) || ua_ts((string) $x['last_seen']) < time() - 30) { g_query($pdo, 'UPDATE user_sessions SET last_seen = ? WHERE id = ?', [gmdate('Y-m-d H:i:s'), (int) $s['id']]); }
    } catch (Throwable $e) { /* migration 27 absente */ }
    $u['rights'] = ua_rights($pdo, $u);
    totp_enforce_gate($pdo, $u);   // politique TOTP_ENFORCE : compte concerné et non enrôlé => seules les actions d'enrôlement sont permises
    // contexte base : auteur des écritures (audit par déclencheurs) et cloisonnement par église (RLS PostgreSQL)
    if (g_is_pg($pdo)) {
        g_query($pdo, "SELECT set_config('app.user_id', ?, false), set_config('app.ip', ?, false), set_config('app.scope', ?, false), set_config('app.church_id', ?, false)",
            [(string) $u['id'], g_client_ip(), $u['is_super'] ? 'all' : 'church', (string) ($u['church_id'] ?? '')]);
    }
    return $u;
}

/* ───── MAJ 08/12-SEC : ordres de suppression ─────
 * Le superadmin a TOUS les droits (ajout, modification, suppression, sans exception).
 * Un admin ne peut supprimer un membre ou une opération QUE sur ORDRE du superadmin (ordre limité dans le temps et en nombre d'usages). */
function ua_orders_schema(PDO $pdo): void
{
    static $done = false;
    if ($done) { return; }
    $done = true;
    $pg = g_is_pg($pdo); $id = $pg ? 'BIGSERIAL PRIMARY KEY' : 'BIGINT AUTO_INCREMENT PRIMARY KEY';
    try {
        $pdo->exec("CREATE TABLE IF NOT EXISTS delete_orders (id $id, issued_by BIGINT NOT NULL, to_user_id BIGINT NOT NULL, module VARCHAR(30) NOT NULL, entity_id VARCHAR(120) NULL, uses_left INT NOT NULL DEFAULT 1, expires_at TIMESTAMP NOT NULL, revoked_at TIMESTAMP NULL, note VARCHAR(200) NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)");
    } catch (Throwable $e) { error_log('[GEGISS] ua_orders_schema: ' . $e->getMessage()); }
}
function ua_delete_gate(PDO $pdo, array $u, string $module, ?string $entityId = null): void
{
    if (!empty($u['is_super'])) { return; }
    ua_orders_schema($pdo);
    $o = g_query($pdo, "SELECT id FROM delete_orders WHERE to_user_id = ? AND module IN (?, '*') AND (entity_id IS NULL OR entity_id = ?) AND uses_left > 0 AND revoked_at IS NULL AND expires_at > ? ORDER BY CASE WHEN entity_id IS NULL THEN 1 ELSE 0 END, id LIMIT 1",
        [(int) $u['id'], $module, (string) $entityId, gmdate('Y-m-d H:i:s')])->fetch();
    if (!$o || g_query($pdo, 'UPDATE delete_orders SET uses_left = uses_left - 1 WHERE id = ? AND uses_left > 0', [(int) $o['id']])->rowCount() < 1) {
        g_security_log('delete_without_order', 'u=' . (int) $u['id'] . ' m=' . preg_replace('/[^a-z_]/', '', $module));
        ua_audit($pdo, $u, 'suppression_refusee_sans_ordre', $module, (string) $entityId, []);
        g_fail(403, 'Suppression réservée au super administrateur. Demandez-lui un ordre de suppression (valable pour une durée limitée).');
    }
    ua_audit($pdo, $u, 'suppression_sur_ordre', $module, (string) $entityId, ['ordre' => (int) $o['id']]);
}

function ua_can(array $u, string $module, string $action): bool
{
    return $u['is_super'] || !empty($u['rights'][$module][$action]);
}

/* MAJ 01/12-C — un droit accordé sur UN département vaut pour les fiches de CE département seulement. */
function ua_dep_module(string $dep): ?string
{
    if (in_array($dep, ['minperso', 'gcv', 'developpement', 'ecole'], true)) { return $dep; }
    if (!preg_match('/^[A-Za-z0-9_]{1,36}$/', $dep) || in_array($dep, ['biens', 'finance', 'secretariat'], true)) { return null; }
    return 'dep_' . $dep;
}
function ua_can_dep(array $u, string $base, string $action, string $dep): bool
{
    if (ua_can($u, $base, $action)) { return true; }
    $m = ua_dep_module($dep);
    return $m !== null && ua_can($u, $m, $action);
}
function ua_any_dep(array $u, string $action): bool
{
    foreach ((array) ($u['rights'] ?? []) as $m => $a) {
        if ((str_starts_with((string) $m, 'dep_') || in_array($m, ['minperso', 'gcv', 'developpement', 'ecole'], true)) && !empty($a[$action])) { return true; }
    }
    return false;
}

function ua_require(array $u, string $module, string $action): void
{
    if (!ua_can($u, $module, $action)) {
        g_security_log('right_denied', 'u=' . (int) $u['id'] . ' ' . preg_replace('/[^a-z_.]/', '', $module . '.' . $action));
        g_fail(403, 'Accès refusé : droit « ' . $module . ' / ' . $action . ' » non accordé.');
    }
}

/** Église imposée à l'utilisateur : la sienne (jamais celle que le navigateur prétend). Super : celle demandée, sinon null (= toutes). */
function ua_church_scope(array $u, $requested = null): ?int
{
    if ($u['is_super']) { return $requested !== null && $requested !== '' ? (int) $requested : null; }
    if ($u['church_id'] === null) { g_fail(403, 'Votre compte n\'est rattaché à aucune église.'); }
    if ($requested !== null && $requested !== '' && (int) $requested !== $u['church_id']) {
        g_security_log('church_scope_denied', 'u=' . (int) $u['id'] . ' req=' . (int) $requested);
        g_fail(403, 'Accès refusé : cette église n\'est pas la vôtre.');
    }
    return $u['church_id'];
}

/**
 * V1.84 : église d'une écriture. Compte rattaché : sa propre église. Compte global : l'église demandée ; à défaut son église de rattachement (si le compte « super » en a une),
 * sinon l'unique église du serveur ; sinon null (l'appelant refuse : aucune église n'est devinée).
 */
function ua_church_write(PDO $pdo, array $u, $requested = null): ?int
{
    $c = ua_church_scope($u, $requested);
    if ($c !== null || !$u['is_super']) { return $c; }
    if (!empty($u['church_id'])) { return (int) $u['church_id']; }
    $all = g_query($pdo, 'SELECT id FROM churches ORDER BY id LIMIT 2')->fetchAll();
    return count($all) === 1 ? (int) $all[0]['id'] : null;
}

/** Droits accordables : seulement ceux que le demandeur détient lui-même (aucune élévation de privilège). */
function ua_can_grant(array $caller, array $rights): bool
{
    if ($caller['is_super']) { return true; }
    foreach ($rights as $mod => $acts) {
        foreach (UA_ACTIONS as $a) { if (!empty($acts[$a]) && !ua_can($caller, (string) $mod, $a)) { return false; } }
    }
    return true;
}

function ua_role_rights(PDO $pdo, int $roleId): array
{
    return ua_rights($pdo, ['id' => 0, 'role_id' => $roleId]);
}

/** Église (créée à la demande, sous un district « Non classé ») retrouvée par nom normalisé. */
function ua_church_canon(string $name): string
{
    // clé « tolérante » : « Église Adventiste de Matete », « eglise adventiste Matete » et « Matete (SDA) » donnent la même clé
    $t = function_exists('iconv') ? (string) @iconv('UTF-8', 'ASCII//TRANSLIT', $name) : $name;
    $t = strtolower($t !== '' ? $t : $name);
    $w = preg_split('/[^a-z0-9]+/', $t, -1, PREG_SPLIT_NO_EMPTY) ?: [];
    $stop = ['eglise', 'eglises', 'adventiste', 'adventistes', 'adventist', 'sda', 'du', 'de', 'des', 'la', 'le', 'les', 'd', 'l', 'septieme', 'jour', '7eme', '7e', 'sdj'];
    $w = array_values(array_diff($w, $stop));
    sort($w);
    return $w ? implode(' ', $w) : ua_norm($name);
}
/** Église déjà existante qui est la même que $name écrite autrement (null si aucune). */
function ua_church_twin(PDO $pdo, string $name, int $exceptId = 0): ?array
{
    $k = ua_church_canon($name);
    foreach (g_query($pdo, 'SELECT id, nom FROM churches', [])->fetchAll() as $c) {
        if ((int) $c['id'] !== $exceptId && ua_church_canon((string) $c['nom']) === $k) { return ['id' => (int) $c['id'], 'nom' => (string) $c['nom']]; }
    }
    return null;
}

function ua_church(PDO $pdo, string $name): int
{
    $name = trim($name) !== '' ? trim($name) : 'Église principale';
    $key = 'egl:' . ua_norm($name);
    $id = g_query($pdo, 'SELECT id FROM churches WHERE legacy_id = ?', [$key])->fetchColumn();
    if ($id) { return (int) $id; }
    $tw = ua_church_twin($pdo, $name);   // même église écrite autrement : on réutilise l'existante, jamais de doublon
    if ($tw) { return $tw['id']; }
    $d = g_query($pdo, 'SELECT id FROM districts WHERE legacy_id = ?', ['district:non-classe'])->fetchColumn();
    if (!$d) {
        $f = g_query($pdo, 'SELECT id FROM federations WHERE legacy_id = ?', ['fed:non-classee'])->fetchColumn();
        if (!$f) {
            $un = (int) g_query($pdo, 'SELECT id FROM unions ORDER BY id LIMIT 1')->fetchColumn();
            if ($un < 1) { g_fail(500, 'Aucune union en base : importez les données de base (02_seed).'); }
            g_query($pdo, 'INSERT INTO federations (union_id, nom, code, legacy_id) VALUES (?,?,?,?)', [$un, 'Non classée', 'NC', 'fed:non-classee']);
            $f = g_insert_id($pdo, 'federations');
        }
        g_query($pdo, 'INSERT INTO districts (federation_id, nom, legacy_id) VALUES (?,?,?)', [(int) $f, 'Non classé', 'district:non-classe']);
        $d = g_insert_id($pdo, 'districts');
    }
    g_query($pdo, 'INSERT INTO churches (district_id, nom, legacy_id) VALUES (?,?,?)', [(int) $d, mb_substr($name, 0, 150), $key]);
    return g_insert_id($pdo, 'churches');
}

/** Interdit une action sensible pendant une session « connecté en tant que » (super administrateur agissant sous un autre compte). */
function ua_forbid_impersonation(array $u, string $what = 'cette action'): void
{
    if (!empty($u['impersonator_id'])) { g_fail(403, 'Interdit en mode « connecté en tant que » : ' . $what . '. Revenez à votre compte de super administrateur.'); }
}

function ua_audit(PDO $pdo, ?array $u, string $action, ?string $entity, ?string $id, array $detail = []): void
{
    if (!empty($u['impersonator_id'])) { $detail['par_super_admin_id'] = (int) $u['impersonator_id']; }
    g_query($pdo, 'INSERT INTO audit_logs (user_id, actor, church_id, action, entity, entity_id, detail, ip, user_agent) VALUES (?,?,?,?,?,?,?,?,?)',
        [$u['id'] ?? null, $u['login'] ?? null, $u['church_id'] ?? null, mb_substr($action, 0, 60), $entity, $id, json_encode($detail, JSON_UNESCAPED_UNICODE), g_client_ip(), mb_substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 200)]);
}
