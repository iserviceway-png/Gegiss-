<?php
declare(strict_types=1);

/**
 * GEGISS — gestion des utilisateurs, rôles et droits CÔTÉ SERVEUR (module « users »).
 *   GET  a=list [church_id]                                  droit users.view
 *   GET  a=roles                                             droit users.view
 *   POST a=create {login, full_name, role, department?, church_id?, password?}        users.add
 *   POST a=update {id, full_name?, role?, department?, is_active?}                    users.edit
 *   POST a=set_rights {id, rights:{module:{view,add,edit,delete}}}                    users.edit
 *   POST a=reset_password {id}                               users.edit → mot de passe provisoire affiché UNE fois
 *   POST a=revoke_sessions {id}                              users.edit
 *   POST a=import_local {users:[…]}                          users.add  (reprise des comptes existants du navigateur)
 * Règles : cloisonnement par église ; jamais d'élévation de privilège ; pas de modification de son propre rôle/droits/état ;
 * jamais de compte « super » créé par l'API ; toute intervention est journalisée (audit_logs + déclencheurs).
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';
require_once dirname(__DIR__, 2) . '/config/sanction.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
if ($method === 'POST') { ua_forbid_impersonation($U, 'modifier les comptes, les églises ou les sauvegardes'); }   // V1.105
$act = (string) ($_GET['a'] ?? ($method === 'GET' ? 'list' : ''));

function us_row(array $r): array
{
    return ['id' => (int) $r['id'], 'login' => $r['login'], 'nom' => $r['full_name'], 'role' => $r['role'], 'service' => $r['department'], 'church_id' => $r['church_id'] !== null ? (int) $r['church_id'] : null,
        'actif' => (bool) $r['is_active'], 'must_change_pw' => (bool) $r['must_change_pw'], 'derniere_connexion' => $r['last_login_at'], 'legacy_id' => $r['legacy_id']];
}

/** Charge un utilisateur cible dans le périmètre du demandeur ; 404 sinon (pas de fuite d'existence hors périmètre). */
function us_target(PDO $pdo, array $U, $id): array
{
    $t = g_query($pdo, 'SELECT u.id, u.login, u.full_name, u.role_id, u.church_id, u.is_active, u.is_super, r.code AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?', [g_int($id, 'id')])->fetch();
    if (!$t || str_starts_with((string) $t['login'], 'supprime#') || (!$U['is_super'] && (!ua_in_scope($U, (int) $t['church_id']) || filter_var($t['is_super'], FILTER_VALIDATE_BOOLEAN)))) { g_fail(404, 'Utilisateur introuvable.'); }
    if (!$U['is_super'] && $t['role'] === 'admin' && (int) $t['id'] !== $U['id']) { g_security_log('admin_target_denied', 'u=' . $U['id']); g_fail(403, 'Seul le super administrateur gère un compte administrateur.'); }
    // Dominance : on n'agit jamais sur un compte qui détient des droits que l'on n'a pas soi-même (sinon : prise de contrôle par réinitialisation).
    if (!$U['is_super'] && (int) $t['id'] !== $U['id'] && !ua_can_grant($U, ua_rights($pdo, ['id' => (int) $t['id'], 'role_id' => (int) $t['role_id']]))) {
        g_security_log('user_dominance_denied', 'u=' . $U['id'] . ' target=' . (int) $t['id']);
        g_fail(403, 'Ce compte détient des droits supérieurs aux vôtres : vous ne pouvez pas le modifier.');
    }
    return $t;
}

/** V1.100 — cible d'une passation de service : même église, jamais un superadmin ni un compte à responsabilité élevée (administrateur, pasteur, secrétaire, trésorier, ancien principal, niveaux fédération/union/système) ni un compte qui gère les utilisateurs. */
function us_target_pass(PDO $pdo, array $U, $id): array
{
    $t = g_query($pdo, 'SELECT u.id, u.login, u.church_id, u.is_super, r.code AS role, r.level AS level FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?', [g_int($id, 'id')])->fetch();
    if (!$t || (!$U['is_super'] && (!ua_in_scope($U, (int) $t['church_id']) || filter_var($t['is_super'], FILTER_VALIDATE_BOOLEAN)))) { g_fail(404, 'Utilisateur introuvable.'); }
    $hi = in_array($t['role'], ['admin', 'pasteur', 'secretaire', 'tresorier', 'ancien_sup'], true) || $t['level'] !== 'eglise';
    $mu = (int) g_query($pdo, "SELECT COUNT(*) FROM user_module_rights WHERE user_id = ? AND module = 'users' AND (can_add OR can_edit OR can_delete)", [(int) $t['id']])->fetchColumn() > 0;
    if (!$U['is_super'] && ($hi || $mu || filter_var($t['is_super'], FILTER_VALIDATE_BOOLEAN))) {
        g_security_log('passation_target_denied', 'u=' . $U['id'] . ' target=' . (int) $t['id']);
        g_fail(403, 'Ce compte a des responsabilités élevées : la passation de service ne peut pas le modifier (utilisez « Comptes du serveur »).');
    }
    return $t;
}

function us_clean_rights($raw): array
{
    $out = [];
    foreach ((array) $raw as $mod => $acts) {
        if (!preg_match('/^[a-zA-Z0-9_]{1,40}$/', (string) $mod) || !is_array($acts)) { g_fail(422, 'Droits invalides.'); }
        $out[(string) $mod] = [];
        foreach (UA_ACTIONS as $a) { $out[(string) $mod][$a] = !empty($acts[$a]); }
    }
    return $out;
}

function us_write_rights(PDO $pdo, int $uid, array $rights): void
{
    g_query($pdo, 'DELETE FROM user_module_rights WHERE user_id = ?', [$uid]);
    foreach ($rights as $mod => $a) {
        g_query($pdo, 'INSERT INTO user_module_rights (user_id, module, can_view, can_add, can_edit, can_delete) VALUES (?,?,?,?,?,?)', [$uid, $mod, $a['view'], $a['add'], $a['edit'], $a['delete']]);
    }
}

function us_read_rights(PDO $pdo, int $uid): array
{
    $out = [];
    foreach (g_query($pdo, 'SELECT module, can_view, can_add, can_edit, can_delete FROM user_module_rights WHERE user_id = ?', [$uid])->fetchAll() as $q) { $out[$q['module']] = ['view' => (bool) $q['can_view'], 'add' => (bool) $q['can_add'], 'edit' => (bool) $q['can_edit'], 'delete' => (bool) $q['can_delete']]; }
    return $out;
}

function us_role(PDO $pdo, array $U, string $code): array
{
    $r = g_query($pdo, 'SELECT id, code, level FROM roles WHERE code = ?', [$code])->fetch();
    if (!$r) { g_fail(422, 'Rôle inconnu : ' . preg_replace('/[^a-z_0-9]/', '', $code)); }
    if (!in_array($r['level'], ['eglise'], true) && !$U['is_super']) { g_fail(403, 'Ce rôle n\'est pas attribuable par vous.'); }
    if (!$U['is_super'] && $r['code'] === 'admin') { g_security_log('role_escalation_denied', 'u=' . $U['id'] . ' role=admin'); g_fail(403, 'Seul le super administrateur attribue le rôle administrateur.'); }
    if (!ua_can_grant($U, ua_role_rights($pdo, (int) $r['id']))) {
        g_security_log('role_escalation_denied', 'u=' . $U['id'] . ' role=' . preg_replace('/[^a-z_]/', '', $code));
        g_fail(403, 'Vous ne pouvez pas attribuer un rôle plus puissant que vos propres droits.');
    }
    return $r;
}

/* Annuaire de la messagerie : noms des comptes actifs de mes eglises (et superadmin). Aucun identifiant de connexion n'est transmis. */
if ($method === 'GET' && $act === 'annuaire') {
    $sql = 'SELECT u.id, u.full_name, u.department, u.is_super, u.legacy_id, r.code AS role, c.nom AS eglise FROM users u JOIN roles r ON r.id = u.role_id LEFT JOIN churches c ON c.id = u.church_id WHERE u.is_active = TRUE';
    $args = [];
    if (!$U['is_super']) {
        $ids = array_map('intval', $U['churches'] ?? []);
        if ($U['church_id'] !== null) { $ids[] = (int) $U['church_id']; }
        $ids = array_values(array_unique($ids));
        if ($ids) {
            $in = implode(',', array_fill(0, count($ids), '?'));
            $sql .= ' AND (u.is_super = TRUE OR u.church_id IN (' . $in . ')';
            $args = $ids;
            if (ua_has_church_table($pdo)) { $sql .= ' OR u.id IN (SELECT user_id FROM user_churches WHERE church_id IN (' . $in . '))'; $args = array_merge($ids, $ids); }
            $sql .= ')';
        } else { $sql .= ' AND u.is_super = TRUE'; }
    }
    $out = [];
    foreach (g_query($pdo, $sql . ' ORDER BY u.full_name LIMIT 2000', $args)->fetchAll() as $x) {
        $l = (string) ($x['legacy_id'] ?? '');
        $out[] = ['id' => (int) $x['id'], 'local' => str_starts_with($l, 'local:') ? substr($l, 6) : '', 'nom' => $x['full_name'], 'role' => $x['role'], 'service' => $x['department'], 'super' => filter_var($x['is_super'], FILTER_VALIDATE_BOOLEAN), 'eglise' => $x['eglise']];
    }
    g_json(200, ['ok' => true, 'annuaire' => $out]);
}

if ($method === 'GET') {
    ua_require($U, 'users', 'view');
    if ($act === 'roles') {
        $rows = g_query($pdo, 'SELECT code, label, level FROM roles ORDER BY label')->fetchAll();
        g_json(200, ['ok' => true, 'roles' => array_values(array_filter($rows, fn ($r) => $U['is_super'] || $r['level'] === 'eglise'))]);
    }
    if ($act === 'supprimes') {
        if (!$U['is_super']) { g_security_log('user_deleted_list_denied', 'u=' . $U['id']); g_fail(403, 'Réservé au Superadmin.'); }
        $L = g_query($pdo, "SELECT u.id, u.login, u.full_name, r.code AS role, c.nom AS eglise FROM users u JOIN roles r ON r.id = u.role_id LEFT JOIN churches c ON c.id = u.church_id WHERE u.login LIKE 'supprime#%' ORDER BY u.full_name LIMIT 1000")->fetchAll();
        g_json(200, ['ok' => true, 'supprimes' => array_map(static fn ($r) => ['id' => (int) $r['id'], 'login' => preg_replace('/^supprime#\d+#/', '', $r['login']), 'nom' => $r['full_name'], 'role' => $r['role'], 'eglise' => $r['eglise']], $L)]);
    }
    if ($act !== 'list') { g_fail(404, 'Action inconnue.'); }
    $cid = ua_church_scope($U, $_GET['church_id'] ?? null);
    $sql = 'SELECT u.id, u.login, u.full_name, u.department, u.church_id, u.is_active, u.must_change_pw, u.last_login_at, u.legacy_id, r.code AS role FROM users u JOIN roles r ON r.id = u.role_id';
    $multi = ua_multi_filter($U, 'u.church_id', $_GET['church_id'] ?? null);
    if ($multi) { $rows = g_query($pdo, $sql . ' WHERE ' . $multi[0] . ' ORDER BY u.full_name LIMIT 1000', $multi[1])->fetchAll(); }
    else { $rows = $cid === null ? g_query($pdo, $sql . ' ORDER BY u.full_name LIMIT 1000')->fetchAll() : g_query($pdo, $sql . ' WHERE u.church_id = ? ORDER BY u.full_name LIMIT 1000', [$cid])->fetchAll(); }
    $rows = array_values(array_filter($rows, static fn ($r) => !str_starts_with((string) $r['login'], 'supprime#')));
    $table = ua_has_church_table($pdo);
    $out = [];
    foreach ($rows as $r) {
        $x = us_row($r);
        $x['eglises_confiees'] = $table ? array_map('intval', g_query($pdo, 'SELECT church_id FROM user_churches WHERE user_id = ?', [$x['id']])->fetchAll(PDO::FETCH_COLUMN)) : [];
        $x['super'] = filter_var(g_query($pdo, 'SELECT is_super FROM users WHERE id = ?', [$x['id']])->fetchColumn(), FILTER_VALIDATE_BOOLEAN);
        $x['droits_explicites'] = [];
        foreach (g_query($pdo, 'SELECT module, can_view, can_add, can_edit, can_delete FROM user_module_rights WHERE user_id = ?', [$x['id']])->fetchAll() as $q) { $x['droits_explicites'][$q['module']] = ['view' => (bool) $q['can_view'], 'add' => (bool) $q['can_add'], 'edit' => (bool) $q['can_edit'], 'delete' => (bool) $q['can_delete']]; }
        $out[] = $x;
    }
    g_json(200, ['ok' => true, 'users' => $out]);
}

$in = g_input();
if (($in['role'] ?? null) === 'admin_limite') { $in['role'] = 'admin'; }
switch ($act) {
    case 'set_churches': {   // le super administrateur confie une ou plusieurs églises à un administrateur
        if (!$U['is_super']) { g_security_log('set_churches_denied', 'u=' . $U['id']); g_fail(403, 'Seul le super administrateur attribue les églises.'); }
        if (!ua_has_church_table($pdo)) { g_fail(503, 'Table user_churches absente : relancez le fichier de correction.'); }
        $t = us_target($pdo, $U, $in['id'] ?? null);
        if ($t['role'] !== 'admin' || filter_var($t['is_super'], FILTER_VALIDATE_BOOLEAN)) { g_fail(422, 'L\'attribution de plusieurs églises concerne les comptes Administrateur.'); }
        $ids = array_values(array_unique(array_map('intval', (array) ($in['church_ids'] ?? []))));
        if (!$ids) { g_fail(422, 'Choisissez au moins une église.'); }
        foreach ($ids as $c) { if (!g_query($pdo, 'SELECT 1 FROM churches WHERE id = ?', [$c])->fetchColumn()) { g_fail(422, 'Église inconnue.'); } }
        g_tx($pdo, function () use ($pdo, $U, $t, $ids) {
            g_query($pdo, 'DELETE FROM user_churches WHERE user_id = ?', [(int) $t['id']]);
            foreach ($ids as $c) { g_query($pdo, 'INSERT INTO user_churches (user_id, church_id, granted_by) VALUES (?,?,?)', [(int) $t['id'], $c, $U['id']]); }
            if (!in_array((int) $t['church_id'], $ids, true)) { g_query($pdo, 'UPDATE users SET church_id = ? WHERE id = ?', [$ids[0], (int) $t['id']]); }
            ua_audit($pdo, $U, 'user_churches_set', 'users', (string) $t['id'], ['eglises' => $ids]);
        });
        g_json(200, ['ok' => true, 'eglises' => $ids]);
    }
    case 'delete': {   // retrait d'un compte : il disparait du systeme, ses saisies et l'historique restent ; restaurable
        if (!$U['is_super']) { g_security_log('user_delete_denied', 'u=' . $U['id']); g_fail(403, 'Seul le super administrateur supprime un compte.'); }
        $t = us_target($pdo, $U, $in['id'] ?? null);
        if ((int) $t['id'] === $U['id']) { g_fail(403, 'Vous ne pouvez pas supprimer votre propre compte.'); }
        if (filter_var($t['is_super'], FILTER_VALIDATE_BOOLEAN)) { g_fail(403, 'Un compte Superadmin ne se supprime pas.'); }
        g_tx($pdo, function () use ($pdo, $U, $t) {
            g_query($pdo, 'UPDATE users SET login = ?, is_active = ? WHERE id = ?', [mb_substr('supprime#' . (int) $t['id'] . '#' . $t['login'], 0, 80), false, (int) $t['id']]);
            g_query($pdo, 'UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', [gmdate('Y-m-d H:i:s'), (int) $t['id']]);
            ua_audit($pdo, $U, 'user_deleted', 'users', (string) $t['id'], ['login' => $t['login']]);
        });
        g_json(200, ['ok' => true]);
    }
    case 'restore': {
        if (!$U['is_super']) { g_security_log('user_restore_denied', 'u=' . $U['id']); g_fail(403, 'Seul le super administrateur restaure un compte.'); }
        $id = g_int($in['id'] ?? null, 'id');
        $login = (string) g_query($pdo, 'SELECT login FROM users WHERE id = ?', [$id])->fetchColumn();
        if (!str_starts_with($login, 'supprime#')) { g_fail(404, 'Compte supprimé introuvable.'); }
        $orig = (string) preg_replace('/^supprime#\d+#/', '', $login);
        if (g_query($pdo, 'SELECT 1 FROM users WHERE LOWER(login) = ?', [strtolower($orig)])->fetchColumn()) { g_fail(409, 'L\'identifiant « ' . $orig . ' » est déjà utilisé par un autre compte : supprimez-le d\'abord.'); }
        g_tx($pdo, function () use ($pdo, $U, $id, $orig) {
            g_query($pdo, 'UPDATE users SET login = ?, is_active = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?', [$orig, true, $id]);
            ua_audit($pdo, $U, 'user_restored', 'users', (string) $id, ['login' => $orig]);
        });
        g_json(200, ['ok' => true, 'login' => $orig]);
    }
    case 'restore_rights': {   // « precedent » : droits d'avant le dernier changement ; « role » : droits normaux du role
        if (!$U['is_super']) { g_security_log('rights_restore_denied', 'u=' . $U['id']); g_fail(403, 'Seul le super administrateur restaure les droits.'); }
        $t = us_target($pdo, $U, $in['id'] ?? null);
        if ((int) $t['id'] === $U['id']) { g_fail(403, 'Vous ne pouvez pas modifier vos propres droits.'); }
        $mode = ($in['mode'] ?? '') === 'role' ? 'role' : 'precedent';
        if ($mode === 'role') {
            if ($t['role'] === 'admin') { g_fail(422, 'Un Administrateur n\'a que les droits que vous lui accordez : utilisez « Droits précédents » ou cochez ses droits.'); }
            $rights = [];
        } else {
            $d = g_query($pdo, "SELECT detail FROM audit_logs WHERE action IN ('rights_set', 'rights_restored') AND entity = 'users' AND entity_id = ? ORDER BY id DESC LIMIT 1", [(string) $t['id']])->fetchColumn();
            $d = $d ? json_decode((string) $d, true) : null;
            if (!is_array($d) || !isset($d['avant']) || !is_array($d['avant'])) { g_fail(404, 'Aucun droit précédent enregistré pour ce compte (l\'historique commence avec cette mise à jour).'); }
            $rights = us_clean_rights($d['avant']);
        }
        g_tx($pdo, function () use ($pdo, $U, $t, $rights, $mode) {
            $avant = us_read_rights($pdo, (int) $t['id']);
            us_write_rights($pdo, (int) $t['id'], $rights);
            ua_audit($pdo, $U, 'rights_restored', 'users', (string) $t['id'], ['mode' => $mode, 'avant' => $avant]);
        });
        g_json(200, ['ok' => true, 'modules' => count($rights)]);
    }
    case 'create': {
        ua_require($U, 'users', 'add');
        $login = strtolower(g_str($in['login'] ?? null, 'login', 3, 80));
        if (!preg_match('/^[a-z0-9._@-]{3,80}$/', $login)) { g_fail(422, 'Identifiant invalide (lettres, chiffres, . _ - @).'); }
        $name = g_str($in['full_name'] ?? null, 'full_name', 2, 150);
        { $sxc = ua_church_scope($U, $in['church_id'] ?? null); $sxm = $sxc !== null ? sx_user_name($pdo, (int) $sxc, $name) : null; if ($sxm) { g_fail(422, $sxm); } }
        $role = us_role($pdo, $U, g_str($in['role'] ?? null, 'role', 2, 40));
        $cid = ua_church_scope($U, $in['church_id'] ?? null);
        if ($cid === null) { g_fail(422, 'church_id requis.'); }
        if (g_query($pdo, 'SELECT 1 FROM users WHERE LOWER(login) = ?', [$login])->fetchColumn()) { g_fail(409, 'Cet identifiant existe déjà.'); }
        $pw = isset($in['password']) && $in['password'] !== '' ? (string) $in['password'] : ua_temp_password();
        if (!ua_password_ok($pw)) { g_fail(422, 'Mot de passe trop faible (10 caractères, minuscule, majuscule, chiffre).'); }
        $id = 0;
        // V1.103 : mot de passe choisi par l'administrateur/superadmin et déclaré « définitif » → pas de changement imposé ; sinon provisoire (comportement d'origine)
        $mustChange = !(isset($in['password']) && $in['password'] !== '' && !empty($in['definitif']));
        $leg = isset($in['legacy_id']) && $in['legacy_id'] !== '' ? mb_substr('local:' . preg_replace('/[^A-Za-z0-9_.-]/', '', (string) $in['legacy_id']), 0, 64) : null;
        if ($leg !== null && g_query($pdo, 'SELECT 1 FROM users WHERE legacy_id = ?', [$leg])->fetchColumn()) { $leg = null; }
        $active = !array_key_exists('is_active', $in) || g_bool($in['is_active']);
        g_tx($pdo, function () use ($pdo, $U, $login, $name, $role, $cid, $pw, $in, &$id, $mustChange, $leg, $active) {
            g_query($pdo, 'INSERT INTO users (login, password_hash, full_name, role_id, church_id, department, is_active, must_change_pw, password_changed_at, created_by, legacy_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
                [$login, ua_hash($pw), $name, (int) $role['id'], $cid, isset($in['department']) ? mb_substr(trim((string) $in['department']), 0, 100) : null, $active, $mustChange, gmdate('Y-m-d H:i:s'), $U['id'], $leg]);
            $id = g_insert_id($pdo, 'users');
            ua_audit($pdo, $U, 'user_created', 'users', (string) $id, ['login' => $login, 'role' => $role['code']]);
        });
        g_json(201, ['ok' => true, 'id' => $id, 'mot_de_passe_provisoire' => isset($in['password']) && $in['password'] !== '' ? null : $pw]);
    }
    case 'passation': {   // V1.100 — passation de service (Musique / École du Sabbat / J.A.) : rôle de fonction + service + droits FIXES du poste ; ne touche rien d'autre
        ua_require($U, 'passation', 'add');
        $dep = (string) ($in['dep'] ?? '');
        $FN = ['musique' => ['president_chorale', 'secretaire_chorale', 'tresorier_chorale'], 'ecole' => ['moniteur_classe', 'secretaire_classe'], 'ja' => ['directeur_club', 'secretaire_club']];
        if (preg_match('/^d_[a-z0-9_]{1,40}$/', $dep)) { $FN[$dep] = ['departement']; }
        if (!isset($FN[$dep])) { g_fail(422, 'Département de passation inconnu.'); }
        $service = mb_substr(trim((string) ($in['entite'] ?? '')), 0, 100);
        if ($service === '') { g_fail(422, 'Entité (chorale / classe / club) obligatoire.'); }
        $F = ['view' => true, 'add' => true, 'edit' => true, 'delete' => true]; $V = ['view' => true, 'add' => false, 'edit' => false, 'delete' => false]; $VAE = ['view' => true, 'add' => true, 'edit' => true, 'delete' => false];
        $done = []; $out = [];
        foreach ((array) ($in['entrants'] ?? []) as $e) {
            $role = (string) ($e['role'] ?? '');
            if (!in_array($role, $FN[$dep], true)) { g_fail(422, 'Rôle de fonction non autorisé pour cette passation.'); }
            $t = g_query($pdo, 'SELECT id FROM users WHERE login = ?', [strtolower(trim((string) ($e['login'] ?? '')))])->fetchColumn();
            if (!$t) { $out[] = ['login' => (string) ($e['login'] ?? ''), 'ok' => false, 'raison' => 'compte serveur introuvable']; continue; }
            $tg = us_target_pass($pdo, $U, $t);
            if ((int) $tg['id'] === $U['id']) { g_fail(403, 'Vous ne pouvez pas modifier votre propre compte.'); }
            $r = g_query($pdo, 'SELECT id FROM roles WHERE code = ?', [$role])->fetch();
            if (!$r) { g_fail(422, 'Rôle inconnu.'); }
            $mod = strpos($dep, 'd_') === 0 ? 'dep_' . substr($dep, 2) : ($dep === 'musique' ? 'chorale' : ($dep === 'ja' ? 'clubsja' : 'maclasse'));
            $rights = [$mod => $dep === 'ecole' ? $V : (($e['fn'] ?? '') === 'sec' && $dep === 'ja' ? $VAE : $F)];
            if ($dep !== 'ecole') { $rights['mondept'] = $V; }
            if ($role === 'tresorier_chorale' || (strpos($dep, 'd_') === 0 && ($e['fn'] ?? '') === 'tres')) { $rights['mondeptfin'] = $F; }
            g_tx($pdo, function () use ($pdo, $U, $tg, $r, $service, $rights, $role) {
                g_query($pdo, 'UPDATE users SET role_id = ?, department = ? WHERE id = ?', [(int) $r['id'], $service, (int) $tg['id']]);
                foreach ($rights as $m => $a) {
                    g_query($pdo, 'DELETE FROM user_module_rights WHERE user_id = ? AND module = ?', [(int) $tg['id'], $m]);
                    g_query($pdo, 'INSERT INTO user_module_rights (user_id, module, can_view, can_add, can_edit, can_delete) VALUES (?,?,?,?,?,?)', [(int) $tg['id'], $m, $a['view'], $a['add'], $a['edit'], $a['delete']]);
                }
                ua_audit($pdo, $U, 'passation_entrant', 'users', (string) $tg['id'], ['role' => $role, 'service' => $service, 'modules' => array_keys($rights)]);
            });
            $done[(int) $tg['id']] = true; $out[] = ['login' => (string) $tg['login'], 'ok' => true];
        }
        foreach ((array) ($in['sortants'] ?? []) as $lg) {
            $t = g_query($pdo, 'SELECT id FROM users WHERE login = ?', [strtolower(trim((string) $lg))])->fetchColumn();
            if (!$t) { continue; }
            $tg = us_target_pass($pdo, $U, $t);
            if ((int) $tg['id'] === $U['id'] || isset($done[(int) $tg['id']])) { continue; }
            g_query($pdo, 'UPDATE users SET department = NULL WHERE id = ?', [(int) $tg['id']]);
            ua_audit($pdo, $U, 'passation_sortant', 'users', (string) $tg['id'], ['service' => $service]);
            $out[] = ['login' => (string) $tg['login'], 'ok' => true, 'sortant' => true];
        }
        g_json(200, ['ok' => true, 'comptes' => $out]);
    }
    case 'update': {
        ua_require($U, 'users', 'edit');
        $t = us_target($pdo, $U, $in['id'] ?? null);
        $self = (int) $t['id'] === $U['id'];
        if ((isset($in['full_name']) || (isset($in['role']) && $in['role'] !== $t['role'])) && empty($t['is_super']) && !empty($t['church_id'])) {   // mesure disciplinaire
            $sxm = sx_user_name($pdo, (int) $t['church_id'], isset($in['full_name']) ? (string) $in['full_name'] : (string) $t['full_name']);
            if ($sxm && (isset($in['full_name']) || isset($in['role']))) { g_fail(422, $sxm); }
        }
        $sets = []; $args = []; $detail = [];
        if (isset($in['full_name'])) { $sets[] = 'full_name = ?'; $args[] = g_str($in['full_name'], 'full_name', 2, 150); }
        if (array_key_exists('department', $in)) { $sets[] = 'department = ?'; $args[] = $in['department'] === null ? null : mb_substr(trim((string) $in['department']), 0, 100); }
        if (isset($in['role']) && $in['role'] !== $t['role']) {
            if ($self) { g_fail(403, 'Vous ne pouvez pas modifier votre propre rôle.'); }
            $r = us_role($pdo, $U, (string) $in['role']);
            $sets[] = 'role_id = ?'; $args[] = (int) $r['id']; $detail['role'] = [$t['role'], $r['code']];
        }
        if (isset($in['is_active'])) {
            $act2 = g_bool($in['is_active']);
            if ($self && !$act2) { g_fail(403, 'Vous ne pouvez pas désactiver votre propre compte.'); }
            if ($act2 !== filter_var($t['is_active'], FILTER_VALIDATE_BOOLEAN)) { if (!$U['is_super']) { g_security_log('user_active_denied', 'u=' . $U['id']); g_fail(403, 'Seul le super administrateur active ou désactive un utilisateur.'); } $sets[] = 'is_active = ?'; $args[] = $act2; $detail['actif'] = $act2; }
        }
        // V1.103 : mot de passe défini par l'administrateur/superadmin (jamais pour soi-même : « changer mon mot de passe »)
        $newPw = isset($in['password']) && $in['password'] !== '' ? (string) $in['password'] : null;
        if ($newPw !== null) {
            if ($self) { g_fail(403, 'Utilisez « changer mon mot de passe ».'); }
            if (!ua_password_ok($newPw)) { g_fail(422, 'Mot de passe trop faible (10 caractères, minuscule, majuscule, chiffre).'); }
            $sets[] = 'password_hash = ?'; $args[] = ua_hash($newPw);
            $sets[] = 'must_change_pw = ?'; $args[] = empty($in['definitif']);
            $sets[] = 'failed_attempts = 0'; $sets[] = 'locked_until = NULL';
            $sets[] = 'password_changed_at = ?'; $args[] = gmdate('Y-m-d H:i:s');
            $detail['mot_de_passe'] = 'défini par ' . $U['id'];
        }
        if (isset($in['legacy_id']) && $in['legacy_id'] !== '') {
            $leg = mb_substr('local:' . preg_replace('/[^A-Za-z0-9_.-]/', '', (string) $in['legacy_id']), 0, 64);
            if (!g_query($pdo, 'SELECT 1 FROM users WHERE legacy_id = ? AND id <> ?', [$leg, (int) $t['id']])->fetchColumn()) { $sets[] = 'legacy_id = ?'; $args[] = $leg; }
        }
        if (!$sets) { g_fail(422, 'Aucune modification.'); }
        $args[] = (int) $t['id'];
        g_tx($pdo, function () use ($pdo, $U, $t, $sets, $args, $detail, $newPw) {
            if ($newPw !== null) { g_query($pdo, 'UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', [gmdate('Y-m-d H:i:s'), (int) $t['id']]); }
            g_query($pdo, 'UPDATE users SET ' . implode(', ', $sets) . ' WHERE id = ?', $args);
            if (isset($detail['actif']) && $detail['actif'] === false) { g_query($pdo, 'UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', [gmdate('Y-m-d H:i:s'), (int) $t['id']]); }
            ua_audit($pdo, $U, 'user_updated', 'users', (string) $t['id'], $detail);
        });
        g_json(200, ['ok' => true]);
    }
    case 'set_rights': {
        ua_require($U, 'users', 'edit');
        $t = us_target($pdo, $U, $in['id'] ?? null);
        if ((int) $t['id'] === $U['id']) { g_security_log('self_rights_denied', 'u=' . $U['id']); g_fail(403, 'Vous ne pouvez pas modifier vos propres droits.'); }
        $rights = us_clean_rights($in['rights'] ?? []);
        if (!ua_can_grant($U, $rights)) { g_security_log('rights_escalation_denied', 'u=' . $U['id']); g_fail(403, 'Vous ne pouvez accorder que des droits que vous détenez vous-même.'); }
        g_tx($pdo, function () use ($pdo, $U, $t, $rights) {
            $avant = us_read_rights($pdo, (int) $t['id']);
            us_write_rights($pdo, (int) $t['id'], $rights);
            ua_audit($pdo, $U, 'rights_set', 'users', (string) $t['id'], ['modules' => array_keys($rights), 'avant' => $avant]);
        });
        g_json(200, ['ok' => true]);
    }
    case 'reset_password': {
        ua_require($U, 'users', 'edit');
        $t = us_target($pdo, $U, $in['id'] ?? null);
        if ((int) $t['id'] === $U['id']) { g_fail(403, 'Utilisez « changer mon mot de passe ».'); }
        $pw = ua_temp_password();
        g_tx($pdo, function () use ($pdo, $U, $t, $pw) {
            g_query($pdo, 'UPDATE users SET password_hash = ?, must_change_pw = ?, failed_attempts = 0, locked_until = NULL, password_changed_at = ? WHERE id = ?', [ua_hash($pw), true, gmdate('Y-m-d H:i:s'), (int) $t['id']]);
            g_query($pdo, 'UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', [gmdate('Y-m-d H:i:s'), (int) $t['id']]);
            ua_audit($pdo, $U, 'password_reset', 'users', (string) $t['id']);
        });
        g_json(200, ['ok' => true, 'mot_de_passe_provisoire' => $pw]);
    }
    case 'revoke_sessions': {
        ua_require($U, 'users', 'edit');
        $t = us_target($pdo, $U, $in['id'] ?? null);
        g_query($pdo, 'UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', [gmdate('Y-m-d H:i:s'), (int) $t['id']]);
        ua_audit($pdo, $U, 'sessions_revoked', 'users', (string) $t['id']);
        g_json(200, ['ok' => true]);
    }
    case 'import_local': {   // reprise des comptes locaux : créés avec mot de passe provisoire, changement exigé à la première connexion
        ua_require($U, 'users', 'add');
        $list = $in['users'] ?? null;
        if (!is_array($list) || count($list) > 300) { g_fail(422, 'users : liste (300 maximum) requise.'); }
        $res = ['crees' => [], 'ignores' => []];
        g_tx($pdo, function () use ($pdo, $U, $list, &$res) {
            foreach ($list as $x) {
                if (!is_array($x)) { continue; }
                $login = strtolower(trim((string) ($x['login'] ?? '')));
                $leg = isset($x['id']) ? mb_substr('local:' . preg_replace('/[^A-Za-z0-9_.-]/', '', (string) $x['id']), 0, 64) : null;
                $name = mb_substr(trim((string) ($x['nom'] ?? $login)), 0, 150);
                if (!preg_match('/^[a-z0-9._@-]{3,80}$/', $login)) { $res['ignores'][] = ['login' => $login, 'raison' => 'identifiant invalide']; continue; }
                if (g_query($pdo, "SELECT 1 FROM users WHERE login LIKE 'supprime#%' AND LOWER(login) LIKE ?", ['%#' . addcslashes($login, '%_\\')])->fetchColumn()) { $res['ignores'][] = ['login' => $login, 'raison' => 'compte supprimé par le Superadmin']; continue; }
                if (g_query($pdo, 'SELECT 1 FROM users WHERE LOWER(login) = ? OR (legacy_id IS NOT NULL AND legacy_id = ?)', [$login, $leg])->fetchColumn()) { $res['ignores'][] = ['login' => $login, 'raison' => 'déjà présent (aucun doublon créé)']; continue; }
                $roleCode = (string) ($x['role'] ?? '');
                $r = g_query($pdo, 'SELECT id, code, level FROM roles WHERE code = ?', [$roleCode])->fetch();
                if (!$r || $r['level'] !== 'eglise') { $res['ignores'][] = ['login' => $login, 'raison' => 'rôle « ' . preg_replace('/[^a-z_0-9]/', '', $roleCode) . ' » non importable']; continue; }
                if (!ua_can_grant($U, ua_role_rights($pdo, (int) $r['id']))) { $res['ignores'][] = ['login' => $login, 'raison' => 'rôle supérieur à vos droits']; continue; }
                $cid = $U['is_super'] ? ua_church($pdo, (string) ($x['eglise'] ?? '')) : $U['church_id'];
                $pw = ua_temp_password();
                g_query($pdo, 'INSERT INTO users (login, password_hash, full_name, role_id, church_id, department, is_active, must_change_pw, password_changed_at, created_by, legacy_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
                    [$login, ua_hash($pw), $name, (int) $r['id'], $cid, isset($x['service']) ? mb_substr((string) $x['service'], 0, 100) : null, empty($x['blocked']), true, gmdate('Y-m-d H:i:s'), $U['id'], $leg]);
                $uid = g_insert_id($pdo, 'users');
                $rights = [];
                foreach ((array) ($x['actions'] ?? []) as $mod => $acts) {
                    if (preg_match('/^[a-zA-Z0-9_]{1,40}$/', (string) $mod) && is_array($acts)) { foreach (UA_ACTIONS as $a) { $rights[(string) $mod][$a] = !empty($acts[$a]); } }
                }
                if (!ua_can_grant($U, $rights)) { $rights = []; }
                if ($rights) { us_write_rights($pdo, $uid, $rights); }
                $res['crees'][] = ['login' => $login, 'id' => $uid, 'mot_de_passe_provisoire' => $pw];
                ua_audit($pdo, $U, 'user_imported', 'users', (string) $uid, ['login' => $login, 'role' => $r['code']]);
            }
        });
        g_json(200, ['ok' => true] + $res);
    }
    case 'role_save': {   // V1.102 — rôle personnalisé (créé dans « Rôles ») reflété côté serveur : SUPERADMIN seul, niveau « eglise », accès « voir » aux modules choisis (moindre privilège)
        if (!$U['is_super']) { g_security_log('role_save_denied', 'u=' . $U['id']); g_fail(403, 'Seul le super administrateur gère les rôles du serveur.'); }
        $code = strtolower(preg_replace('/[^a-z0-9_]/', '', (string) ($in['code'] ?? '')));
        if (strlen($code) < 2 || strlen($code) > 40) { g_fail(422, 'Code de rôle invalide (2 à 40 caractères : a-z, 0-9, _).'); }
        $label = g_str($in['label'] ?? null, 'label', 2, 100);
        $mods = [];
        foreach ((array) ($in['modules'] ?? []) as $m) { if (preg_match('/^[a-zA-Z0-9_]{1,40}$/', (string) $m)) { $mods[(string) $m] = true; } }
        $ex = g_query($pdo, 'SELECT id, level FROM roles WHERE code = ?', [$code])->fetch();
        $mine = $ex && (int) g_query($pdo, "SELECT COUNT(*) FROM audit_logs WHERE action = 'role_saved' AND entity = 'roles' AND entity_id = ?", [$code])->fetchColumn() > 0;
        if ($ex && !$mine) { g_fail(409, 'Rôle de base du système : non modifiable ici.'); }
        $rid = 0;
        g_tx($pdo, function () use ($pdo, $U, $code, $label, $mods, $ex, &$rid) {
            if ($ex) { $rid = (int) $ex['id']; g_query($pdo, 'UPDATE roles SET label = ? WHERE id = ?', [$label, $rid]); }
            else { g_query($pdo, 'INSERT INTO roles (code, label, level) VALUES (?,?,?)', [$code, $label, 'eglise']); $rid = g_insert_id($pdo, 'roles'); }
            g_query($pdo, 'DELETE FROM role_permissions WHERE role_id = ?', [$rid]);
            foreach (array_keys($mods) as $m) {
                $pc = $m . '.view';
                $pid = g_query($pdo, 'SELECT id FROM permissions WHERE code = ?', [$pc])->fetchColumn();
                if (!$pid) { g_query($pdo, 'INSERT INTO permissions (code, label, module) VALUES (?,?,?)', [$pc, 'Voir : ' . $m, $m]); $pid = g_insert_id($pdo, 'permissions'); }
                g_query($pdo, 'INSERT INTO role_permissions (role_id, permission_id) VALUES (?,?)', [$rid, (int) $pid]);
            }
            ua_audit($pdo, $U, 'role_saved', 'roles', $code, ['modules' => array_keys($mods)]);
        });
        g_json(200, ['ok' => true, 'id' => $rid, 'code' => $code]);
    }
    case 'role_delete': {
        if (!$U['is_super']) { g_security_log('role_delete_denied', 'u=' . $U['id']); g_fail(403, 'Seul le super administrateur gère les rôles du serveur.'); }
        $code = strtolower(preg_replace('/[^a-z0-9_]/', '', (string) ($in['code'] ?? '')));
        $r = g_query($pdo, 'SELECT id FROM roles WHERE code = ?', [$code])->fetch();
        if (!$r) { g_json(200, ['ok' => true, 'absent' => true]); }
        if ((int) g_query($pdo, "SELECT COUNT(*) FROM audit_logs WHERE action = 'role_saved' AND entity = 'roles' AND entity_id = ?", [$code])->fetchColumn() < 1) { g_fail(409, 'Rôle de base du système : non supprimable.'); }
        if ((int) g_query($pdo, 'SELECT COUNT(*) FROM users WHERE role_id = ?', [(int) $r['id']])->fetchColumn() > 0) { g_fail(409, 'Des comptes du serveur utilisent encore ce rôle.'); }
        g_tx($pdo, function () use ($pdo, $U, $r, $code) {
            g_query($pdo, 'DELETE FROM role_permissions WHERE role_id = ?', [(int) $r['id']]);
            g_query($pdo, 'DELETE FROM roles WHERE id = ?', [(int) $r['id']]);
            ua_audit($pdo, $U, 'role_deleted', 'roles', $code, []);
        });
        g_json(200, ['ok' => true]);
    }
    default:
        g_fail(404, 'Action inconnue.');
}
