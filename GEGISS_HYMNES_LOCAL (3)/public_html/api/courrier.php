<?php
declare(strict_types=1);

/**
 * GEGISS — API du circuit de courrier Fédération ↔ Union (toutes les décisions de droit sont prises ICI).
 *
 *  GET  ?a=me | list | get&id= | file&pid= | notifications | supervision | sa_overview | perm_list | catalogue
 *  POST {a:"...", idem:"<clé unique>", ...}  — voir le tableau $POST plus bas.
 *
 * Entêtes : Authorization: Bearer <API_TOKEN> · X-Fed-Token: <jeton /api/fed_auth.php>
 * Opérations Super Administrateur : en plus X-Confirm-Password (mot de passe re-saisi) + motif obligatoire.
 * Aucune suppression physique n'existe : archivage, désactivation ou mise en quarantaine uniquement.
 */
require __DIR__ . '/_init.php';
require_once __DIR__ . '/../../config/fedauth.php';
require_once __DIR__ . '/../../config/courrier.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$A = cr_account($pdo);
cr_sweep($pdo);
if ($method === 'POST' && !empty($GLOBALS['FED_SID'])) {   // dernière opération déclarée (activité confirmée), sans contenu sensible
    try { $pa = json_decode((string) file_get_contents('php://input'), true); g_query($pdo, 'UPDATE courrier_sessions SET last_action = ?, last_action_at = ? WHERE sid = ?', [preg_replace('/[^a-z_]/', '', mb_substr((string) (is_array($pa) ? ($pa['a'] ?? '') : ''), 0, 40)), gmdate('Y-m-d H:i:s'), $GLOBALS['FED_SID']]); } catch (Throwable $e) {}
}

/* ───────────────────────── utilitaires ───────────────────────── */

function cr_load(PDO $pdo, int $id, bool $lock = false): array
{
    $c = g_query($pdo, 'SELECT * FROM courriers WHERE id = ?' . ($lock && !g_is_pg($pdo) ? ' FOR UPDATE' : ($lock ? ' FOR UPDATE' : '')), [$id])->fetch();
    if (!$c) { g_fail(404, 'Courrier introuvable.'); }
    return $c;
}

/** Charge un dossier ET vérifie la visibilité : un identifiant deviné hors périmètre répond 404 (jamais 403 informatif). */
function cr_open(PDO $pdo, array $a, int $id, bool $lock = false, string $min = 'LIMITED'): array
{
    $c = cr_load($pdo, $id, $lock);
    $lv = cr_level($pdo, $a, $c);
    $rank = ['NONE' => 0, 'PROOF' => 1, 'LIMITED' => 2, 'FULL' => 3];
    if ($rank[$lv] < $rank[$min]) {
        g_security_log('courrier_idor', 'id=' . $id . ' acct=' . (int) $a['id'] . ' lv=' . $lv);
        g_fail($lv === 'NONE' ? 404 : 403, $lv === 'NONE' ? 'Courrier introuvable.' : 'Vous n\'avez plus accès au détail de ce dossier.');
    }
    return $c;
}

function cr_idem_replay(PDO $pdo, string $idem): void
{
    if ($idem === '') { g_fail(422, 'Clé d\'idempotence « idem » obligatoire pour cette opération.'); }
    if (strlen($idem) > 80 || !preg_match('/^[A-Za-z0-9._:-]+$/', $idem)) { g_fail(422, 'Clé « idem » invalide.'); }
    $r = g_query($pdo, 'SELECT courrier_id FROM courrier_historique WHERE idem_key = ?', [$idem])->fetch()
        ?: g_query($pdo, 'SELECT id AS courrier_id FROM courriers WHERE idem_key = ?', [$idem])->fetch();
    if ($r) { g_json(200, ['ok' => true, 'replay' => true, 'courrier_id' => (int) $r['courrier_id'], 'message' => 'Opération déjà enregistrée : aucun doublon créé.']); }
}

function cr_tx(PDO $pdo, callable $fn): mixed
{
    $pdo->beginTransaction();
    try { $r = $fn(); $pdo->commit(); return $r; }
    catch (Throwable $e) { if ($pdo->inTransaction()) { $pdo->rollBack(); } throw $e; }
}

function cr_hours(array $in): int
{
    $d = $in['delai'] ?? null;
    if ($d === '24h' || $d === 24) { return 24; }
    if ($d === '48h' || $d === 48) { return 48; }
    if ($d === '72h' || $d === 72) { return 72; }
    if ($d === 'perso' || $d === 'custom') { return g_int($in['delai_heures'] ?? null, 'delai_heures', 1, 8760); }
    g_fail(422, 'Un délai est obligatoire : 24h, 48h, 72h ou « perso » avec delai_heures.');
}

function cr_limit(int $hours): string { return gmdate('Y-m-d H:i:s', time() + $hours * 3600); }

/** Le collaborateur doit relever de l'autorité du responsable (même structure, supérieur = responsable) ; le SA peut tout. */
function cr_in_perimeter(PDO $pdo, array $a, int $toId, string $structure): array
{
    $t = g_query($pdo, 'SELECT id, full_name, courrier_role, superior_id, structure_code, fed_code, is_blocked FROM federation_accounts WHERE id = ?', [$toId])->fetch();
    if (!$t || filter_var($t['is_blocked'], FILTER_VALIDATE_BOOLEAN) || (string) (g_query($pdo, 'SELECT courrier_access FROM federation_accounts WHERE id = ?', [$toId])->fetchColumn() ?: 'actif') !== 'actif') { g_fail(422, 'Destinataire introuvable ou indisponible.'); }
    $ts = strtoupper((string) (($t['structure_code'] ?? '') !== '' ? $t['structure_code'] : $t['fed_code']));
    if ($ts !== strtoupper($structure)) { g_fail(403, 'Ce collaborateur n\'appartient pas à la structure du dossier.'); }
    if (!cr_is_sa($a) && !in_array($a['crole'], CR_AUTORITES, true) && (int) $t['superior_id'] !== (int) $a['id']) {   // un directeur peut s'adresser à tout utilisateur actif de sa structure
        g_security_log('courrier_perimeter', 'acct=' . (int) $a['id'] . ' to=' . $toId);
        g_fail(403, 'Vous ne pouvez confier un dossier qu\'à un collaborateur relevant de votre autorité.');
    }
    if (!in_array((string) $t['courrier_role'], ['ASSISTANT', 'SECRETAIRE', 'TRESORIER', 'PRESIDENT'], true) || (int) $t['id'] === (int) $a['id']) {
        g_fail(422, 'Destinataire de mission invalide.');
    }
    return $t;
}

function cr_new_mission(PDO $pdo, array $c, int $from, array $to, string $instr, string $prio, int $hours, int $cycle, string $type = 'TRAITEMENT', ?string $idem = null): int
{
    g_query($pdo, 'INSERT INTO courrier_missions (courrier_id, type_mission, from_account_id, to_account_id, instruction, priorite, assigned_at, delai_heures, date_limite, statut, cycle, idem_key) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
        [(int) $c['id'], $type, $from, (int) $to['id'], $instr !== '' ? $instr : null, $prio, cr_now(), $hours, cr_limit($hours), 'ACTIVE', $cycle, $idem]);
    return g_insert_id($pdo, 'courrier_missions');
}

function cr_cur_mission(PDO $pdo, int $cid, string $type = 'TRAITEMENT'): ?array
{
    return cr_active_mission($pdo, $cid, $type);
}

function cr_mission_view(array $m): array
{
    $now = time(); $lim = cr_ts((string) $m['date_limite']); $ass = cr_ts((string) $m['assigned_at']);
    $active = in_array($m['statut'], ['ACTIVE', 'AMENDEE'], true);
    return ['id' => (int) $m['id'], 'type' => $m['type_mission'], 'de' => (int) $m['from_account_id'], 'vers' => (int) $m['to_account_id'], 'instruction' => $m['instruction'],
        'priorite' => $m['priorite'], 'affectee_le' => $m['assigned_at'], 'delai_heures' => (int) $m['delai_heures'], 'date_limite' => $m['date_limite'], 'statut' => $m['statut'], 'cycle' => (int) $m['cycle'],
        'temps_ecoule_h' => round(max(0, min($now, $lim) - $ass) / 3600, 1), 'temps_restant_h' => $active ? round(($lim - $now) / 3600, 1) : null, 'en_retard' => $active && $now > $lim,
        'prolongation' => $m['prolong_demandee_at'] ? ['motif' => $m['prolong_motif'], 'heures' => (int) $m['prolong_heures'], 'decision' => $m['prolong_decision']] : null];
}

function cr_names(PDO $pdo, array $ids): array
{
    $ids = array_values(array_unique(array_filter(array_map('intval', $ids))));
    if (!$ids) { return []; }
    $rows = g_query($pdo, 'SELECT id, full_name, courrier_role FROM federation_accounts WHERE id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')', $ids)->fetchAll();
    $o = []; foreach ($rows as $r) { $o[(int) $r['id']] = ['nom' => $r['full_name'], 'role' => $r['courrier_role']]; }
    return $o;
}

function cr_summary(array $c, string $lv): array
{
    $s = ['id' => (int) $c['id'], 'reference' => $c['reference'], 'flux' => $c['flux'], 'numero_entree' => $c['numero_entree'], 'numero_depart' => $c['numero_depart'],
        'structure_src' => $c['structure_src'], 'structure_dst' => $c['structure_dst'], 'niveau' => $lv, 'recu_at' => $c['recu_at']];
    if ($lv === 'PROOF') { $s['preuve'] = 'Transmis : votre rôle dans ce dossier est terminé.'; return $s; }
    $s += ['objet' => $c['objet'], 'statut' => $c['statut'], 'phase' => $c['phase'], 'priorite' => $c['priorite'] ?? null, 'cycle' => (int) $c['cycle'], 'parent_id' => $c['parent_id'], 'archived_at' => $c['archived_at']];
    if ($lv === 'FULL') { $s += ['holder_account_id' => $c['holder_account_id'], 'responsable_account_id' => $c['responsable_account_id']]; }
    return $s;
}

function cr_pieces(PDO $pdo, array $c, string $lv, array $a): array
{
    $rows = g_query($pdo, 'SELECT id, reponse_id, nom_fichier, type_fichier, taille, sha256, officielle, created_at AS date_ajout FROM courrier_pieces_jointes WHERE courrier_id = ? ORDER BY id', [(int) $c['id']])->fetchAll();
    if ($lv === 'FULL') { return $rows; }
    if ($lv === 'LIMITED') { return array_values(array_filter($rows, static fn($r) => filter_var($r['officielle'], FILTER_VALIDATE_BOOLEAN) && !$r['reponse_id'] || filter_var($r['officielle'], FILTER_VALIDATE_BOOLEAN))); }
    return [];
}

/* ───────────────────────── Lectures (GET) ───────────────────────── */

if ($method === 'GET') {
    $act = (string) ($_GET['a'] ?? 'me');

    if ($act === 'me' || $act === 'catalogue') {
        $cat = [];
        foreach (cr_catalogue() as $k => $m) { $cat[] = ['code' => $k, 'nom' => $m[0], 'description' => $m[1], 'perimetre' => $m[2], 'categorie' => $m[3], 'super_admin' => $m[4], 'accordee' => cr_can($A, $k)]; }
        g_json(200, ['ok' => true, 'compte' => ['id' => (int) $A['id'], 'nom' => $A['full_name'], 'role' => $A['crole'], 'structure' => $A['structure'], 'superieur' => $A['superior_id'], 'fonction' => $A['label'], 'fonctions' => $A['fonctions'], 'service' => $A['service'] !== '' ? $A['service'] : null, 'statut' => 'Connecté', 'direction' => $A['director'], 'departement' => $A['dept'] !== '' ? $A['dept'] : null, 'general_interdit' => cr_courrier_only($A), 'delegations' => $A['deleg']],
            'droits' => array_keys(array_filter($A['perms'])), 'catalogue' => $act === 'catalogue' ? $cat : null]);
    }

    if ($act === 'list') {
        $rows = cr_is_sa($A)
            ? g_query($pdo, 'SELECT * FROM courriers ORDER BY id DESC LIMIT 500')->fetchAll()
            : g_query($pdo, 'SELECT * FROM courriers WHERE structure_proprietaire = ? ORDER BY id DESC LIMIT 500', [$A['structure']])->fetchAll();
        $out = [];
        foreach ($rows as $c) {
            $lv = cr_level($pdo, $A, $c);
            if ($lv === 'NONE') { continue; }
            if (!empty($_GET['mine']) && !cr_is_sa($A) && (int) ($c['holder_account_id'] ?? 0) !== (int) $A['id']
                && !g_query($pdo, "SELECT 1 FROM courrier_missions WHERE courrier_id = ? AND to_account_id = ? AND statut IN ('ACTIVE','AMENDEE','SUSPENDUE')", [(int) $c['id'], (int) $A['id']])->fetchColumn()) { continue; }
            $out[] = cr_summary($c, $lv);
        }
        g_json(200, ['ok' => true, 'courriers' => $out]);
    }

    if ($act === 'get') {
        $id = g_int($_GET['id'] ?? null, 'id');
        $c = cr_open($pdo, $A, $id, false, 'PROOF');
        $lv = cr_level($pdo, $A, $c);
        $d = ['ok' => true, 'courrier' => cr_summary($c, $lv)];
        if ($lv === 'PROOF') {
            $ev = g_query($pdo, "SELECT created_at, action, description FROM courrier_historique WHERE courrier_id = ? AND account_id = ? AND portee <> 'ADMIN' ORDER BY id", [$id, (int) $A['id']])->fetchAll();
            $d['preuve_transmission'] = $ev; // uniquement SES propres événements : aucune suite du circuit
            g_json(200, $d);
        }
        $d['courrier']['description'] = $c['description'];
        $d['pieces'] = cr_pieces($pdo, $c, $lv, $A);
        $ms = g_query($pdo, 'SELECT * FROM courrier_missions WHERE courrier_id = ? ORDER BY id', [$id])->fetchAll();
        $vis = [];
        foreach ($ms as $m) {
            $mine = (int) $m['to_account_id'] === (int) $A['id'] || (int) $m['from_account_id'] === (int) $A['id'];
            $sup = g_query($pdo, 'SELECT 1 FROM federation_accounts WHERE id = ? AND superior_id = ?', [(int) $m['to_account_id'], (int) $A['id']])->fetchColumn() && cr_can($A, 'voir_missions_collaborateurs');
            if (cr_is_sa($A) || $mine || $sup) { $vis[] = cr_mission_view($m); }
        }
        if ($lv === 'FULL') { $d['missions'] = $vis; }
        if ($lv === 'FULL') { $d['acteurs'] = cr_names($pdo, array_merge([(int) $c['holder_account_id'], (int) $c['responsable_account_id']], array_column($vis, 'de'), array_column($vis, 'vers'))); }
        if ($lv === 'FULL') {
            $rep = g_query($pdo, 'SELECT id, version, cycle, contenu, statut, auteur_account_id, date_soumission, date_validation FROM courrier_reponses WHERE courrier_id = ? ORDER BY version', [$id])->fetchAll();
            $respId = (int) $c['responsable_account_id']; $me = (int) $A['id'];
            $canSeeWork = cr_is_sa($A) || $me === $respId || cr_can($A, 'consulter_versions') && $me === $respId
                || g_query($pdo, 'SELECT 1 FROM courrier_missions WHERE courrier_id = ? AND to_account_id = ?', [$id, $me])->fetchColumn();
            $d['reponses'] = $canSeeWork ? $rep : [];
            $d['corrections'] = $canSeeWork ? g_query($pdo, 'SELECT id, reponse_id, type_decision, commentaire, date_demande FROM courrier_corrections WHERE courrier_id = ? ORDER BY id', [$id])->fetchAll() : [];
        }
$d['envois'] = g_query($pdo, 'SELECT id, mode_envoi, destinataire, adresse, date_envoi, remis_par, recu_par, date_remise, sortie_confirmee_at, reception_destinataire_at FROM courrier_envois WHERE courrier_id = ? ORDER BY id', [$id])->fetchAll();
        $all = g_query($pdo, 'SELECT id, created_at, account_id, acteur_nom, action, ancien_statut, nouveau_statut, description, description_privee, portee, circuit_account_id FROM courrier_historique WHERE courrier_id = ? ORDER BY id', [$id])->fetchAll();
        $hist = [];
        foreach ($all as $e) {
            if (!cr_event_visible($pdo, $A, $c, $lv, $e)) { continue; }
            if (!cr_is_sa($A) && (int) $e['circuit_account_id'] !== (int) $A['id'] && $e['portee'] === 'CIRCUIT' && !cr_can($A, 'consulter_observations_circuit')) { $e['description_privee'] = null; }
            if (!cr_is_sa($A) && $e['portee'] !== 'CIRCUIT') { $e['description_privee'] = null; }
            unset($e['circuit_account_id']);
            $hist[] = $e;
        }
        $d['historique'] = $hist;
        g_json(200, $d);
    }

    if ($act === 'file') {
        $pid = g_int($_GET['pid'] ?? null, 'pid');
        $p = g_query($pdo, 'SELECT * FROM courrier_pieces_jointes WHERE id = ?', [$pid])->fetch();
        if (!$p) { g_fail(404, 'Pièce introuvable.'); }
        $c = cr_open($pdo, $A, (int) $p['courrier_id'], false, 'LIMITED');
        $lv = cr_level($pdo, $A, $c);
        if ($lv === 'LIMITED' && !filter_var($p['officielle'], FILTER_VALIDATE_BOOLEAN)) { g_fail(403, 'Pièce réservée au circuit de traitement.'); }
        $path = cr_storage() . '/' . $p['chemin'];
        if (!is_file($path) || str_contains($p['chemin'], '..')) { g_fail(404, 'Fichier indisponible.'); }
        g_query($pdo, 'INSERT INTO courrier_historique (courrier_id, account_id, acteur_nom, structure_code, action, description, portee, adresse_ip) VALUES (?,?,?,?,?,?,?,?)',
            [(int) $c['id'], (int) $A['id'], $A['full_name'], $A['structure'], 'CONSULTATION_PIECE', 'Pièce consultée : ' . $p['nom_fichier'], 'ADMIN', g_client_ip()]);
        header('Content-Type: application/octet-stream');
        header('Content-Disposition: attachment; filename="' . rawurlencode((string) $p['nom_fichier']) . '"');
        header('X-Content-Type-Options: nosniff');
        header('Content-Length: ' . (string) filesize($path));
        readfile($path);
        exit;
    }

    if ($act === 'destinataires') {   // liste dynamique : utilisateurs actifs que l'on peut réellement viser (même règle que le serveur)
        if (!cr_can($A, 'reaffecter_mission') && !cr_can($A, 'orienter') && !cr_can($A, 'transmettre') && !cr_can($A, 'reprendre_mission')) { g_fail(403, 'Accès refusé : aucune permission de transmission.'); }
        $q = mb_strtolower(trim((string) ($_GET['q'] ?? '')));
        $rows = g_query($pdo, 'SELECT id, full_name, fed_role, courrier_role, department, superior_id, COALESCE(NULLIF(structure_code,\'\'), fed_code) AS structure FROM federation_accounts WHERE is_blocked = ? AND courrier_access = ? AND courrier_role IS NOT NULL AND id <> ? ORDER BY full_name LIMIT 500', [false, 'actif', (int) $A['id']])->fetchAll();
        $fn = [];
        try { foreach (g_query($pdo, 'SELECT t.account_id, f.intitule FROM courrier_fonction_attributions t JOIN courrier_fonctions f ON f.id = t.fonction_id WHERE t.actif = ? AND f.actif = ?', [true, true])->fetchAll() as $r) { $fn[(int) $r['account_id']][] = $r['intitule']; } } catch (Throwable $e) {}
        $byId = []; foreach ($rows as $r) { $byId[(int) $r['id']] = $r; }
        $out = [];
        foreach ($rows as $r) {
            if (!cr_is_sa($A) && strtoupper((string) $r['structure']) !== $A['structure']) { continue; }
            $isAuth = in_array($A['crole'], CR_AUTORITES, true);
            if (!cr_is_sa($A) && !$isAuth && (int) $r['superior_id'] !== (int) $A['id'] && !in_array($A['crole'], ['REC_ENTRANT', 'REC_SORTANT'], true)) { continue; }
            if (in_array($A['crole'], ['REC_ENTRANT', 'REC_SORTANT'], true) && !in_array((string) $r['courrier_role'], CR_AUTORITES, true)) { continue; }
            if ($r['courrier_role'] === 'SUPERADMIN') { continue; }
            $id = (int) $r['id'];
            $fonction = !empty($fn[$id]) ? implode(', ', $fn[$id]) : cr_label(['crole' => $r['courrier_role'], 'is_dept' => false, 'director' => null]);
            $dir = !empty($r['superior_id']) && isset($byId[(int) $r['superior_id']]) ? $byId[(int) $r['superior_id']]['full_name'] : null;
            $row = ['id' => $id, 'nom' => $r['full_name'], 'fonction' => $fonction, 'service' => $r['department'] ?: null, 'direction' => $dir, 'structure' => $r['structure'], 'role' => $r['courrier_role']];
            if ($q !== '' && mb_strpos(mb_strtolower($row['nom'] . ' ' . $row['fonction'] . ' ' . ($row['service'] ?? '') . ' ' . ($row['direction'] ?? '')), $q) === false) { continue; }
            $out[] = $row;
            if (count($out) >= 50) { break; }
        }
        g_json(200, ['ok' => true, 'destinataires' => $out]);
    }

    if ($act === 'fonction_list') {   // fonctions de SA structure (actives pour tous ; toutes + utilisateurs pour les administrateurs)
        $adm = cr_can($A, 'gerer_fonctions');
        $sc = cr_is_sa($A) && !empty($_GET['structure']) ? strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string) $_GET['structure'])) : $A['structure'];
        $rows = g_query($pdo, 'SELECT id, structure_code, code, intitule, description, actif FROM courrier_fonctions WHERE structure_code = ?' . ($adm ? '' : ' AND actif = TRUE') . ' ORDER BY intitule', [$sc])->fetchAll();
        foreach ($rows as &$r) {
            $r['actif'] = filter_var($r['actif'], FILTER_VALIDATE_BOOLEAN);
            $r['utilisateurs'] = $adm ? g_query($pdo, 'SELECT a.id AS account_id, u.full_name AS nom FROM courrier_fonction_attributions a JOIN federation_accounts u ON u.id = a.account_id WHERE a.fonction_id = ? AND a.actif = ? ORDER BY u.full_name', [(int) $r['id'], true])->fetchAll() : [];
        }
        unset($r);
        $users = $adm ? g_query($pdo, 'SELECT id, full_name, courrier_role FROM federation_accounts WHERE is_blocked = ? AND COALESCE(NULLIF(structure_code,\'\'), fed_code) = ? ORDER BY full_name', [false, $sc])->fetchAll() : [];
        g_json(200, ['ok' => true, 'structure' => $sc, 'fonctions' => $rows, 'comptes' => $users]);
    }

    if ($act === 'sa_sessions') {   // supervision : session ouverte ≠ présence récente ≠ activité confirmée
        cr_require($A, 'sa_gerer_utilisateurs');
        $rows = g_query($pdo, 'SELECT s.sid, s.account_id, u.full_name, u.courrier_role, u.courrier_access, u.department, COALESCE(NULLIF(u.structure_code,\'\'), u.fed_code) AS structure, s.started_at, s.last_seen_at, s.last_action, s.last_action_at, s.expires_at, s.ended_at, s.revoked_at, s.ip
            FROM courrier_sessions s JOIN federation_accounts u ON u.id = s.account_id WHERE s.started_at > ? ORDER BY s.last_seen_at DESC LIMIT 200', [gmdate('Y-m-d H:i:s', time() - 86400)])->fetchAll();
        $fn = [];
        try { foreach (g_query($pdo, 'SELECT t.account_id, f.intitule FROM courrier_fonction_attributions t JOIN courrier_fonctions f ON f.id = t.fonction_id WHERE t.actif = ? AND f.actif = ?', [true, true])->fetchAll() as $r) { $fn[(int) $r['account_id']][] = $r['intitule']; } } catch (Throwable $e) {}
        $now = time(); $out = [];
        foreach ($rows as $r) {
            $open = !$r['ended_at'] && !$r['revoked_at'] && strtotime($r['expires_at'] . ' UTC') > $now;
            $seen = strtotime($r['last_seen_at'] . ' UTC'); $act2 = $r['last_action_at'] ? strtotime($r['last_action_at'] . ' UTC') : 0;
            $statut = !$open ? 'deconnecte' : ($r['courrier_access'] !== 'actif' ? 'suspendu' : ($now - $seen <= 120 ? 'actif' : 'inactif'));
            $out[] = ['sid' => $r['sid'], 'account_id' => (int) $r['account_id'], 'nom' => $r['full_name'], 'fonction' => !empty($fn[(int) $r['account_id']]) ? implode(', ', $fn[(int) $r['account_id']]) : $r['courrier_role'], 'service' => $r['department'], 'structure' => $r['structure'],
                'connecte_depuis' => $r['started_at'], 'derniere_presence' => $r['last_seen_at'], 'duree_session_min' => (int) floor((($open ? $now : $seen) - strtotime($r['started_at'] . ' UTC')) / 60), 'statut' => $statut, 'acces' => $r['courrier_access'],
                'presence_recente' => $open && $now - $seen <= 120, 'activite_confirmee' => $open && $act2 > 0 && $now - $act2 <= 900, 'derniere_operation' => $r['last_action'], 'derniere_operation_at' => $r['last_action_at'], 'ip' => $r['ip']];
        }
        g_json(200, ['ok' => true, 'sessions' => $out, 'serveur' => gmdate('Y-m-d H:i:s')]);
    }

    if ($act === 'sa_supervision_log') {
        cr_require($A, 'sa_consulter_audit');
        $rows = g_query($pdo, 'SELECT l.id, l.created_at, l.action, l.permission, l.old_value, l.new_value, l.motif, l.resultat, a.full_name AS acteur, l.actor_fonction, t.full_name AS cible FROM courrier_supervision_log l JOIN federation_accounts a ON a.id = l.actor_id LEFT JOIN federation_accounts t ON t.id = l.target_id ORDER BY l.id DESC LIMIT 300')->fetchAll();
        g_json(200, ['ok' => true, 'journal' => $rows]);
    }

    if ($act === 'collaborateurs') {   // collaborateurs relevant de SON autorité (le Super Administrateur voit toute sa structure cible)
        if (cr_is_sa($A)) { $r = g_query($pdo, 'SELECT id, full_name, courrier_role, COALESCE(NULLIF(structure_code,\'\'), fed_code) AS structure FROM federation_accounts WHERE is_blocked = ? AND courrier_role IS NOT NULL ORDER BY structure, full_name', [false])->fetchAll(); }
        else { $r = g_query($pdo, 'SELECT id, full_name, courrier_role FROM federation_accounts WHERE superior_id = ? AND is_blocked = ? ORDER BY full_name', [(int) $A['id'], false])->fetchAll(); }
        g_json(200, ['ok' => true, 'collaborateurs' => $r]);
    }

    if ($act === 'notifications') {
        $r = g_query($pdo, 'SELECT id, courrier_id, titre, message, lu, type_alerte, created_at FROM courrier_notifications WHERE account_id = ? ORDER BY id DESC LIMIT 100', [(int) $A['id']])->fetchAll();
        g_json(200, ['ok' => true, 'notifications' => $r]);
    }

    if ($act === 'supervision') {   // ses propres collaborateurs uniquement
        cr_require($A, 'voir_missions_collaborateurs');
        $rows = g_query($pdo, "SELECT m.*, c.reference, c.objet, t.full_name AS collab FROM courrier_missions m JOIN courriers c ON c.id = m.courrier_id JOIN federation_accounts t ON t.id = m.to_account_id
            WHERE t.superior_id = ? AND m.statut IN ('ACTIVE','AMENDEE','SOUMISE','SUSPENDUE') ORDER BY m.date_limite", [(int) $A['id']])->fetchAll();
        $o = [];
        foreach ($rows as $m) { $v = cr_mission_view($m); $v += ['reference' => $m['reference'], 'objet' => $m['objet'], 'collaborateur' => $m['collab']]; if (!cr_can($A, 'voir_echeances_collaborateurs')) { unset($v['date_limite'], $v['temps_restant_h']); } $o[] = $v; }
        if (!cr_can($A, 'voir_retards_service')) { $o = array_values(array_filter($o, static fn($v) => empty($v['en_retard']))); }
        g_json(200, ['ok' => true, 'missions' => $o]);
    }

    if ($act === 'sa_overview') {
        cr_require($A, 'sa_suivi_global');
        $rows = g_query($pdo, 'SELECT c.id, c.reference, c.flux, c.statut, c.phase, c.structure_proprietaire, c.objet, h.full_name AS detenteur, m.date_limite, m.statut AS mission_statut
            FROM courriers c LEFT JOIN federation_accounts h ON h.id = c.holder_account_id LEFT JOIN courrier_missions m ON m.courrier_id = c.id AND m.statut IN (\'ACTIVE\',\'AMENDEE\',\'SOUMISE\',\'SUSPENDUE\') ORDER BY c.id DESC LIMIT 1000')->fetchAll();
        g_json(200, ['ok' => true, 'dossiers' => $rows]);
    }

    if ($act === 'delegation_list') {   // directeur : celles qu'il a accordées ; secrétaire : celles dont il bénéficie ; SA : toutes
        $col = cr_is_sa($A) ? '1=1' : (in_array($A['crole'], CR_AUTORITES, true) ? 'd.director_id = ' . (int) $A['id'] : 'd.secretary_id = ' . (int) $A['id']);
        $rows = g_query($pdo, 'SELECT d.id, d.director_id, dd.full_name AS directeur, d.secretary_id, s.full_name AS secretaire, d.permission, d.motif, d.starts_at, d.expires_at, d.revoked_at
            FROM courrier_delegations d JOIN federation_accounts s ON s.id = d.secretary_id JOIN federation_accounts dd ON dd.id = d.director_id WHERE ' . $col . ' ORDER BY d.id DESC LIMIT 200')->fetchAll();
        g_json(200, ['ok' => true, 'delegables' => CR_DELEGABLE, 'delegations' => $rows]);
    }

    if ($act === 'perm_list') {
        cr_require($A, 'sa_gerer_permissions');
        $rows = g_query($pdo, 'SELECT id, full_name, fed_code, structure_code, courrier_role, superior_id, tasks, is_blocked FROM federation_accounts ORDER BY id')->fetchAll();
        foreach ($rows as &$r) { $t = is_string($r['tasks']) ? (json_decode($r['tasks'], true) ?: []) : (array) $r['tasks']; $r['droits_courrier'] = array_filter($t, static fn($k) => str_starts_with((string) $k, 'cr_'), ARRAY_FILTER_USE_KEY); $role = strtoupper((string) ($r['courrier_role'] ?? '')); $base = array_flip(cr_defaults($role)); $eff = []; foreach (cr_catalogue() as $code => $meta) { $on = false; if (isset($t['cr_' . $code]['view'])) { $on = (bool) $t['cr_' . $code]['view']; } if ($meta[4] && $role !== 'SUPERADMIN') { $on = false; } if ($role === 'SUPERADMIN') { $on = true; } $eff[$code] = $on; } $r['effectifs'] = $eff; unset($r['tasks']); }
        g_json(200, ['ok' => true, 'comptes' => $rows]);
    }
    g_fail(422, 'Action GET inconnue.');
}

/* ───────────────────────── Écritures (POST) ───────────────────────── */

$in  = g_input(12 * 1024 * 1024);
$act = (string) ($in['a'] ?? '');
$idem = (string) ($in['idem'] ?? '');
if (in_array($act, ['delete', 'supprimer', 'remove'], true)) {
    g_security_log('courrier_delete_attempt', 'acct=' . (int) $A['id']);
    g_fail(403, 'Aucune suppression n\'existe dans ce circuit : archivage ou quarantaine (Super Administrateur) uniquement.');
}
if ($act === 'read_notification') {
    g_query($pdo, 'UPDATE courrier_notifications SET lu = ? WHERE id = ? AND account_id = ?', [true, g_int($in['id'] ?? null, 'id'), (int) $A['id']]);
    g_json(200, ['ok' => true]);
}
cr_idem_replay($pdo, $idem);

switch ($act) {

/* 1. Réception : enregistrement + accusé + numéro d'entrée unique */
case 'register_incoming': {
    cr_require($A, 'enregistrer_entrant');
    $src = strtoupper(g_str($in['structure_src'] ?? '', 'structure_src', 2, 20));
    if (!cr_related($pdo, $src, $A['structure'])) { g_security_log('courrier_unrelated', $src . '>' . $A['structure']); g_fail(403, 'Expéditeur non rattaché à votre structure (relation Fédération ↔ Union).'); }
    $objet = g_str($in['objet'] ?? '', 'objet', 3, 300);
    $dest  = strtoupper((string) ($in['destinataire_role'] ?? ''));
    if (!in_array($dest, CR_AUTORITES, true)) { g_fail(422, 'Destinataire institutionnel : PRESIDENT, SECRETAIRE ou TRESORIER.'); }
    $accuse = !empty($in['accuser_reception']);
    if ($accuse) { cr_require($A, 'accuser_reception', 'numeroter_entrant'); }
    $date = g_date($in['date_reception'] ?? gmdate('Y-m-d'), 'date_reception');
    $res = cr_tx($pdo, function () use ($pdo, $A, $src, $objet, $dest, $accuse, $date, $in, $idem) {
        $ref = 'COR-' . gmdate('Y') . '-' . bin2hex(random_bytes(4));
        g_query($pdo, 'INSERT INTO courriers (reference, type_courrier, objet, description, expediteur_organisation, date_reception, statut, flux, structure_proprietaire, structure_src, structure_dst, phase, receptionniste_account_id, created_by_account_id, orientation_role, numero_officiel, idem_key)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [$ref, 'EXTERNE_ENTRANT', $objet, isset($in['description']) ? mb_substr((string) $in['description'], 0, 4000) : null, $src, $date, 'ENREGISTRE', 'ENTRANT', $A['structure'], $src, $A['structure'], 'RECEPTION',
            (int) $A['id'], (int) $A['id'], $dest, isset($in['numero_depart_expediteur']) ? mb_substr((string) $in['numero_depart_expediteur'], 0, 40) : null, $idem]);
        $id = g_insert_id($pdo, 'courriers');
        if (!empty($in['departement'])) { g_query($pdo, 'UPDATE courriers SET departement = ? WHERE id = ?', [mb_substr(trim((string) $in['departement']), 0, 80), $id]); }
        $c = cr_load($pdo, $id);
        foreach ((array) ($in['pieces'] ?? []) as $f) { cr_store_file($pdo, $c, $A, (array) $f, null, true); }
        $num = null;
        if ($accuse) {
            $num = cr_next_number($pdo, $A['structure'], 'ENTREE');
            g_query($pdo, 'UPDATE courriers SET numero_entree = ?, recu_at = ?, accuse_at = ?, statut = ? WHERE id = ?', [$num, cr_now(), cr_now(), 'RECU', $id]);
        }
        cr_event($pdo, $c, $A, $accuse ? 'ACCUSE_RECEPTION' : 'ENREGISTREMENT', null, $accuse ? 'RECU' : 'ENREGISTRE', 'Courrier de ' . $src . ' enregistré' . ($num ? ' — numéro d\'entrée ' . $num : ''), '', 'STRUCTURE', null, ['src' => $src]);
        return ['id' => $id, 'reference' => $ref, 'numero_entree' => $num];
    });
    g_json(201, ['ok' => true] + $res);
}

/* 2. Orientation vers le Président, le Secrétaire ou le Trésorier de la structure ; le réceptionniste perd l'accès au contenu */
case 'orient': {
    cr_require($A, 'orienter');
    $c = cr_open($pdo, $A, g_int($in['id'] ?? null, 'id'), true, 'FULL');
    if ($c['flux'] !== 'ENTRANT' || $c['phase'] !== 'RECEPTION' || empty($c['numero_entree'])) { g_fail(409, 'Le courrier doit être enregistré, accusé et numéroté avant d\'être orienté.'); }
    $role = strtoupper((string) ($in['destinataire_role'] ?? $c['orientation_role']));
    if (!in_array($role, CR_AUTORITES, true)) { g_fail(422, 'Destinataire : PRESIDENT, SECRETAIRE ou TRESORIER.'); }
    $t = g_query($pdo, "SELECT id, full_name FROM federation_accounts WHERE courrier_role = ? AND COALESCE(NULLIF(structure_code,''), fed_code) = ? AND is_blocked = ? ORDER BY id LIMIT 1", [$role, $A['structure'], false])->fetch();
    if (!$t) { g_fail(422, 'Aucun responsable « ' . $role . ' » actif dans cette structure.'); }
    cr_tx($pdo, function () use ($pdo, $A, $c, $t, $role) {
        g_query($pdo, 'UPDATE courriers SET phase = ?, statut = ?, holder_account_id = ?, responsable_account_id = ?, orientation_role = ? WHERE id = ?', ['TRAITEMENT', 'TRANSMIS', (int) $t['id'], (int) $t['id'], $role, (int) $c['id']]);
        cr_event($pdo, $c, $A, 'ORIENTATION', 'RECU', 'TRANSMIS', 'Courrier orienté vers ' . $role . ' (preuve de transmission).', 'Destinataire nominatif : ' . $t['full_name'], 'CIRCUIT', (int) $t['id'], [], $GLOBALS['idem']);
        cr_notify($pdo, (int) $c['id'], (int) $t['id'], 'Nouveau courrier', 'Le courrier ' . $c['numero_entree'] . ' vous est adressé.', 'ATTRIBUTION', 'ATTR:' . $c['id'] . ':' . $t['id'] . ':0');
    });
    g_json(200, ['ok' => true, 'message' => 'Courrier transmis. Votre accès au contenu est désormais clos (preuve de transmission conservée).']);
}

/* 3. Rédaction d'un courrier sortant (Fédération → Union ou Union → Fédération) */
case 'compose_outgoing': {
    cr_require($A, 'rediger');
    $dst = strtoupper(g_str($in['structure_dst'] ?? '', 'structure_dst', 2, 20));
    if (!cr_related($pdo, $dst, $A['structure'])) { g_fail(403, 'Destinataire non rattaché à votre structure (relation Fédération ↔ Union).'); }
    $objet = g_str($in['objet'] ?? '', 'objet', 3, 300);
    $parent = isset($in['parent_id']) ? (int) cr_open($pdo, $A, (int) $in['parent_id'], false, 'FULL')['id'] : null;
    $res = cr_tx($pdo, function () use ($pdo, $A, $dst, $objet, $in, $idem, $parent) {
        $ref = 'COR-' . gmdate('Y') . '-' . bin2hex(random_bytes(4));
        g_query($pdo, 'INSERT INTO courriers (reference, type_courrier, objet, description, date_document, statut, flux, structure_proprietaire, structure_src, structure_dst, phase, responsable_account_id, holder_account_id, created_by_account_id, parent_id, idem_key)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [$ref, 'EXTERNE_SORTANT', $objet, isset($in['contenu']) ? mb_substr((string) $in['contenu'], 0, 20000) : null, gmdate('Y-m-d'), 'BROUILLON', 'SORTANT', $A['structure'], $A['structure'], $dst, 'PREPARATION',
            (int) $A['id'], (int) $A['id'], (int) $A['id'], $parent, $idem]);
        $id = g_insert_id($pdo, 'courriers');
        if (!empty($in['departement'])) { g_query($pdo, 'UPDATE courriers SET departement = ? WHERE id = ?', [mb_substr(trim((string) $in['departement']), 0, 80), $id]); }
        $c = cr_load($pdo, $id);
        cr_event($pdo, $c, $A, 'CREATION', null, 'BROUILLON', 'Courrier sortant créé vers ' . $dst . '.', '', 'CIRCUIT', (int) $A['id']);
        return ['id' => $id, 'reference' => $ref];
    });
    g_json(201, ['ok' => true] + $res);
}

/* 4. Mission de traitement avec délai (le responsable confie à SON collaborateur) */
case 'assign': {
    cr_require($A, 'confier_traitement', 'fixer_delai');
    $c = cr_open($pdo, $A, g_int($in['id'] ?? null, 'id'), true, 'FULL');
    if ((int) $c['holder_account_id'] !== (int) $A['id'] || (int) $c['responsable_account_id'] !== (int) $A['id']) { g_fail(403, 'Seul le responsable détenteur du dossier peut le confier.'); }
    if (cr_cur_mission($pdo, (int) $c['id'])) { g_fail(409, 'Une mission est déjà en cours sur ce dossier : reprenez-la ou réaffectez-la.'); }
    $t = cr_in_perimeter($pdo, $A, g_int($in['to_account_id'] ?? null, 'to_account_id'), (string) $c['structure_proprietaire']);
    $hours = cr_hours($in);
    $instr = g_str($in['instruction'] ?? '', 'instruction', 3, 4000);
    $prio = in_array($in['priorite'] ?? 'Normale', ['Basse', 'Normale', 'Haute', 'Urgente'], true) ? (string) ($in['priorite'] ?? 'Normale') : 'Normale';
    $mid = cr_tx($pdo, function () use ($pdo, $A, $c, $t, $hours, $instr, $prio, $idem) {
        $m = cr_new_mission($pdo, $c, (int) $A['id'], $t, $instr, $prio, $hours, (int) $c['cycle']);
        g_query($pdo, 'UPDATE courriers SET holder_account_id = ?, statut = ?, phase = ? WHERE id = ?', [(int) $t['id'], 'EN_PREPARATION', 'TRAITEMENT', (int) $c['id']]);
        $lim = cr_limit($hours);
        cr_event($pdo, $c, $A, 'AFFECTATION', $c['statut'], 'EN_PREPARATION', 'Dossier confié (délai ' . $hours . ' h).', 'À ' . $t['full_name'] . ' — instruction : ' . $instr . ' — échéance ' . $lim, 'CIRCUIT', (int) $A['id'], ['mission' => $m, 'limite' => $lim], $idem);
        cr_notify($pdo, (int) $c['id'], (int) $t['id'], 'Dossier confié', 'Dossier ' . $c['reference'] . ' — délai accordé : ' . $hours . ' h. Date limite : ' . $lim . ' (UTC).', 'ATTRIBUTION', 'ATTR:' . $c['id'] . ':' . $t['id'] . ':' . $m);
        return $m;
    });
    g_json(201, ['ok' => true, 'mission_id' => $mid, 'date_limite' => cr_limit($hours), 'message' => 'Dossier confié à votre collaborateur. Échéance : ' . cr_limit($hours) . ' (UTC).']);
}

/* 5. Prolongation : demandée par le collaborateur, accordée seulement par le responsable */
case 'extension_request': {
    $c = cr_open($pdo, $A, g_int($in['id'] ?? null, 'id'), true, 'FULL');
    $m = cr_cur_mission($pdo, (int) $c['id']);
    if (!$m || (int) $m['to_account_id'] !== (int) $A['id']) { g_fail(403, 'Vous n\'êtes pas le collaborateur chargé de ce dossier.'); }
    $motif = g_str($in['motif'] ?? '', 'motif', 5, 1000); $h = g_int($in['heures'] ?? null, 'heures', 1, 720);
    cr_tx($pdo, function () use ($pdo, $A, $c, $m, $motif, $h, $idem) {
        g_query($pdo, 'UPDATE courrier_missions SET prolong_motif = ?, prolong_heures = ?, prolong_demandee_at = ?, prolong_decision = NULL WHERE id = ?', [$motif, $h, cr_now(), (int) $m['id']]);
        cr_event($pdo, $c, $A, 'PROLONGATION_DEMANDEE', null, null, 'Prolongation demandée (' . $h . ' h).', $motif, 'CIRCUIT', (int) $m['from_account_id'], [], $idem);
        cr_notify($pdo, (int) $c['id'], (int) $m['from_account_id'], 'Prolongation demandée', 'Dossier ' . $c['reference'] . ' : ' . $h . ' h demandées.', 'PROLONGATION', 'PROL:' . $m['id'] . ':' . time());
    });
    g_json(200, ['ok' => true]);
}
case 'extension_decide': {
    cr_require($A, 'autoriser_prolongation');
    $c = cr_open($pdo, $A, g_int($in['id'] ?? null, 'id'), true, 'FULL');
    $m = cr_cur_mission($pdo, (int) $c['id']);
    if (!$m || !cr_owns($A, (int) $m['from_account_id'], ['autoriser_prolongation']) || empty($m['prolong_demandee_at']) || $m['prolong_decision']) { g_fail(403, 'Aucune demande de prolongation à traiter pour vous.'); }
    $ok = !empty($in['accorder']);
    cr_tx($pdo, function () use ($pdo, $A, $c, $m, $ok, $idem) {
        if ($ok) { g_query($pdo, 'UPDATE courrier_missions SET prolong_decision = ?, prolong_decidee_at = ?, date_limite = ?, alerte_approche_at = NULL, alerte_retard_at = NULL WHERE id = ?', ['ACCORDEE', cr_now(), gmdate('Y-m-d H:i:s', max(time(), cr_ts((string) $m['date_limite'])) + (int) $m['prolong_heures'] * 3600), (int) $m['id']]); }
        else { g_query($pdo, 'UPDATE courrier_missions SET prolong_decision = ?, prolong_decidee_at = ? WHERE id = ?', ['REFUSEE', cr_now(), (int) $m['id']]); }
        cr_event($pdo, $c, $A, $ok ? 'PROLONGATION_ACCORDEE' : 'PROLONGATION_REFUSEE', null, null, 'Prolongation ' . ($ok ? 'accordée' : 'refusée') . '.', '', 'CIRCUIT', (int) $A['id'], [], $idem);
        cr_notify($pdo, (int) $c['id'], (int) $m['to_account_id'], 'Prolongation ' . ($ok ? 'accordée' : 'refusée'), 'Dossier ' . $c['reference'], 'PROLONGATION', 'PROLD:' . $m['id'] . ':' . time());
    });
    g_json(200, ['ok' => true]);
}

/* 6. Soumission pour approbation : crée une NOUVELLE version, jamais d'écrasement */
case 'submit': {
    cr_require($A, 'soumettre_approbation');
    $c = cr_open($pdo, $A, g_int($in['id'] ?? null, 'id'), true, 'FULL');
    $m = cr_cur_mission($pdo, (int) $c['id']);
    if (!$m || (int) $m['to_account_id'] !== (int) $A['id'] || !in_array($m['statut'], ['ACTIVE', 'AMENDEE'], true)) { g_fail(403, 'Ce dossier ne vous est pas confié ou n\'attend pas de travail de votre part.'); }
    $txt = g_str($in['contenu'] ?? '', 'contenu', 3, 50000);
    cr_tx($pdo, function () use ($pdo, $A, $c, $m, $txt, $in, $idem) {
        $v = 1 + (int) g_query($pdo, 'SELECT COALESCE(MAX(version),0) FROM courrier_reponses WHERE courrier_id = ?', [(int) $c['id']])->fetchColumn();
        g_query($pdo, 'INSERT INTO courrier_reponses (courrier_id, auteur_id, auteur_account_id, mission_id, version, cycle, contenu, statut, date_soumission, sha256) VALUES (?,?,?,?,?,?,?,?,?,?)',
            [(int) $c['id'], null, (int) $A['id'], (int) $m['id'], $v, (int) $c['cycle'], $txt, 'SOUMISE', cr_now(), hash('sha256', $txt)]);
        $rid = g_insert_id($pdo, 'courrier_reponses');
        foreach ((array) ($in['pieces'] ?? []) as $f) { cr_store_file($pdo, $c, $A, (array) $f, $rid, false); }
        g_query($pdo, 'UPDATE courrier_missions SET statut = ? WHERE id = ?', ['SOUMISE', (int) $m['id']]);
        g_query($pdo, 'UPDATE courriers SET holder_account_id = ?, statut = ? WHERE id = ?', [(int) $m['from_account_id'], 'A_VALIDER', (int) $c['id']]);
        cr_event($pdo, $c, $A, 'SOUMISSION', $c['statut'], 'A_VALIDER', 'Version V' . $v . ' soumise pour approbation.', '', 'CIRCUIT', (int) $m['from_account_id'], ['version' => $v], $idem);
        cr_notify($pdo, (int) $c['id'], (int) $m['from_account_id'], 'Document soumis', 'Dossier ' . $c['reference'] . ' : version V' . $v . ' à valider.', 'SOUMISSION', 'SUB:' . $rid);
    });
    g_json(200, ['ok' => true, 'message' => 'Travail soumis : le dossier est revenu chez votre responsable.']);
}

/* 7. Décision du responsable : VALIDER / AMENDER / REFUSER */
case 'decide': {
    $c = cr_open($pdo, $A, g_int($in['id'] ?? null, 'id'), true, 'FULL');
    $m = cr_cur_mission($pdo, (int) $c['id']);
    if (!$m || $m['statut'] !== 'SOUMISE' || !cr_owns($A, (int) $m['from_account_id'], ['valider', 'amender', 'refuser']) || !cr_owns($A, (int) $c['holder_account_id'], ['valider', 'amender', 'refuser'])) { g_fail(403, 'Ce dossier n\'attend pas votre décision.'); }
    $d = strtoupper((string) ($in['decision'] ?? ''));
    $last = g_query($pdo, 'SELECT id, version FROM courrier_reponses WHERE courrier_id = ? ORDER BY version DESC LIMIT 1', [(int) $c['id']])->fetch();
    if ($d === 'VALIDER') {
        cr_require($A, 'valider');
        cr_tx($pdo, function () use ($pdo, $A, $c, $m, $last, $in, $idem) {
            g_query($pdo, 'INSERT INTO courrier_validations (courrier_id, reponse_id, directeur_id, account_id, decision, commentaire, date_validation) VALUES (?,?,?,?,?,?,?)', [(int) $c['id'], (int) $last['id'], null, (int) $A['id'], 'VALIDE', isset($in['commentaire']) ? mb_substr((string) $in['commentaire'], 0, 2000) : null, cr_now()]);
            g_query($pdo, 'UPDATE courrier_reponses SET statut = ?, date_validation = ? WHERE id = ?', ['VALIDEE', cr_now(), (int) $last['id']]);
            g_query($pdo, 'UPDATE courrier_missions SET statut = ? WHERE id = ?', ['TERMINEE', (int) $m['id']]);
            g_query($pdo, 'UPDATE courriers SET statut = ?, phase = ? WHERE id = ?', ['VALIDE', 'EXPEDITION', (int) $c['id']]);
            cr_event($pdo, $c, $A, 'VALIDATION', 'A_VALIDER', 'VALIDE', 'Travail validé (V' . $last['version'] . ').', '', 'CIRCUIT', (int) $A['id'], [], $idem);
            cr_notify($pdo, (int) $c['id'], (int) $m['to_account_id'], 'Travail validé', 'Dossier ' . $c['reference'], 'VALIDATION', 'VAL:' . $last['id']);
        });
        g_json(200, ['ok' => true, 'message' => 'Validé. Vous pouvez signer puis expédier (ou confier l\'expédition).']);
    }
    if ($d === 'AMENDER') {
        cr_require($A, 'amender');
        $com = g_str($in['commentaire'] ?? '', 'commentaire', 5, 4000);   // modifications précises demandées
        $hours = isset($in['delai']) ? cr_hours($in) : max(1, (int) $m['delai_heures']);
        cr_tx($pdo, function () use ($pdo, $A, $c, $m, $last, $com, $hours, $idem) {
            g_query($pdo, 'INSERT INTO courrier_corrections (courrier_id, reponse_id, directeur_id, secretaire_id, account_id, type_decision, commentaire, zone_concernee, statut, date_demande) VALUES (?,?,?,?,?,?,?,?,?,?)', [(int) $c['id'], (int) $last['id'], null, null, (int) $A['id'], 'AMENDER', $com, 'Réponse', 'OUVERTE', cr_now()]);
            g_query($pdo, 'UPDATE courrier_reponses SET statut = ? WHERE id = ?', ['AMENDEE', (int) $last['id']]);
            g_query($pdo, 'UPDATE courrier_missions SET statut = ?, date_limite = ?, alerte_approche_at = NULL, alerte_retard_at = NULL WHERE id = ?', ['AMENDEE', cr_limit($hours), (int) $m['id']]);
            g_query($pdo, 'UPDATE courriers SET holder_account_id = ?, statut = ? WHERE id = ?', [(int) $m['to_account_id'], 'CORRECTION_DEMANDEE', (int) $c['id']]);
            cr_event($pdo, $c, $A, 'AMENDEMENT', 'A_VALIDER', 'CORRECTION_DEMANDEE', 'Modifications demandées sur V' . $last['version'] . '.', $com, 'CIRCUIT', (int) $A['id'], [], $idem);
            cr_notify($pdo, (int) $c['id'], (int) $m['to_account_id'], 'Document amendé', 'Dossier ' . $c['reference'] . ' : corrections demandées.', 'AMENDEMENT', 'AMD:' . $last['id']);
        });
        g_json(200, ['ok' => true, 'message' => 'Dossier renvoyé au collaborateur avec vos observations.']);
    }
    if ($d === 'REFUSER') {
        cr_require($A, 'refuser');
        $motif = g_str($in['motif'] ?? '', 'motif', 5, 4000);               // motif OBLIGATOIRE
        $hours = isset($in['delai']) ? cr_hours($in) : max(1, (int) $m['delai_heures']);
        cr_tx($pdo, function () use ($pdo, $A, $c, $m, $last, $motif, $hours, $idem) {
            g_query($pdo, 'INSERT INTO courrier_corrections (courrier_id, reponse_id, directeur_id, secretaire_id, account_id, type_decision, commentaire, zone_concernee, statut, date_demande) VALUES (?,?,?,?,?,?,?,?,?,?)', [(int) $c['id'], (int) $last['id'], null, null, (int) $A['id'], 'REFUSER', $motif, 'Réponse', 'OUVERTE', cr_now()]);
            g_query($pdo, 'INSERT INTO courrier_validations (courrier_id, reponse_id, directeur_id, account_id, decision, commentaire, date_validation) VALUES (?,?,?,?,?,?,?)', [(int) $c['id'], (int) $last['id'], null, (int) $A['id'], 'REFUSE', $motif, cr_now()]);
            g_query($pdo, 'UPDATE courrier_reponses SET statut = ? WHERE id = ?', ['REFUSEE', (int) $last['id']]);
            g_query($pdo, 'UPDATE courrier_missions SET statut = ? WHERE id = ?', ['TERMINEE', (int) $m['id']]);
            $t = ['id' => (int) $m['to_account_id']];
            $mid = cr_new_mission($pdo, $c, (int) $A['id'], $t, 'REPRISE COMPLÈTE — motif du refus : ' . $motif, (string) $m['priorite'], $hours, (int) $c['cycle'] + 1);
            g_query($pdo, 'UPDATE courriers SET holder_account_id = ?, statut = ?, cycle = cycle + 1 WHERE id = ?', [(int) $m['to_account_id'], 'EN_PREPARATION', (int) $c['id']]);
            cr_event($pdo, $c, $A, 'REFUS', 'A_VALIDER', 'EN_PREPARATION', 'Travail refusé : nouvelle phase de préparation (cycle ' . ((int) $c['cycle'] + 1) . ').', $motif, 'CIRCUIT', (int) $A['id'], ['mission' => $mid], $idem);
            cr_notify($pdo, (int) $c['id'], (int) $m['to_account_id'], 'Travail refusé', 'Dossier ' . $c['reference'] . ' : reprise complète requise.', 'REFUS', 'REF:' . $last['id']);
        });
        g_json(200, ['ok' => true, 'message' => 'Travail refusé : le secrétaire reprend le dossier dans une nouvelle phase. Les versions précédentes sont conservées.']);
    }
    g_fail(422, 'Décision attendue : VALIDER, AMENDER ou REFUSER.');
}

/* 8. Reprise / réaffectation par le responsable (collaborateur en retard, indisponible, bloqué) */
case 'reassign': {
    cr_require($A, 'reprendre_mission');
    $c = cr_open($pdo, $A, g_int($in['id'] ?? null, 'id'), true, 'FULL');
    $m = cr_cur_mission($pdo, (int) $c['id']);
    $sup = $m ? g_query($pdo, 'SELECT superior_id FROM federation_accounts WHERE id = ?', [(int) $m['to_account_id']])->fetchColumn() : null;   // le directeur d'un secrétaire peut reprendre sa file
    if (!$m || ((int) $m['from_account_id'] !== (int) $A['id'] && !(in_array($A['crole'], CR_AUTORITES, true) && (int) $sup === (int) $A['id']))) { g_security_log('courrier_reassign_denied', 'acct=' . (int) $A['id'] . ' c=' . (int) $c['id']); g_fail(403, 'Vous ne pouvez reprendre que les missions que vous avez vous-même confiées.'); }
    $motif = g_str($in['motif'] ?? '', 'motif', 5, 2000);
    $cause = (string) ($in['cause'] ?? '');
    $late = time() > cr_ts((string) $m['date_limite']);
    if (!($late || in_array($cause, ['INDISPONIBLE', 'BLOQUE', 'NOUVELLE_ORIENTATION'], true))) { g_fail(422, 'Reprise possible si le délai est dépassé, ou pour indisponibilité, blocage ou nouvelle orientation (champ « cause »).'); }
    $to = null; $hours = 0;
    if (!empty($in['to_account_id'])) { cr_require($A, 'reaffecter_mission'); $to = cr_in_perimeter($pdo, $A, (int) $in['to_account_id'], (string) $c['structure_proprietaire']); $hours = cr_hours($in); }
    cr_tx($pdo, function () use ($pdo, $A, $c, $m, $motif, $to, $hours, $idem) {
        g_query($pdo, 'UPDATE courrier_missions SET statut = ?, retiree_par_account_id = ?, retiree_motif = ?, retiree_at = ? WHERE id = ?', ['RETIREE', (int) $A['id'], $motif, cr_now(), (int) $m['id']]);
        $old = cr_names($pdo, [(int) $m['to_account_id']])[(int) $m['to_account_id']]['nom'] ?? '';
        if ($to) {
            $nid = cr_new_mission($pdo, $c, (int) $A['id'], $to, 'Dossier repris — motif : ' . $motif, (string) $m['priorite'], $hours, (int) $c['cycle']);
            g_query($pdo, 'UPDATE courrier_missions SET remplace_par_mission_id = ? WHERE id = ?', [$nid, (int) $m['id']]);
            g_query($pdo, 'UPDATE courriers SET holder_account_id = ?, statut = ? WHERE id = ?', [(int) $to['id'], 'EN_PREPARATION', (int) $c['id']]);
            cr_notify($pdo, (int) $c['id'], (int) $to['id'], 'Dossier réaffecté', 'Dossier ' . $c['reference'] . ' vous est confié. Délai : ' . $hours . ' h.', 'REAFFECTATION', 'REA:' . $nid);
        } else {
            g_query($pdo, 'UPDATE courriers SET holder_account_id = ?, statut = ? WHERE id = ?', [(int) $A['id'], 'TRANSMIS', (int) $c['id']]);
        }
        cr_event($pdo, $c, $A, 'REAFFECTATION', $c['statut'], $to ? 'EN_PREPARATION' : 'TRANSMIS', 'Mission retirée à l\'ancien collaborateur' . ($to ? ' et réaffectée.' : ' ; dossier repris.'), 'Ancien détenteur : ' . $old . ' — motif : ' . $motif, 'CIRCUIT', (int) $A['id'], [], $idem);
        cr_notify($pdo, (int) $c['id'], (int) $m['to_account_id'], 'Mission retirée', 'Dossier ' . $c['reference'], 'REAFFECTATION', 'RET:' . $m['id']);
    });
    g_json(200, ['ok' => true, 'message' => 'Mission retirée ; l\'historique de l\'ancien détenteur est conservé.']);
}

/* 9. Signature, expédition (main propre / e-mail), preuves, archivage automatique */
case 'sign': {
    cr_require($A, 'signer');
    $c = cr_open($pdo, $A, g_int($in['id'] ?? null, 'id'), true, 'FULL');
    if ($c['statut'] !== 'VALIDE' || !cr_owns($A, (int) $c['holder_account_id'], ['signer'])) { g_fail(409, 'Seul un courrier validé détenu par vous peut être signé.'); }
    $rep = g_query($pdo, "SELECT sha256 FROM courrier_reponses WHERE courrier_id = ? AND statut = 'VALIDEE' ORDER BY version DESC LIMIT 1", [(int) $c['id']])->fetch();
    cr_tx($pdo, function () use ($pdo, $A, $c, $rep, $idem) {
        $num = $c['numero_depart'] ?: cr_next_number($pdo, (string) $c['structure_proprietaire'], 'DEPART');
        g_query($pdo, 'UPDATE courriers SET statut = ?, numero_depart = ? WHERE id = ?', ['PRET_A_ENVOYER', $num, (int) $c['id']]);
        cr_event($pdo, $c, $A, 'SIGNATURE', 'VALIDE', 'PRET_A_ENVOYER', 'Courrier signé — numéro de départ ' . $num . '.', '', 'STRUCTURE', null, ['sha256' => $rep['sha256'] ?? null, 'signataire' => $A['full_name']], $idem);
    });
    g_json(200, ['ok' => true]);
}
case 'ship_hand':
case 'ship_email': {
    $hand = $act === 'ship_hand';
    cr_require($A, 'expedier', $hand ? 'remise_main_propre' : 'envoyer_email');
    $c = cr_open($pdo, $A, g_int($in['id'] ?? null, 'id'), true, 'FULL');
    if ($c['statut'] !== 'PRET_A_ENVOYER' || !cr_owns($A, (int) $c['holder_account_id'], ['expedier', 'envoyer_email', 'remise_main_propre'])) { g_fail(409, 'Le courrier doit être validé, signé et détenu par vous pour être expédié.'); }
    $dest = g_str($in['destinataire'] ?? '', 'destinataire', 2, 150);
    if ($hand) { $remisPar = g_str($in['remis_par'] ?? '', 'remis_par', 2, 150); $recuPar = g_str($in['recu_par'] ?? '', 'recu_par', 2, 150); $dateRem = g_date($in['date_remise'] ?? gmdate('Y-m-d'), 'date_remise'); }
    else {
        $email = (string) ($in['email'] ?? '');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150) { g_fail(422, 'Adresse e-mail invalide.'); }
        $final = g_query($pdo, "SELECT r.contenu FROM courrier_reponses r WHERE r.courrier_id = ? AND r.statut = 'VALIDEE' ORDER BY r.version DESC LIMIT 1", [(int) $c['id']])->fetchColumn() ?: (string) $c['description'];
        $msgId = cr_send_mail($email, '[' . $c['numero_depart'] . '] ' . $c['objet'], (string) $final, (string) $c['numero_depart']);   // 503 si le transport n'est pas configuré
    }
    $res = cr_tx($pdo, function () use ($pdo, $A, $c, $hand, $dest, $in, $idem, &$remisPar, &$recuPar, &$dateRem, &$email, &$msgId) {
        g_query($pdo, 'INSERT INTO courrier_envois (courrier_id, destinataire, adresse, mode_envoi, envoye_par, date_envoi, account_id, remis_par, recu_par, date_remise, message_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
            [(int) $c['id'], $dest, $hand ? null : $email, $hand ? 'MAIN_PROPRE' : 'EMAIL', null, cr_now(), (int) $A['id'], $hand ? $remisPar : null, $hand ? $recuPar : null, $hand ? $dateRem . ' 00:00:00' : null, $hand ? null : $msgId]);
        $eid = g_insert_id($pdo, 'courrier_envois');
        foreach ((array) ($in['preuves'] ?? []) as $f) { cr_store_file($pdo, $c, $A, (array) $f, null, true); }
        g_query($pdo, 'UPDATE courriers SET statut = ?, phase = ? WHERE id = ?', ['ENVOYE', 'SORTIE', (int) $c['id']]);
        $arch = cr_archive($pdo, $c, $A, true);
        cr_event($pdo, $c, $A, $hand ? 'REMISE_MAIN_PROPRE' : 'ENVOI_EMAIL', 'PRET_A_ENVOYER', 'ENVOYE', $hand ? 'Remise en main propre enregistrée.' : 'Envoyé par e-mail.', $hand ? 'Remis par ' . $remisPar . ' à ' . $recuPar : 'À ' . $email . ' — message ' . $msgId, 'STRUCTURE', null, ['envoi' => $eid, 'archive' => $arch], $idem);
        $rec = g_query($pdo, "SELECT id FROM federation_accounts WHERE courrier_role = 'REC_SORTANT' AND COALESCE(NULLIF(structure_code,''), fed_code) = ? AND is_blocked = ?", [(string) $c['structure_proprietaire'], false])->fetchAll(PDO::FETCH_COLUMN);
        foreach ($rec as $rid) { cr_notify($pdo, (int) $c['id'], (int) $rid, 'Courrier expédié', 'Confirmer la sortie du courrier ' . $c['numero_depart'], 'EXPEDITION', 'EXP:' . $eid . ':' . $rid); }
        return $eid;
    });
    g_json(200, ['ok' => true, 'envoi_id' => $res, 'statut' => $hand ? 'Remis en main propre' : 'Envoyé par e-mail', 'message' => 'Expédition enregistrée (l\'envoi n\'est pas la confirmation de réception) ; copie officielle archivée.']);
}

case 'confirm_exit': {          // réceptionniste de sortie : confirme la sortie, SANS voir le travail interne
    cr_require($A, 'accuser_sortie');
    $c = cr_open($pdo, $A, g_int($in['id'] ?? null, 'id'), true, 'LIMITED');
    $e = g_query($pdo, 'SELECT * FROM courrier_envois WHERE courrier_id = ? ORDER BY id DESC LIMIT 1', [(int) $c['id']])->fetch();
    if (!$e || $c['phase'] !== 'SORTIE') { g_fail(409, 'Aucune expédition à confirmer.'); }
    if (!empty($e['sortie_confirmee_at'])) { g_json(200, ['ok' => true, 'replay' => true]); }
    cr_tx($pdo, function () use ($pdo, $A, $c, $e, $idem) {
        g_query($pdo, 'UPDATE courrier_envois SET sortie_confirmee_at = ?, sortie_confirmee_par = ? WHERE id = ?', [cr_now(), (int) $A['id'], (int) $e['id']]);
        cr_event($pdo, $c, $A, 'CONFIRMATION_SORTIE', 'ENVOYE', 'ENVOYE', 'Sortie confirmée par le réceptionniste de sortie.', '', 'STRUCTURE', null, [], $idem);
    });
    g_json(200, ['ok' => true]);
}
case 'dest_receipt': {          // accusé de réception DU DESTINATAIRE : événement distinct de l'envoi
    cr_require($A, 'accuser_sortie');
    $c = cr_open($pdo, $A, g_int($in['id'] ?? null, 'id'), true, 'LIMITED');
    $e = g_query($pdo, 'SELECT * FROM courrier_envois WHERE courrier_id = ? ORDER BY id DESC LIMIT 1', [(int) $c['id']])->fetch();
    if (!$e || empty($e['sortie_confirmee_at'])) { g_fail(409, 'La sortie doit d\'abord être confirmée.'); }
    cr_tx($pdo, function () use ($pdo, $A, $c, $e, $idem) {
        g_query($pdo, 'UPDATE courrier_envois SET reception_destinataire_at = ? WHERE id = ?', [cr_now(), (int) $e['id']]);
        g_query($pdo, 'UPDATE courriers SET statut = ? WHERE id = ?', ['ACCUSÉ_RECEPTION', (int) $c['id']]);
        cr_event($pdo, $c, $A, 'ACCUSE_RECEPTION_DESTINATAIRE', 'ENVOYE', 'ACCUSÉ_RECEPTION', 'Réception confirmée par le destinataire.', '', 'STRUCTURE', null, [], $idem);
    });
    g_json(200, ['ok' => true]);
}
case 'archive': {
    cr_require($A, 'archiver');
    $c = cr_open($pdo, $A, g_int($in['id'] ?? null, 'id'), true, 'FULL');
    if (!in_array($c['statut'], ['ENVOYE', 'ACCUSÉ_RECEPTION', 'VALIDE', 'PRET_A_ENVOYER', 'RECU', 'TRANSMIS'], true) || !empty($c['archived_at'])) { g_fail(409, 'Ce courrier ne peut pas être archivé dans son état actuel.'); }
    cr_tx($pdo, function () use ($pdo, $A, $c, $idem) { cr_archive($pdo, $c, $A, false); g_query($pdo, 'UPDATE courriers SET statut = ? WHERE id = ?', ['ARCHIVE', (int) $c['id']]); cr_event($pdo, $c, $A, 'ARCHIVAGE', $c['statut'], 'ARCHIVE', 'Courrier archivé.', '', 'STRUCTURE', null, [], $idem); });
    g_json(200, ['ok' => true]);
}

/* ───── Super Administrateur : authentification renforcée + motif + audit ───── */
case 'sa_intervene': {
    cr_require($A, 'sa_gerer_affectations'); cr_sa_confirm($A);
    $c = cr_load($pdo, g_int($in['id'] ?? null, 'id'), true);
    $motif = g_str($in['motif'] ?? '', 'motif', 5, 2000);
    $op = (string) ($in['op'] ?? '');
    cr_tx($pdo, function () use ($pdo, $A, $c, $motif, $op, $in, $idem) {
        $m = cr_cur_mission($pdo, (int) $c['id']);
        if ($op === 'reassign') {
            cr_require($A, 'sa_reaffecter_interservices');
            $toId = g_int($in['to_account_id'] ?? null, 'to_account_id');
            $t = g_query($pdo, 'SELECT id, full_name, structure_code, fed_code FROM federation_accounts WHERE id = ? AND is_blocked = ?', [$toId, false])->fetch();
            if (!$t) { g_fail(422, 'Destinataire introuvable.'); }
            $ts = strtoupper((string) (($t['structure_code'] ?? '') !== '' ? $t['structure_code'] : $t['fed_code']));
            if ($ts !== strtoupper((string) $c['structure_proprietaire'])) { cr_require($A, 'sa_reaffecter_interstructures'); }
            $hours = cr_hours($in);
            if ($m) { g_query($pdo, 'UPDATE courrier_missions SET statut = ?, retiree_par_account_id = ?, retiree_motif = ?, retiree_at = ? WHERE id = ?', ['RETIREE', (int) $A['id'], 'SUPER ADMIN : ' . $motif, cr_now(), (int) $m['id']]); }
            $from = $m ? (int) $m['from_account_id'] : (int) $A['id'];
            $nid = cr_new_mission($pdo, $c, $from, $t, 'Réaffectation par le Super Administrateur — ' . $motif, 'Haute', $hours, (int) $c['cycle']);
            g_query($pdo, 'UPDATE courriers SET holder_account_id = ?, statut = ? WHERE id = ?', [(int) $t['id'], 'EN_PREPARATION', (int) $c['id']]);
            cr_notify($pdo, (int) $c['id'], (int) $t['id'], 'Dossier réaffecté', 'Dossier ' . $c['reference'] . ' — délai ' . $hours . ' h.', 'REAFFECTATION', 'REA:' . $nid);
        } elseif ($op === 'suspend' && $m) {
            g_query($pdo, 'UPDATE courrier_missions SET statut = ? WHERE id = ?', ['SUSPENDUE', (int) $m['id']]);
        } elseif ($op === 'unblock' && $m && $m['statut'] === 'SUSPENDUE') {
            cr_require($A, 'sa_debloquer_tous');
            g_query($pdo, 'UPDATE courrier_missions SET statut = ? WHERE id = ?', ['ACTIVE', (int) $m['id']]);
        } elseif ($op === 'new_deadline' && $m) {
            $h = cr_hours($in);
            g_query($pdo, 'UPDATE courrier_missions SET date_limite = ?, delai_heures = ?, alerte_approche_at = NULL, alerte_retard_at = NULL WHERE id = ?', [cr_limit($h), $h, (int) $m['id']]);
        } else { g_fail(422, 'Opération Super Administrateur inconnue ou sans objet : reassign | suspend | unblock | new_deadline.'); }
        cr_event($pdo, $c, $A, 'SA_' . strtoupper($op), $c['statut'], null, 'Intervention du Super Administrateur.', $motif, 'ADMIN', null, ['op' => $op], $idem);
    });
    g_security_log('courrier_sa_op', $op . ' c=' . (int) $in['id']);
    g_json(200, ['ok' => true]);
}
case 'sa_quarantine': {         // seule « suppression » admise : mise en quarantaine réversible
    cr_require($A, 'sa_suppression_controlee'); cr_sa_confirm($A);
    $c = cr_load($pdo, g_int($in['id'] ?? null, 'id'), true);
    $motif = g_str($in['motif'] ?? '', 'motif', 10, 2000);
    if (($in['confirm_phrase'] ?? '') !== 'QUARANTAINE ' . $c['reference']) { g_fail(422, 'Confirmation renforcée : envoyez confirm_phrase = « QUARANTAINE ' . $c['reference'] . ' ».'); }
    cr_tx($pdo, function () use ($pdo, $A, $c, $motif, $idem) {
        g_query($pdo, 'UPDATE courriers SET quarantine_reason = ?, phase = ? WHERE id = ?', [$motif, 'QUARANTAINE', (int) $c['id']]);
        cr_event($pdo, $c, $A, 'QUARANTAINE', $c['statut'], null, 'Dossier mis en quarantaine par le Super Administrateur.', $motif, 'ADMIN', null, [], $idem);
    });
    g_json(200, ['ok' => true, 'message' => 'Dossier en quarantaine (aucune donnée supprimée).']);
}
case 'delegation_grant': {
    // Seul le directeur concerné (ou le Super Administrateur) délègue, à SON secrétaire de direction, un droit qu'il détient lui-même.
    if (!cr_is_sa($A) && !in_array($A['crole'], CR_AUTORITES, true)) { g_security_log('courrier_deleg_denied', 'acct=' . (int) $A['id']); g_fail(403, 'Seul un directeur peut déléguer.'); }
    $sid  = g_int($in['secretary_id'] ?? null, 'secretary_id');
    $perm = (string) ($in['permission'] ?? '');
    if (!in_array($perm, CR_DELEGABLE, true)) { g_fail(422, 'Droit non délégable.'); }
    $motif = g_str($in['motif'] ?? '', 'motif', 5, 1000);
    $days  = g_int($in['jours'] ?? null, 'jours', 1, CR_DELEG_MAX_DAYS);
    $sec = g_query($pdo, 'SELECT id, courrier_role, fed_role, superior_id, is_blocked FROM federation_accounts WHERE id = ?', [$sid])->fetch();
    if (!$sec || filter_var($sec['is_blocked'], FILTER_VALIDATE_BOOLEAN) || !$sec['superior_id']) { g_fail(422, 'Secrétaire de direction introuvable ou non rattaché.'); }
    $dirId = (int) $sec['superior_id'];
    if (!cr_is_sa($A) && $dirId !== (int) $A['id']) { g_security_log('courrier_deleg_foreign', 'acct=' . (int) $A['id'] . ' sec=' . $sid); g_fail(403, 'Ce secrétaire n\'est pas rattaché à votre direction.'); }
    if (!cr_is_sa($A) && !cr_can($A, $perm)) { g_fail(403, 'Vous ne pouvez pas déléguer un droit que vous ne détenez pas.'); }
    if (($sec['courrier_role'] ?: cr_function_role((string) $sec['fed_role'])) !== 'ASSISTANT') { g_fail(422, 'Le bénéficiaire n\'est pas un secrétaire de direction.'); }
    g_query($pdo, 'INSERT INTO courrier_delegations (director_id, secretary_id, permission, motif, starts_at, expires_at, granted_by) VALUES (?,?,?,?,?,?,?)',
        [$dirId, $sid, $perm, $motif, cr_now(), gmdate('Y-m-d H:i:s', time() + $days * 86400), (int) $A['id']]);
    g_security_log('courrier_deleg_grant', 'by=' . (int) $A['id'] . ' sec=' . $sid . ' perm=' . $perm . ' days=' . $days);
    g_json(200, ['ok' => true]);
}
case 'delegation_revoke': {
    $did = g_int($in['id'] ?? null, 'id');
    $d = g_query($pdo, 'SELECT id, director_id FROM courrier_delegations WHERE id = ? AND revoked_at IS NULL', [$did])->fetch();
    if (!$d) { g_fail(404, 'Délégation introuvable ou déjà révoquée.'); }
    if (!cr_is_sa($A) && (int) $d['director_id'] !== (int) $A['id']) { g_security_log('courrier_deleg_revoke_denied', 'acct=' . (int) $A['id']); g_fail(403, 'Révocation réservée au directeur concerné.'); }
    g_query($pdo, 'UPDATE courrier_delegations SET revoked_at = ?, revoked_by = ? WHERE id = ?', [cr_now(), (int) $A['id'], $did]);
    g_security_log('courrier_deleg_revoke', 'by=' . (int) $A['id'] . ' id=' . $did);
    g_json(200, ['ok' => true]);
}
case 'fonction_save': {          // création / modification d'une fonction (libellé uniquement : AUCUN droit implicite)
    cr_require($A, 'gerer_fonctions');
    $intitule = g_str($in['intitule'] ?? '', 'intitule', 2, 120);
    $desc = isset($in['description']) ? mb_substr(trim((string) $in['description']), 0, 1000) : null;
    $sc = cr_is_sa($A) && !empty($in['structure_code']) ? strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string) $in['structure_code'])) : $A['structure'];
    $code = strtoupper(preg_replace('/[^A-Za-z0-9]+/', '_', iconv('UTF-8', 'ASCII//TRANSLIT', $intitule) ?: $intitule)); $code = trim(mb_substr($code, 0, 40), '_');
    cr_tx($pdo, function () use ($pdo, $A, $in, $intitule, $desc, $sc, $code) {
        if (!empty($in['id'])) {
            $f = g_query($pdo, 'SELECT id, structure_code, intitule FROM courrier_fonctions WHERE id = ?', [g_int($in['id'], 'id')])->fetch();
            if (!$f || (!cr_is_sa($A) && strtoupper((string) $f['structure_code']) !== $A['structure'])) { g_fail(404, 'Fonction introuvable.'); }
            g_query($pdo, 'UPDATE courrier_fonctions SET intitule = ?, description = ?, updated_at = ? WHERE id = ?', [$intitule, $desc, cr_now(), (int) $f['id']]);
            cr_sup_log($pdo, $A, null, 'fonction_modifiee', 'fonction:' . $f['id'], (string) $f['intitule'], $intitule, null);
        } else {
            if (g_query($pdo, 'SELECT 1 FROM courrier_fonctions WHERE structure_code = ? AND code = ?', [$sc, $code])->fetchColumn()) { g_fail(409, 'Une fonction de ce nom existe déjà.'); }
            g_query($pdo, 'INSERT INTO courrier_fonctions (structure_code, code, intitule, description, actif, created_by) VALUES (?,?,?,?,?,?)', [$sc, $code, $intitule, $desc, true, (int) $A['id']]);
            cr_sup_log($pdo, $A, null, 'fonction_creee', null, null, $intitule, null);
        }
    });
    g_json(200, ['ok' => true]);
}
case 'fonction_toggle': {        // activer / désactiver sans jamais supprimer l'historique
    cr_require($A, 'gerer_fonctions');
    $f = g_query($pdo, 'SELECT id, structure_code, intitule, actif FROM courrier_fonctions WHERE id = ?', [g_int($in['id'] ?? null, 'id')])->fetch();
    if (!$f || (!cr_is_sa($A) && strtoupper((string) $f['structure_code']) !== $A['structure'])) { g_fail(404, 'Fonction introuvable.'); }
    $new = g_bool($in['actif'] ?? false);
    g_query($pdo, 'UPDATE courrier_fonctions SET actif = ?, updated_at = ? WHERE id = ?', [$new, cr_now(), (int) $f['id']]);
    cr_sup_log($pdo, $A, null, $new ? 'fonction_activee' : 'fonction_desactivee', 'fonction:' . $f['id'], (string) $f['intitule'], $new ? 'actif' : 'inactif', null);
    g_json(200, ['ok' => true]);
}
case 'fonction_assign': {        // rattacher / retirer une fonction à un compte GEGISS EXISTANT (jamais de doublon de compte)
    cr_require($A, 'gerer_fonctions');
    $f = g_query($pdo, 'SELECT id, structure_code, intitule, actif FROM courrier_fonctions WHERE id = ?', [g_int($in['fonction_id'] ?? null, 'fonction_id')])->fetch();
    if (!$f || (!cr_is_sa($A) && strtoupper((string) $f['structure_code']) !== $A['structure'])) { g_fail(404, 'Fonction introuvable.'); }
    $tid = g_int($in['account_id'] ?? null, 'account_id');
    $t = g_query($pdo, 'SELECT id, full_name, courrier_role, is_blocked, COALESCE(NULLIF(structure_code,\'\'), fed_code) AS structure FROM federation_accounts WHERE id = ?', [$tid])->fetch();
    if (!$t || filter_var($t['is_blocked'], FILTER_VALIDATE_BOOLEAN) || strtoupper((string) $t['structure']) !== strtoupper((string) $f['structure_code'])) { g_fail(422, 'Compte introuvable ou hors de la structure de la fonction.'); }
    if ($t['courrier_role'] === 'SUPERADMIN') { g_fail(403, 'Le Super Administrateur n\'est pas concerné.'); }
    if ($tid === (int) $A['id'] && !cr_is_sa($A)) { g_security_log('courrier_fonction_selfassign', 'acct=' . $tid); g_fail(403, 'Vous ne pouvez pas vous attribuer vous-même une fonction.'); }
    $retire = !empty($in['retirer']);
    $motif = isset($in['motif']) ? mb_substr(trim((string) $in['motif']), 0, 500) : null;
    cr_tx($pdo, function () use ($pdo, $A, $f, $t, $tid, $retire, $motif) {
        if ($retire) {
            g_query($pdo, 'UPDATE courrier_fonction_attributions SET actif = ?, jusqua = ? WHERE fonction_id = ? AND account_id = ? AND actif = ?', [false, cr_now(), (int) $f['id'], $tid, true]);
            cr_sup_log($pdo, $A, $tid, 'fonction_retiree', 'fonction:' . $f['id'], (string) $f['intitule'], null, $motif);
        } else {
            if (!filter_var($f['actif'], FILTER_VALIDATE_BOOLEAN)) { g_fail(409, 'Cette fonction est désactivée.'); }
            if (g_query($pdo, 'SELECT 1 FROM courrier_fonction_attributions WHERE fonction_id = ? AND account_id = ? AND actif = ?', [(int) $f['id'], $tid, true])->fetchColumn()) { g_fail(409, 'Fonction déjà attribuée à cet utilisateur.'); }
            g_query($pdo, 'INSERT INTO courrier_fonction_attributions (fonction_id, account_id, actif, depuis, attribue_par) VALUES (?,?,?,?,?)', [(int) $f['id'], $tid, true, cr_now(), (int) $A['id']]);
            if (!$t['courrier_role']) { g_query($pdo, 'UPDATE federation_accounts SET courrier_role = ? WHERE id = ?', ['ASSISTANT', $tid]); }   // libellé seulement : aucun droit n'est accordé
            cr_sup_log($pdo, $A, $tid, 'fonction_attribuee', 'fonction:' . $f['id'], null, (string) $f['intitule'], $motif);
        }
    });
    g_json(200, ['ok' => true]);
}
case 'sa_force_logout': {        // déconnexion forcée : toutes les sessions du compte sont invalidées côté serveur
    cr_require($A, 'sa_gerer_utilisateurs'); cr_sa_confirm($A);
    $tid = g_int($in['account_id'] ?? null, 'account_id'); $motif = g_str($in['motif'] ?? '', 'motif', 5, 500);
    if ($tid === (int) $A['id']) { g_fail(422, 'Vous ne pouvez pas vous déconnecter vous-même par cette action.'); }
    $n = cr_tx($pdo, function () use ($pdo, $A, $tid, $motif) {
        $st = g_query($pdo, 'UPDATE courrier_sessions SET revoked_at = ?, revoked_by = ?, revoke_reason = ? WHERE account_id = ? AND ended_at IS NULL AND revoked_at IS NULL', [cr_now(), (int) $A['id'], $motif, $tid]);
        cr_sup_log($pdo, $A, $tid, 'deconnexion_forcee', null, null, null, $motif);
        return $st->rowCount();
    });
    g_json(200, ['ok' => true, 'sessions_invalidees' => (int) $n]);
}
case 'sa_access_set': {          // actif | suspendu | desactive — effet immédiat sur les sessions en cours
    cr_require($A, 'sa_gerer_utilisateurs'); cr_sa_confirm($A);
    $tid = g_int($in['account_id'] ?? null, 'account_id'); $motif = g_str($in['motif'] ?? '', 'motif', 5, 500);
    $new = (string) ($in['acces'] ?? '');
    if (!in_array($new, ['actif', 'suspendu', 'desactive'], true)) { g_fail(422, 'acces : actif | suspendu | desactive.'); }
    if ($tid === (int) $A['id']) { g_fail(422, 'Vous ne pouvez pas modifier votre propre accès.'); }
    $t = g_query($pdo, 'SELECT id, courrier_access, courrier_role FROM federation_accounts WHERE id = ?', [$tid])->fetch();
    if (!$t) { g_fail(404, 'Compte introuvable.'); }
    if ($t['courrier_role'] === 'SUPERADMIN') { g_fail(403, 'Le compte Super Administrateur ne peut pas être suspendu ici.'); }
    cr_tx($pdo, function () use ($pdo, $A, $t, $tid, $new, $motif) {
        g_query($pdo, 'UPDATE federation_accounts SET courrier_access = ? WHERE id = ?', [$new, $tid]);
        if ($new !== 'actif') { g_query($pdo, 'UPDATE courrier_sessions SET revoked_at = ?, revoked_by = ?, revoke_reason = ? WHERE account_id = ? AND ended_at IS NULL AND revoked_at IS NULL', [cr_now(), (int) $A['id'], $motif, $tid]); }
        cr_sup_log($pdo, $A, $tid, 'acces_' . $new, 'acces', (string) $t['courrier_access'], $new, $motif);
    });
    g_json(200, ['ok' => true]);
}
case 'logout': {                 // fin de session volontaire (jamais d'effet sur les autres comptes)
    if (!empty($GLOBALS['FED_SID'])) { g_query($pdo, 'UPDATE courrier_sessions SET ended_at = ? WHERE sid = ? AND ended_at IS NULL', [cr_now(), $GLOBALS['FED_SID']]); }
    g_json(200, ['ok' => true]);
}
case 'perm_set': {
    cr_require($A, 'sa_gerer_permissions'); cr_sa_confirm($A);
    $id = g_int($in['account_id'] ?? null, 'account_id');
    $row = g_query($pdo, 'SELECT tasks, courrier_role, superior_id, department FROM federation_accounts WHERE id = ?', [$id])->fetch();
    if (!$row) { g_fail(404, 'Compte introuvable.'); }
    $motifP = g_str($in['motif'] ?? '', 'motif', 5, 500);   // motif obligatoire : toute intervention est journalisée
    $tasks = is_string($row['tasks']) ? (json_decode($row['tasks'], true) ?: []) : (array) $row['tasks'];
    $cat = cr_catalogue();
    $changes = [];
    foreach ((array) ($in['droits'] ?? []) as $code => $val) {
        if (!isset($cat[$code])) { g_fail(422, 'Permission inconnue : ' . preg_replace('/[^a-z_]/', '', (string) $code)); }
        $oldV = !empty($tasks['cr_' . $code]['view']); $newV = (bool) $val;
        if ($oldV !== $newV) { $changes[] = ['permission', $code, $oldV ? 'accordé' : 'retiré', $newV ? 'accordé' : 'retiré']; }
        $tasks['cr_' . $code] = ['view' => $newV];
    }
    $sets = []; $args = [json_encode($tasks, JSON_UNESCAPED_UNICODE)]; $sql = 'UPDATE federation_accounts SET tasks = ?';
    if (isset($in['courrier_role'])) { $r = strtoupper((string) $in['courrier_role']); if ($r !== '' && !in_array($r, CR_ROLES, true)) { g_fail(422, 'Rôle invalide.'); } $sql .= ', courrier_role = ?'; $args[] = $r !== '' ? $r : null; }
    if (array_key_exists('superior_id', $in)) { $sql .= ', superior_id = ?'; $args[] = $in['superior_id'] ? (int) $in['superior_id'] : null; }
    if (array_key_exists('department', $in)) { $sql .= ', department = ?'; $args[] = trim((string) $in['department']) !== '' ? mb_substr(trim((string) $in['department']), 0, 80) : null; }
    if (isset($in['structure_code'])) { $sql .= ', structure_code = ?'; $args[] = strtoupper(g_str($in['structure_code'], 'structure_code', 2, 20)); }
    $args[] = $id;
    if (isset($in['courrier_role']) && (string) ($row['courrier_role'] ?? '') !== strtoupper((string) $in['courrier_role'])) { $changes[] = ['role', 'courrier_role', (string) $row['courrier_role'], strtoupper((string) $in['courrier_role'])]; }
    if (array_key_exists('superior_id', $in) && (int) $row['superior_id'] !== (int) $in['superior_id']) { $changes[] = ['rattachement', 'superior_id', (string) $row['superior_id'], (string) (int) $in['superior_id']]; }
    if (array_key_exists('department', $in) && (string) $row['department'] !== trim((string) $in['department'])) { $changes[] = ['service', 'department', (string) $row['department'], trim((string) $in['department'])]; }
    cr_tx($pdo, function () use ($pdo, $A, $sql, $args, $id, $changes, $motifP) {
        g_query($pdo, $sql . ' WHERE id = ?', $args);
        foreach ($changes as $ch) { cr_sup_log($pdo, $A, $id, 'droit_' . $ch[0], $ch[1], $ch[2], $ch[3], $motifP); }
        if (!$changes) { cr_sup_log($pdo, $A, $id, 'droit_aucun_changement', null, null, null, $motifP); }
    });
    g_security_log('courrier_perm_set', 'by=' . (int) $A['id'] . ' target=' . $id);
    g_json(200, ['ok' => true]);
}
default:
    g_fail(422, 'Action inconnue.');
}
