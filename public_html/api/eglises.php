<?php
declare(strict_types=1);

/**
 * GEGISS — Églises CÔTÉ SERVEUR (V1.102). Aucune migration : utilise la table `churches` existante.
 *   GET  a=list                       super : toutes les églises ; autre compte : la sienne seulement
 *   POST a=create {nom, adresse?, ville?, pays?, telephone?, email?, denomination?, pasteur_principal?}   SUPERADMIN seul ; idempotent (même nom → fiche existante réactivée)
 *   POST a=update {id, …mêmes champs}  superadmin, ou compte de CETTE église ayant le droit « eglises » (modifier)
 *   POST a=delete {id, purge?}        SUPERADMIN seul ; sans données liées : suppression ; avec données : refus (409) sauf purge=true → église DÉSACTIVÉE (rien n'est effacé)
 * Chaque intervention est journalisée (audit_logs). Une église désactivée n'est jamais détruite : elle peut être réactivée par « create » du même nom.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
if ($method === 'POST') { ua_forbid_impersonation($U, 'modifier les comptes, les églises ou les sauvegardes'); }   // V1.105
$act = (string) ($_GET['a'] ?? ($method === 'GET' ? 'list' : ''));

const EG_FIELDS = ['adresse' => 255, 'ville' => 100, 'pays' => 100, 'telephone' => 40, 'email' => 150, 'denomination' => 150, 'pasteur_principal' => 150];

function eg_row(array $r): array
{
    return ['id' => (int) $r['id'], 'nom' => $r['nom'], 'adresse' => $r['adresse'], 'ville' => $r['ville'], 'pays' => $r['pays'], 'telephone' => $r['telephone'], 'email' => $r['email'],
        'denomination' => $r['denomination'], 'pasteur_principal' => $r['pasteur_principal'], 'actif' => filter_var($r['is_active'], FILTER_VALIDATE_BOOLEAN), 'cle' => $r['legacy_id']];
}

function eg_fields(array $in): array
{
    $o = [];
    foreach (EG_FIELDS as $k => $max) { if (array_key_exists($k, $in)) { $v = trim((string) $in[$k]); $o[$k] = $v === '' ? null : mb_substr($v, 0, $max); } }
    return $o;
}

const EG_COLS = 'id, nom, adresse, ville, pays, telephone, email, denomination, pasteur_principal, is_active, legacy_id';

if ($method === 'GET') {
    if ($act === 'consult') {   // V1.105 : le SUPER ADMINISTRATEUR consulte une église en LECTURE SEULE, sans y « entrer » (aucune écriture, aucun changement d'église courante)
        if (!$U['is_super']) { g_security_log('church_consult_denied', 'u=' . $U['id']); g_fail(403, 'Réservé au super administrateur.'); }
        $cid = (int) ($_GET['id'] ?? 0);
        $c = g_query($pdo, 'SELECT ' . EG_COLS . ' FROM churches WHERE id = ?', [$cid])->fetch();
        if (!$c) { g_fail(404, 'Église introuvable.'); }
        $n = static fn (string $sql, array $a = []): int => (int) g_query($pdo, $sql, $a)->fetchColumn();
        $members = $n('SELECT COUNT(*) FROM members WHERE church_id = ?', [$cid]);
        $byStatus = g_query($pdo, 'SELECT COALESCE(status, \'—\') AS s, COUNT(*) AS n FROM members WHERE church_id = ? GROUP BY 1 ORDER BY 2 DESC LIMIT 8', [$cid])->fetchAll();
        $fin = g_query($pdo, 'SELECT entry_type AS t, currency AS d, COUNT(*) AS n, COALESCE(SUM(amount),0) AS total FROM finance_entries WHERE church_id = ? GROUP BY 1,2 ORDER BY 1,2 LIMIT 40', [$cid])->fetchAll();
        $users = g_query($pdo, 'SELECT u.id, u.login, u.full_name, r.code AS role, u.is_active, u.last_login_at, (SELECT MAX(s.last_seen) FROM user_sessions s WHERE s.user_id = u.id AND s.revoked_at IS NULL) AS vu FROM users u JOIN roles r ON r.id = u.role_id WHERE u.church_id = ? ORDER BY u.full_name LIMIT 200', [$cid])->fetchAll();
        $act10 = g_query($pdo, 'SELECT a.created_at, a.actor, a.action, a.entity FROM audit_logs a WHERE a.church_id = ? OR a.user_id IN (SELECT id FROM users WHERE church_id = ?) ORDER BY a.id DESC LIMIT 15', [$cid, $cid])->fetchAll();
        ua_audit($pdo, $U, 'church_consulted', 'churches', (string) $cid, ['nom' => $c['nom']]);
        g_json(200, ['ok' => true, 'eglise' => eg_row($c), 'membres' => $members, 'membres_par_statut' => $byStatus,
            'visiteurs' => $n('SELECT COUNT(*) FROM visitors WHERE church_id = ?', [$cid]), 'baptemes' => $n('SELECT COUNT(*) FROM baptisms WHERE church_id = ?', [$cid]),
            'finance' => $fin, 'utilisateurs' => array_map(static fn ($r) => ['id' => (int) $r['id'], 'login' => $r['login'], 'nom' => $r['full_name'], 'role' => $r['role'], 'actif' => filter_var($r['is_active'], FILTER_VALIDATE_BOOLEAN), 'derniere_connexion' => $r['last_login_at'], 'vu' => $r['vu']], $users),
            'activite' => $act10, 'sauvegardes' => $n('SELECT COUNT(*) FROM server_backups WHERE church_id = ?', [$cid]), 'lecture_seule' => true]);
    }
    if ($act !== 'list') { g_fail(404, 'Action inconnue.'); }
    if ($U['is_super']) { $rows = g_query($pdo, 'SELECT ' . EG_COLS . ' FROM churches ORDER BY nom LIMIT 2000')->fetchAll(); }
    else { $ids = ($U['churches'] ?? []) ?: [(int) ($U['church_id'] ?? 0)]; $rows = g_query($pdo, 'SELECT ' . EG_COLS . ' FROM churches WHERE id IN (' . implode(',', array_fill(0, count($ids), '?')) . ') ORDER BY nom', $ids)->fetchAll(); }
    g_json(200, ['ok' => true, 'eglises' => array_map('eg_row', $rows)]);
}

$in = g_input();
switch ($act) {
    case 'create': {
        if (!$U['is_super']) { g_security_log('church_create_denied', 'u=' . $U['id']); g_fail(403, 'Seul le super administrateur ajoute une église.'); }
        $nom = g_str($in['nom'] ?? null, 'nom', 2, 150);
        $id = 0; $deja = false;
        g_tx($pdo, function () use ($pdo, $U, $nom, $in, &$id, &$deja) {
            $key = 'egl:' . ua_norm($nom);
            $deja = (bool) g_query($pdo, 'SELECT 1 FROM churches WHERE legacy_id = ?', [$key])->fetchColumn();
            if (!$deja && ($tw = ua_church_twin($pdo, $nom))) { g_fail(409, 'Doublon d\'église : « ' . $tw['nom'] . ' » existe déjà (même église écrite autrement). Aucune église n\'a été créée.'); }
            $id = ua_church($pdo, $nom);
            $f = eg_fields($in);
            $sets = ['is_active = ?']; $args = [true];
            foreach ($f as $k => $v) { $sets[] = $k . ' = ?'; $args[] = $v; }
            $args[] = $id;
            g_query($pdo, 'UPDATE churches SET ' . implode(', ', $sets) . ' WHERE id = ?', $args);
            ua_audit($pdo, $U, $deja ? 'church_reactivated' : 'church_created', 'churches', (string) $id, ['nom' => $nom]);
        });
        g_json($deja ? 200 : 201, ['ok' => true, 'id' => $id, 'deja' => $deja]);
    }
    case 'update': {
        $id = g_int($in['id'] ?? null, 'id');
        $c = g_query($pdo, 'SELECT id FROM churches WHERE id = ?', [$id])->fetch();
        if (!$c || !ua_in_scope($U, $id)) { g_fail(404, 'Église introuvable.'); }
        if (!$U['is_super']) { ua_require($U, 'eglises', 'edit'); }
        $f = eg_fields($in);
        if (isset($in['nom']) && $U['is_super']) { $f = ['nom' => g_str($in['nom'], 'nom', 2, 150)] + $f; if (($tw = ua_church_twin($pdo, $f['nom'], $id))) { g_fail(409, 'Doublon d\'église : « ' . $tw['nom'] . ' » porte déjà ce nom (ou presque). Renommage refusé.'); } }
        if (!$f) { g_fail(422, 'Aucune modification.'); }
        $sets = []; $args = [];
        foreach ($f as $k => $v) { $sets[] = $k . ' = ?'; $args[] = $v; }
        $args[] = $id;
        g_tx($pdo, function () use ($pdo, $U, $id, $sets, $args, $f) {
            g_query($pdo, 'UPDATE churches SET ' . implode(', ', $sets) . ' WHERE id = ?', $args);
            ua_audit($pdo, $U, 'church_updated', 'churches', (string) $id, ['champs' => array_keys($f)]);
        });
        g_json(200, ['ok' => true]);
    }
    case 'delete': {
        if (!$U['is_super']) { g_security_log('church_delete_denied', 'u=' . $U['id']); g_fail(403, 'Seul le super administrateur retire une église.'); }
        $id = g_int($in['id'] ?? null, 'id');
        $c = g_query($pdo, 'SELECT id, nom FROM churches WHERE id = ?', [$id])->fetch();
        if (!$c) { g_json(200, ['ok' => true, 'absent' => true]); }
        $nm = (int) g_query($pdo, 'SELECT COUNT(*) FROM members WHERE church_id = ?', [$id])->fetchColumn();
        $nu = (int) g_query($pdo, 'SELECT COUNT(*) FROM users WHERE church_id = ?', [$id])->fetchColumn();
        $nd = (int) g_query($pdo, 'SELECT COUNT(*) FROM app_records WHERE church_id = ?', [$id])->fetchColumn();
        $nb = 0; try { $nb = (int) g_query($pdo, 'SELECT COUNT(*) FROM server_backups WHERE church_id = ?', [$id])->fetchColumn(); } catch (Throwable $e) { $nb = 0; }
        $liees = $nm + $nu + $nd + $nb;
        if ($liees > 0 && empty($in['purge'])) { g_fail(409, 'Église liée à des données (' . $nm . ' membre(s), ' . $nu . ' compte(s), ' . $nd . ' enregistrement(s)' . ($nb ? ', ' . $nb . ' sauvegarde(s)' : '') . ') : confirmez pour la DÉSACTIVER (rien n\'est effacé).'); }
        $mode = 'supprimee';
        g_tx($pdo, function () use ($pdo, $U, $c, $liees, &$mode) {
            if ($liees > 0) { g_query($pdo, 'UPDATE churches SET is_active = ? WHERE id = ?', [false, (int) $c['id']]); $mode = 'desactivee'; }
            else { g_query($pdo, 'DELETE FROM churches WHERE id = ?', [(int) $c['id']]); }
            ua_audit($pdo, $U, 'church_' . ($mode === 'desactivee' ? 'deactivated' : 'deleted'), 'churches', (string) $c['id'], ['nom' => $c['nom']]);
        });
        g_json(200, ['ok' => true, 'mode' => $mode]);
    }
    case 'set_active': {   // V1.105 : le super administrateur active / désactive une église (les comptes de cette église sont déconnectés et ne peuvent plus se connecter tant qu'elle est désactivée ; aucune donnée supprimée)
        if (!$U['is_super']) { g_security_log('church_active_denied', 'u=' . $U['id']); g_fail(403, 'Seul le super administrateur active ou désactive une église.'); }
        $cid = (int) ($in['id'] ?? 0); $on = filter_var($in['active'] ?? null, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if ($on === null) { g_fail(422, 'active (true/false) requis.'); }
        $c = g_query($pdo, 'SELECT id, nom FROM churches WHERE id = ?', [$cid])->fetch();
        if (!$c) { g_fail(404, 'Église introuvable.'); }
        g_tx($pdo, function () use ($pdo, $U, $cid, $on, $c) {
            g_query($pdo, 'UPDATE churches SET is_active = ? WHERE id = ?', [$on, $cid]);
            if (!$on) { g_query($pdo, 'UPDATE user_sessions SET revoked_at = ? WHERE revoked_at IS NULL AND user_id IN (SELECT id FROM users WHERE church_id = ? AND is_super = ?)', [gmdate('Y-m-d H:i:s'), $cid, false]); }
            ua_audit($pdo, $U, $on ? 'church_activated' : 'church_deactivated', 'churches', (string) $cid, ['nom' => $c['nom']]);
        });
        g_json(200, ['ok' => true, 'id' => $cid, 'actif' => $on]);
    }
    default:
        g_fail(404, 'Action inconnue.');
}
