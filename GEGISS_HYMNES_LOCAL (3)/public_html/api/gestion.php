<?php
declare(strict_types=1);

/**
 * GEGISS — Espace « Gérer mes églises » (Administrateur et Superadmin). Aucune migration.
 *   POST a=demande   {nom, adresse, contact_nom, …}      demande publique de création d'une nouvelle église (jeton d'API, sans compte)
 *   GET  a=apercu    [q]                                 mes églises, personnes connectées, activités, comptes, membres, demandes
 *   POST a=eglise     {id, active}                       droit « eglises / modifier »
 *   POST a=utilisateur {id, active}                      droit « users / modifier »
 *   POST a=membre     {id, active}                       droit « membres / modifier »
 *   POST a=decider    {id, decision: approuver|refuser}  droit « eglises / ajouter »
 * L'Administrateur n'agit que sur les églises qui lui sont attribuées. Ce que le Superadmin a désactivé, lui seul le réactive.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

const GE_COLL = 'egl_demandes';
const GE_FIELDS = ['adresse' => 255, 'ville' => 100, 'pays' => 100, 'telephone' => 40, 'email' => 150, 'denomination' => 150, 'pasteur_principal' => 150];

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$act = (string) ($_GET['a'] ?? ($method === 'GET' ? 'apercu' : ''));

function ge_bool($v): bool { return filter_var($v, FILTER_VALIDATE_BOOLEAN); }
function ge_json($v): array { return is_array($v) ? $v : (json_decode((string) $v, true) ?: []); }

/* ── demande publique ─────────────────────────────────────────────────────── */
if ($method === 'POST' && $act === 'demande') {
    $in = g_input();
    if (g_rate_count('egl_demande', 3600, false) >= 8) { header('Retry-After: 3600'); g_fail(429, 'Trop de demandes envoyées depuis cet appareil. Réessayez dans une heure.'); }
    $d = ['nom' => g_str($in['nom'] ?? null, 'nom de l\'église', 2, 150), 'contact_nom' => g_str($in['contact_nom'] ?? null, 'votre nom', 2, 150)];
    foreach (GE_FIELDS + ['contact_fonction' => 100, 'contact_tel' => 40] as $k => $max) { $v = trim((string) (is_scalar($in[$k] ?? null) ? $in[$k] : '')); if ($v !== '') { $d[$k] = mb_substr($v, 0, $max); } }
    if (empty($d['adresse'])) { g_fail(422, 'L\'adresse de l\'église est obligatoire.'); }
    if (g_query($pdo, 'SELECT 1 FROM churches WHERE legacy_id = ? OR LOWER(nom) = ?', ['egl:' . ua_norm($d['nom']), mb_strtolower($d['nom'])])->fetchColumn()) { g_fail(409, 'Une église portant ce nom existe déjà : contactez votre administrateur.'); }
    $n = 0;
    foreach (g_query($pdo, 'SELECT data FROM app_global_records WHERE coll = ? AND deleted_at IS NULL', [GE_COLL])->fetchAll() as $r) {
        $x = ge_json($r['data']);
        if (($x['statut'] ?? '') !== 'attente') { continue; }
        $n++;
        if (ua_norm((string) ($x['nom'] ?? '')) === ua_norm($d['nom'])) { g_json(200, ['ok' => true, 'deja' => true]); }
    }
    if ($n >= 200) { g_fail(429, 'Trop de demandes en attente : contactez l\'administrateur.'); }
    g_rate_count('egl_demande', 3600, true);
    $d['statut'] = 'attente'; $d['recue_le'] = gmdate('Y-m-d H:i:s');
    g_query($pdo, 'INSERT INTO app_global_records (coll, rid, data) VALUES (?,?,?)', [GE_COLL, bin2hex(random_bytes(8)), json_encode($d, JSON_UNESCAPED_UNICODE)]);
    g_security_log('church_request', preg_replace('/[^a-z0-9]/', '', ua_norm($d['nom'])));
    g_json(201, ['ok' => true]);
}

/* ── à partir d'ici : compte Administrateur ou Superadmin ─────────────────── */
$U = ua_user($pdo);
if (!$U['is_super'] && ($U['role'] ?? '') !== 'admin') { g_security_log('gestion_denied', 'u=' . $U['id']); g_fail(403, 'Réservé à l\'administrateur.'); }

/** Églises attribuées au compte (actives ou non) ; null = toutes (superadmin). */
function ge_scope(PDO $pdo, array $U): ?array
{
    if ($U['is_super']) { return null; }
    $ids = [(int) g_query($pdo, 'SELECT church_id FROM users WHERE id = ?', [$U['id']])->fetchColumn()];
    if (ua_has_church_table($pdo)) { foreach (g_query($pdo, 'SELECT church_id FROM user_churches WHERE user_id = ?', [$U['id']])->fetchAll(PDO::FETCH_COLUMN) as $c) { $ids[] = (int) $c; } }
    return array_values(array_unique(array_filter($ids))) ?: [0];
}
/** Condition SQL (entiers uniquement). */
function ge_in(?array $sc, string $col): string { return $sc === null ? '1=1' : $col . ' IN (' . implode(',', array_map('intval', $sc)) . ')'; }

/** Vrai si la dernière désactivation connue vient d'un compte qui n'est PAS superadmin : l'administrateur peut alors réactiver. */
function ge_reversible(PDO $pdo, string $entity, int $id): bool
{
    $rows = g_query($pdo, 'SELECT a.action, a.detail, u.is_super FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id WHERE a.entity = ? AND a.entity_id = ? ORDER BY a.id DESC LIMIT 200', [$entity, (string) $id])->fetchAll();
    foreach ($rows as $r) {
        $a = (string) $r['action'];
        if (preg_match('/^(church|user|member)_deactivated$/', $a)) { return !ge_bool($r['is_super']); }
        if (preg_match('/^(church|user|member)_(activated|reactivated|restored)$/', $a)) { return false; }
        if ($a === 'user_updated') { $d = ge_json($r['detail']); if (array_key_exists('actif', $d)) { return !$d['actif'] && !ge_bool($r['is_super']); } }
    }
    return false;   // origine inconnue : superadmin seulement
}

if ($method === 'GET') {
    if ($act !== 'apercu') { g_fail(404, 'Action inconnue.'); }
    $sc = ge_scope($pdo, $U);
    $may = ['eglise' => ua_can($U, 'eglises', 'edit'), 'utilisateur' => ua_can($U, 'users', 'edit'), 'membre' => ua_can($U, 'membres', 'edit'), 'demandes' => ua_can($U, 'eglises', 'add')];
    $now = time(); $nowS = gmdate('Y-m-d H:i:s', $now); $cut = gmdate('Y-m-d H:i:s', $now - 300);
    $visibles = $U['is_super'] ? '' : ' AND u.is_super = FALSE';

    $en = []; $vu = [];
    foreach (g_query($pdo, "SELECT s.user_id, s.last_seen, s.last_view, u.login, u.full_name, r.code AS role, u.church_id, c.nom AS eglise FROM user_sessions s JOIN users u ON u.id = s.user_id JOIN roles r ON r.id = u.role_id LEFT JOIN churches c ON c.id = u.church_id
        WHERE s.revoked_at IS NULL AND s.expires_at > ? AND s.last_seen IS NOT NULL AND s.last_seen > ? AND " . ge_in($sc, 'u.church_id') . $visibles . ' ORDER BY s.last_seen DESC LIMIT 500', [$nowS, $cut])->fetchAll() as $s) {
        $uid = (int) $s['user_id'];
        if (isset($vu[$uid])) { continue; }
        $vu[$uid] = true;
        $en[] = ['id' => $uid, 'nom' => $s['full_name'], 'login' => $s['login'], 'role' => $s['role'], 'eglise' => $s['eglise'] ?: '—', 'ecran' => $s['last_view'], 'vu' => substr((string) $s['last_seen'], 0, 19)];
    }

    $churches = array_map(static function (array $c) use ($pdo, $U, $vu, $en): array {
        $on = ge_bool($c['is_active']);
        return ['id' => (int) $c['id'], 'nom' => $c['nom'], 'ville' => $c['ville'], 'actif' => $on, 'bloquee_superadmin' => !$on && !$U['is_super'] && !ge_reversible($pdo, 'churches', (int) $c['id']),
            'connectes' => count(array_filter($en, static fn ($e) => $e['eglise'] === $c['nom']))];
    }, g_query($pdo, 'SELECT c.id, c.nom, c.ville, c.is_active FROM churches c WHERE ' . ge_in($sc, 'c.id') . ' ORDER BY c.nom LIMIT 1000')->fetchAll());

    $users = [];
    foreach (g_query($pdo, "SELECT u.id, u.login, u.full_name, u.is_active, u.is_super, u.last_login_at, r.code AS role, c.nom AS eglise FROM users u JOIN roles r ON r.id = u.role_id LEFT JOIN churches c ON c.id = u.church_id
        WHERE u.login NOT LIKE 'supprime#%' AND " . ge_in($sc, 'u.church_id') . $visibles . ' ORDER BY u.full_name LIMIT 1000')->fetchAll() as $x) {
        $on = ge_bool($x['is_active']);
        $prot = ge_bool($x['is_super']) || (int) $x['id'] === $U['id'] || (!$U['is_super'] && $x['role'] === 'admin');
        $users[] = ['id' => (int) $x['id'], 'nom' => $x['full_name'], 'login' => $x['login'], 'role' => $x['role'], 'eglise' => $x['eglise'] ?: '—', 'actif' => $on, 'connecte' => isset($vu[(int) $x['id']]), 'derniere_connexion' => $x['last_login_at'] !== null ? substr((string) $x['last_login_at'], 0, 19) : null,
            'protege' => $prot, 'bloque_superadmin' => !$on && !$prot && !$U['is_super'] && !ge_reversible($pdo, 'users', (int) $x['id'])];
    }

    $q = mb_substr(trim((string) ($_GET['q'] ?? '')), 0, 60);
    $like = '%' . str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], mb_strtolower($q)) . '%';
    $members = [];
    foreach (g_query($pdo, 'SELECT m.id, m.full_name, c.nom AS eglise, a.is_active FROM members m LEFT JOIN churches c ON c.id = m.church_id LEFT JOIN member_access a ON a.member_id = m.id
        WHERE LOWER(m.full_name) LIKE ? AND ' . ge_in($sc, 'm.church_id') . ' ORDER BY m.full_name LIMIT 60', [$like])->fetchAll() as $x) {
        $on = $x['is_active'] === null || ge_bool($x['is_active']);
        $members[] = ['id' => (int) $x['id'], 'nom' => $x['full_name'], 'eglise' => $x['eglise'] ?: '—', 'actif' => $on, 'bloque_superadmin' => !$on && !$U['is_super'] && !ge_reversible($pdo, 'members', (int) $x['id'])];
    }

    $feed = [];
    $w = $U['is_super'] ? '' : ' AND u.is_super = FALSE AND ' . ge_in($sc, 'u.church_id') . ' AND (a.church_id IS NULL OR ' . ge_in($sc, 'a.church_id') . ')';
    foreach (g_query($pdo, "SELECT a.created_at, a.action, a.entity, a.entity_id, u.full_name, c.nom AS eglise FROM audit_logs a JOIN users u ON u.id = a.user_id LEFT JOIN churches c ON c.id = u.church_id
        WHERE a.created_at >= ? AND a.action NOT IN ('consultation', 'insert', 'update') AND NOT (a.entity = 'app_records' AND a.entity_id = 'histo')" . $w . ' ORDER BY a.id DESC LIMIT 60', [gmdate('Y-m-d H:i:s', $now - 7 * 86400)])->fetchAll() as $a) {
        $feed[] = ['quand' => $a['created_at'], 'qui' => $a['full_name'], 'eglise' => $a['eglise'] ?: '—', 'action' => $a['action'], 'sur' => $a['entity'], 'ref' => $a['entity_id']];
    }

    $dem = [];
    if ($may['demandes']) {
        foreach (g_query($pdo, 'SELECT rid, data FROM app_global_records WHERE coll = ? AND deleted_at IS NULL ORDER BY id DESC LIMIT 300', [GE_COLL])->fetchAll() as $r) {
            $x = ge_json($r['data']);
            $statut = (string) ($x['statut'] ?? '');
            if ($statut !== 'attente' && !$U['is_super'] && (int) ($x['decidee_par_id'] ?? 0) !== $U['id']) { continue; }
            $dem[] = ['id' => $r['rid']] + $x;
        }
    }
    g_json(200, ['ok' => true, 'maintenant' => $nowS, 'super' => (bool) $U['is_super'], 'droits' => $may, 'modules_accordes' => count(array_filter($U['rights'], static fn ($r) => !empty($r['view']))),
        'eglises' => $churches, 'connectes' => $en, 'utilisateurs' => $users, 'membres' => $members, 'activites' => $feed, 'demandes' => $dem]);
}

ua_forbid_impersonation($U, 'modifier les comptes, les églises ou les sauvegardes');
$in = g_input();
$sc = ge_scope($pdo, $U);
$dans = static fn (int $c): bool => $sc === null || in_array($c, $sc, true);
$etat = static function () use ($in): bool {
    $on = filter_var($in['active'] ?? null, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
    if ($on === null) { g_fail(422, 'active (true/false) requis.'); }
    return $on;
};
$bloque = static function (bool $on, bool $actuel, string $entity, int $id) use ($pdo, $U): void {
    if ($on && !$actuel && !$U['is_super'] && !ge_reversible($pdo, $entity, $id)) { g_security_log('reactivation_denied', 'u=' . $U['id'] . ' ' . $entity . '=' . $id); g_fail(403, 'Désactivation décidée par le Superadmin : lui seul peut réactiver.'); }
};

switch ($act) {
    case 'eglise': {
        $id = g_int($in['id'] ?? null, 'id'); $on = $etat();
        if (!$dans($id)) { g_security_log('church_scope_denied', 'u=' . $U['id'] . ' req=' . $id); g_fail(404, 'Église introuvable.'); }
        ua_require($U, 'eglises', 'edit');
        $c = g_query($pdo, 'SELECT id, nom, is_active FROM churches WHERE id = ?', [$id])->fetch();
        if (!$c) { g_fail(404, 'Église introuvable.'); }
        $actuel = ge_bool($c['is_active']);
        if ($actuel === $on) { g_json(200, ['ok' => true, 'actif' => $on]); }
        $bloque($on, $actuel, 'churches', $id);
        g_tx($pdo, function () use ($pdo, $U, $id, $on, $c) {
            g_query($pdo, 'UPDATE churches SET is_active = ? WHERE id = ?', [$on, $id]);
            if (!$on) { g_query($pdo, 'UPDATE user_sessions SET revoked_at = ? WHERE revoked_at IS NULL AND user_id IN (SELECT id FROM users WHERE church_id = ? AND is_super = ? AND id <> ?)', [gmdate('Y-m-d H:i:s'), $id, false, $U['id']]); }
            ua_audit($pdo, $U, $on ? 'church_activated' : 'church_deactivated', 'churches', (string) $id, ['nom' => $c['nom']]);
        });
        g_json(200, ['ok' => true, 'actif' => $on]);
    }
    case 'utilisateur': {
        $id = g_int($in['id'] ?? null, 'id'); $on = $etat();
        $t = g_query($pdo, 'SELECT u.id, u.login, u.church_id, u.is_active, u.is_super, r.code AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?', [$id])->fetch();
        if (!$t || str_starts_with((string) $t['login'], 'supprime#') || !$dans((int) $t['church_id']) || (!$U['is_super'] && ge_bool($t['is_super']))) { g_fail(404, 'Utilisateur introuvable.'); }
        ua_require($U, 'users', 'edit');
        if ($id === $U['id'] || ge_bool($t['is_super'])) { g_fail(403, 'Ce compte ne peut pas être modifié ici.'); }
        if (!$U['is_super'] && $t['role'] === 'admin') { g_security_log('admin_target_denied', 'u=' . $U['id']); g_fail(403, 'Seul le Superadmin gère un compte administrateur.'); }
        $actuel = ge_bool($t['is_active']);
        if ($actuel === $on) { g_json(200, ['ok' => true, 'actif' => $on]); }
        $bloque($on, $actuel, 'users', $id);
        g_tx($pdo, function () use ($pdo, $U, $t, $id, $on) {
            g_query($pdo, 'UPDATE users SET is_active = ? WHERE id = ?', [$on, $id]);
            if ($on) { g_query($pdo, 'UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?', [$id]); }
            else { g_query($pdo, 'UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', [gmdate('Y-m-d H:i:s'), $id]); }
            ua_audit($pdo, $U, $on ? 'user_activated' : 'user_deactivated', 'users', (string) $id, ['login' => $t['login']]);
        });
        g_json(200, ['ok' => true, 'actif' => $on]);
    }
    case 'membre': {
        $id = g_int($in['id'] ?? null, 'id'); $on = $etat();
        $m = g_query($pdo, 'SELECT id, church_id, full_name FROM members WHERE id = ?', [$id])->fetch();
        if (!$m || !$dans((int) $m['church_id'])) { g_fail(404, 'Membre introuvable.'); }
        ua_require($U, 'membres', 'edit');
        $a = g_query($pdo, 'SELECT is_active FROM member_access WHERE member_id = ?', [$id])->fetch();
        $actuel = !$a || ge_bool($a['is_active']);
        if ($actuel === $on) { g_json(200, ['ok' => true, 'actif' => $on]); }
        $bloque($on, $actuel, 'members', $id);
        g_tx($pdo, function () use ($pdo, $U, $m, $a, $id, $on) {
            if (!$a) { g_query($pdo, 'INSERT INTO member_access (member_id, church_id, qr_active) VALUES (?,?,?)', [$id, (int) $m['church_id'], false]); }
            g_query($pdo, 'UPDATE member_access SET is_active = ? WHERE member_id = ?', [$on, $id]);
            ua_audit($pdo, $U, $on ? 'member_activated' : 'member_deactivated', 'members', (string) $id, ['nom' => $m['full_name']]);
        });
        g_json(200, ['ok' => true, 'actif' => $on]);
    }
    case 'decider': {
        ua_require($U, 'eglises', 'add');
        $rid = preg_replace('/[^a-f0-9]/', '', (string) ($in['id'] ?? ''));
        $decision = (string) ($in['decision'] ?? '');
        if (!in_array($decision, ['approuver', 'refuser'], true)) { g_fail(422, 'Décision : approuver ou refuser.'); }
        if (!$U['is_super'] && !ua_has_church_table($pdo)) { g_fail(503, 'Table user_churches absente : relancez le fichier de mise à jour avec le mot de passe PostgreSQL.'); }
        $cid = null;
        g_tx($pdo, function () use ($pdo, $U, $rid, $decision, $in, &$cid) {
            $r = g_query($pdo, 'SELECT id, data FROM app_global_records WHERE coll = ? AND rid = ? AND deleted_at IS NULL' . (g_is_pg($pdo) ? ' FOR UPDATE' : ''), [GE_COLL, $rid])->fetch();
            if (!$r) { g_fail(404, 'Demande introuvable.'); }
            $d = ge_json($r['data']);
            if (($d['statut'] ?? '') !== 'attente') { g_fail(409, 'Cette demande a déjà été traitée.'); }
            if ($decision === 'approuver') {
                if (g_query($pdo, 'SELECT 1 FROM churches WHERE legacy_id = ? OR LOWER(nom) = ?', ['egl:' . ua_norm((string) $d['nom']), mb_strtolower((string) $d['nom'])])->fetchColumn()) { g_fail(409, 'Une église portant ce nom existe déjà : refusez la demande ou voyez le Superadmin.'); }
                $cid = ua_church($pdo, (string) $d['nom']);
                $sets = ['is_active = ?']; $args = [true];
                foreach (GE_FIELDS as $k => $max) { if (!empty($d[$k])) { $sets[] = $k . ' = ?'; $args[] = mb_substr((string) $d[$k], 0, $max); } }
                $args[] = $cid;
                g_query($pdo, 'UPDATE churches SET ' . implode(', ', $sets) . ' WHERE id = ?', $args);
                if (!$U['is_super']) { g_query($pdo, 'INSERT INTO user_churches (user_id, church_id, granted_by) VALUES (?,?,?)', [$U['id'], $cid, $U['id']]); }
                ua_audit($pdo, $U, 'church_created', 'churches', (string) $cid, ['nom' => $d['nom'], 'demande' => $rid]);
                $d['statut'] = 'approuvee'; $d['church_id'] = $cid;
            } else {
                $d['statut'] = 'refusee'; $d['motif'] = mb_substr(trim((string) ($in['motif'] ?? '')), 0, 300);
            }
            $d['decidee_par'] = $U['full_name'] ?? $U['login']; $d['decidee_par_id'] = $U['id']; $d['decidee_le'] = gmdate('Y-m-d H:i:s');
            g_query($pdo, 'UPDATE app_global_records SET data = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [json_encode($d, JSON_UNESCAPED_UNICODE), $U['id'], (int) $r['id']]);
            ua_audit($pdo, $U, 'church_request_' . $d['statut'], 'app_global_records', $rid, ['nom' => $d['nom']]);
        });
        g_json(200, ['ok' => true, 'church_id' => $cid]);
    }
    default:
        g_fail(404, 'Action inconnue.');
}
