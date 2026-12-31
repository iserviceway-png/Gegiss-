<?php
declare(strict_types=1);

/**
 * GEGISS — API Données (V1.91) : magasin de documents JSON par église et par collection (table `app_records`),
 * pour les modules sans table dédiée : biens, documents/correspondance du secrétariat, archives, ClerPay, budgets, rapports…
 * Authentification : Authorization: Bearer <API_TOKEN> + X-User-Token. Droits : module associé à la collection (voir DN_CONF).
 * Église : celle du compte ; un compte global indique church_id (jamais devinée). Seules les collections listées sont acceptées.
 *   GET  a=list&coll=X[&since=ISO] | a=list_all[&since=ISO] | a=count
 *   POST a=save {coll, record, church_id?} | a=import {coll, records} | a=delete {coll, id}
 * Suppression : copie en corbeille (data_trash) puis effacement. Aucune donnée n'est exécutée côté serveur.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';
require_once dirname(__DIR__, 2) . '/config/finlock.php';
require_once dirname(__DIR__, 2) . '/config/sanction.php';

$method = g_boot(['GET', 'POST']);
final class DnError extends RuntimeException {}
$dnPrev = set_exception_handler(static function (Throwable $e) use (&$dnPrev): void { if ($e instanceof DnError) { g_fail($e->getCode() ?: 422, $e->getMessage()); } if (is_callable($dnPrev)) { $dnPrev($e); } else { throw $e; } });
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
$act = (string) ($_GET['a'] ?? '');

/** Collections acceptées : module de droits, taille maximale d'un enregistrement (octets), objet unique (id « main »). */
const DN_CONF = [
    'biens'           => ['mod' => 'biens',      'max' => 300000],
    'plansFed'        => ['mod' => 'biens',      'max' => 300000],
    'archivesBiens'   => ['mod' => 'biens',      'max' => 300000],
    'besoins'         => ['mod' => 'besoins',    'max' => 200000],
    'docs'            => ['mod' => 'secretariat', 'max' => 6000000],
    'corr'            => ['mod' => 'secretariat', 'max' => 6000000],
    'archivesMembres' => ['mod' => 'archives',   'max' => 600000],
    'statutDemandes'  => ['mod' => 'membres',    'max' => 100000],
    'logArch'         => ['mod' => 'archives',   'max' => 600000],
    'transfertsMembres' => ['mod' => 'transferts', 'max' => 100000],
    'clerpay'         => ['mod' => 'clerpay',    'max' => 3000000, 'single' => true],
    'budget'          => ['mod' => 'budget',     'max' => 3000000, 'single' => true],
    'finlock'         => ['mod' => 'finlock',    'max' => 100000,  'single' => true],
    'rapHist'         => ['mod' => 'rapport',    'max' => 600000],
    'anciens'         => ['mod' => 'anciennat',  'max' => 100000],
    'ancMsgs'         => ['mod' => 'anciennat',  'max' => 100000],
    'comite'          => ['mod' => 'comite',     'max' => 100000],
    'comDiff'         => ['mod' => 'comite',     'max' => 300000],
    'numeros'         => ['mod' => 'numeros',    'max' => 100000],
    'cardPrints'      => ['mod' => 'membres',    'max' => 50000],
    'visitesPast'     => ['mod' => 'gcv',        'max' => 100000],
    'fdoFiches'       => ['mod' => 'finance',    'max' => 600000],
    'passations'      => ['mod' => 'passation',  'max' => 600000],
    'problemes'       => ['mod' => 'apropos',    'max' => 50000],
    'progSem'         => ['mod' => 'calendrier', 'max' => 100000],
    'progPas'         => ['mod' => 'calendrier', 'max' => 100000],
    'pasMsg'          => ['mod' => 'calendrier', 'max' => 50000],
    'pub'             => ['mod' => 'pubcontent', 'max' => 200000],
    'ev50'            => ['mod' => 'events',     'max' => 300000],
    'pastoral50'      => ['mod' => 'suivi',      'max' => 100000],
    'vis50'           => ['mod' => 'suivi',      'max' => 100000],
    'parc50'          => ['mod' => 'suivi',      'max' => 100000],
    'tal50'           => ['mod' => 'talents',    'max' => 100000],
    'contactsExt'     => ['mod' => 'secretariat', 'max' => 100000],
    'courrierExt'     => ['mod' => 'secretariat', 'max' => 3000000],
    'bordereaux'      => ['mod' => 'secretariat', 'max' => 600000],
    'rapportsFin'     => ['mod' => 'rapport',    'max' => 600000],
    'archTreso'       => ['mod' => 'archives',   'max' => 300000],
    'archMembres'     => ['mod' => 'archives',   'max' => 100000],
    'archUsers'       => ['mod' => 'archusers',  'max' => 100000],
    'secAlerts'       => ['mod' => 'secalerts',  'max' => 50000],
    'baptCand'        => ['mod' => 'bapteme',    'max' => 100000],
    'baptCer'         => ['mod' => 'bapteme',    'max' => 100000],
    'baptDroits'      => ['mod' => 'bapteme',    'max' => 100000],
    'affect'          => ['mod' => 'affectation', 'max' => 100000],
    'ecoClasses'      => ['mod' => 'ecole',      'max' => 200000],   // V1.95 — École du Sabbat : classes
    'ecoVisiteurs'    => ['mod' => 'ecole',      'max' => 200000],   // V1.95 — École du Sabbat : visiteurs
    'ecoRapports'     => ['mod' => 'ecole',      'max' => 300000],   // V1.95 — École du Sabbat : suivi quotidien des classes
    // V1.100 — Ministères & Départements (par église)
    'depts'           => ['mod' => 'depts',      'max' => 20000],
    'acts'            => ['mod' => 'acts',       'max' => 40000],
    'minperso'        => ['mod' => 'minperso',   'max' => 40000],
    'depEv'           => ['mod' => 'depts',      'max' => 40000],
    // V1.100 — listes du système (communes à toutes les églises ; table app_global_records) : lecture pour tout compte connecté ; écriture : SUPERADMIN seul (départements, fédérations, missions, associations, unions, divisions)
    'deptSup'         => ['mod' => 'params',     'max' => 2000,  'global' => 'super'],
    'deptCustom'      => ['mod' => 'params',     'max' => 4000,  'global' => 'super'],
    'entites'         => ['mod' => 'params',     'max' => 4000,  'global' => 'super'],
    'entSup'          => ['mod' => 'params',     'max' => 2000,  'global' => 'super'],
    'cultes'          => ['mod' => 'gcultes',    'max' => 600000],   // V1.95 — registre des cultes (Statistiques secrétariat, Analyse des cultes)
    'musChoeurs' => ['mod' => 'chorale',    'max' => 300000],   // V1.96 — Musique : chorales (département Musique)
    'choList' => ['mod' => 'chorale',    'max' => 200000],   // V1.96 — Musique : chorales (espaces de connexion)
    'choChoristes' => ['mod' => 'chorale',    'max' => 300000],   // V1.96 — Musique : choristes
    'choPresences' => ['mod' => 'chorale',    'max' => 600000],   // V1.96 — Musique : présences aux répétitions
    'choPatrimoine' => ['mod' => 'chorale',    'max' => 200000],   // V1.96 — Musique : patrimoine (instruments, tenues)
    'choPv' => ['mod' => 'chorale',    'max' => 400000],   // V1.96 — Musique : procès-verbaux
    'choCourrier' => ['mod' => 'chorale',    'max' => 400000],   // V1.96 — Musique : courrier
    'choDiscipline' => ['mod' => 'chorale',    'max' => 200000],   // V1.96 — Musique : discipline
    'gcv'             => ['mod' => 'gcv',        'max' => 300000],
    'apropos'         => ['mod' => 'apropos',    'max' => 50000,  'single' => true],
    /* V1.102 — Paramètres visibles de l'église (logo, message, thème, modèles de certificats…) : LUS par tous les comptes de l'église, MODIFIÉS seulement avec le droit « params ». */
    'setEglise'       => ['mod' => 'params',     'max' => 1500000, 'single' => true, 'readall' => true],
    /* V1.102 — Menu Développement (activités, archives, transferts) : suit le droit « developpement ». */
    'devAct'          => ['mod' => 'developpement', 'max' => 20000],
    'devArch'         => ['mod' => 'developpement', 'max' => 30000],
    'devTransf'       => ['mod' => 'developpement', 'max' => 20000],
    /* V1.102 — Appareils UCO enregistrés (registre central, visible et révocable par l'administration). */
    'ucoDevices'      => ['mod' => 'params',     'max' => 3000],
    /* V1.102 — Corbeille de l'Administration : suit le droit « Historique / Supprimés » (histo). */
    'trash'           => ['mod' => 'histo',      'max' => 400000],
    'numCfg'          => ['mod' => 'numeros',    'max' => 10000,  'single' => true],
    'cardAuth'        => ['mod' => 'membres',    'max' => 10000,  'single' => true],
    'qrKey'           => ['mod' => 'membres',    'max' => 10000,  'single' => true],
    'gcvRapports'     => ['mod' => 'rapport',    'max' => 600000],
    'gc_events' => ['mod' => 'gcultes', 'max' => 400000],   // V1.98 — Gestion des cultes (db.gcultes.events)
    'gc_prog' => ['mod' => 'gcultes', 'max' => 400000],   // V1.98 — Gestion des cultes (db.gcultes.prog)
    'gc_resp' => ['mod' => 'gcultes', 'max' => 400000],   // V1.98 — Gestion des cultes (db.gcultes.resp)
    'gc_lecons' => ['mod' => 'gcultes', 'max' => 400000],   // V1.98 — Gestion des cultes (db.gcultes.lecons)
    'gc_esMon' => ['mod' => 'gcultes', 'max' => 400000],   // V1.98 — Gestion des cultes (db.gcultes.esMon)
    'gc_pres' => ['mod' => 'gcultes', 'max' => 400000],   // V1.98 — Gestion des cultes (db.gcultes.pres)
    'gc_musique' => ['mod' => 'gcultes', 'max' => 400000],   // V1.98 — Gestion des cultes (db.gcultes.musique)
    'gc_groupes' => ['mod' => 'gcultes', 'max' => 400000],   // V1.98 — Gestion des cultes (db.gcultes.groupes)
    'gc_repet' => ['mod' => 'gcultes', 'max' => 400000],   // V1.98 — Gestion des cultes (db.gcultes.repet)
    'gc_annonces' => ['mod' => 'gcultes', 'max' => 400000],   // V1.98 — Gestion des cultes (db.gcultes.annonces)
    'gc_collectes' => ['mod' => 'gcultes', 'max' => 400000],   // V1.98 — Gestion des cultes (db.gcultes.collectes)
    'gc_suivi' => ['mod' => 'gcultes', 'max' => 400000],   // V1.98 — Gestion des cultes (db.gcultes.suivi)
    'gc_logist' => ['mod' => 'gcultes', 'max' => 400000],   // V1.98 — Gestion des cultes (db.gcultes.logist)
    'gc_params' => ['mod' => 'gcultes', 'max' => 400000],   // V1.98 — Gestion des cultes (db.gcultes.params)
    'gc_modeles' => ['mod' => 'gcultes', 'max' => 400000],   // V1.98 — Gestion des cultes (db.gcultes.modeles)
    'jaMembres'       => ['mod' => 'clubsja', 'max' => 50000],    // V1.98 — J.A. : fiches des membres des clubs (db.jaClubs)
    'jaClubDefs'      => ['mod' => 'clubsja', 'max' => 100000],   // V1.98 — J.A. : définitions des clubs (db.jaClubDefs)
    'jaTrash'         => ['mod' => 'clubsja', 'max' => 600000],   // V1.98 — J.A. : corbeille (fiches et clubs supprimés, restaurables)
    'jaLog'           => ['mod' => 'clubsja', 'max' => 20000],    // V1.98 — J.A. : journal des passages / progression (db.ja46.log)
    'jaPres'          => ['mod' => 'clubsja', 'max' => 20000],    // V1.98 — J.A. : présences aux réunions (db.ja46.pres)
    'jaCfg'           => ['mod' => 'clubsja', 'max' => 5000, 'single' => true],   // V1.98 — J.A. : mode de calcul de l'âge et date de passage
    'histo' => ['mod' => 'histo', 'max' => 6000, 'journal' => true],   // V1.98 — Historique des actions (journal : ajout seul, jamais modifié ni effacé ; chacun ne lit que le sien sans droit « histo »)
];
const DN_MAX_BATCH = 300;
const DN_MAX_BODY = 8000000;

function dn_fail(int $code, string $msg): never { throw new DnError($msg, $code); }
function dn_conf(string $coll): array { if (!isset(DN_CONF[$coll])) { dn_fail(422, 'Collection inconnue.'); } return DN_CONF[$coll]; }
function dn_need(array $U, string $coll, string $action): void
{
    $m = dn_conf($coll)['mod'];
    if (!empty(DN_CONF[$coll]['global'])) {
        if ($action === 'view') { return; }
        $lv = DN_CONF[$coll]['global'];
        if (empty($U['is_super']) && !($lv === 'admin' && ($U['role'] ?? '') === 'admin')) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' donnees.' . $coll . '.' . $action); dn_fail(403, $lv === 'super' ? 'Accès refusé : réservé au Superadmin.' : 'Accès refusé : réservé à l\'administrateur.'); }
        return;
    }
    if (!empty(DN_CONF[$coll]['readall']) && $action === 'view') { return; }
    if (!empty(DN_CONF[$coll]['journal'])) { if ($action === 'delete') { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' donnees.' . $coll . '.delete'); dn_fail(403, 'Le journal ne s\'efface pas.'); } return; }
    if ($coll === 'budget') { fl_guard(g_db(), $U, 'budget', $action); }
    if (!dn_peut($U, $coll, $action)) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' donnees.' . $coll . '.' . $action); dn_fail(403, 'Accès refusé : droit « ' . $m . ' / ' . $action . ' » non accordé.'); }
}
/* V1.99 — J.A. : un directeur / secrétaire de club ne voit et ne modifie que les fiches de SON club (celui dont le nom = son service), comme à l'écran. */
const DN_CLUBROLES = ['directeur_club', 'secretaire_club'];
const DN_CLUBCOLL = ['jaMembres', 'jaLog', 'jaPres', 'jaClubDefs', 'jaTrash'];
function dn_nz($s): string { $s = mb_strtolower((string) $s, 'UTF-8'); if (class_exists('Transliterator')) { $s = Transliterator::create('NFD; [:Nonspacing Mark:] Remove; NFC')->transliterate($s); } else { $s = strtr($s, ['é'=>'e','è'=>'e','ê'=>'e','ë'=>'e','à'=>'a','â'=>'a','î'=>'i','ï'=>'i','ô'=>'o','ù'=>'u','û'=>'u','ç'=>'c']); } return preg_replace('/[^a-z0-9]/', '', $s); }
function dn_club_ids(PDO $pdo, array $U, int $church): ?array
{
    if (!empty($U['is_super']) || !in_array((string) ($U['role'] ?? ''), DN_CLUBROLES, true)) { return null; }
    $dn = dn_nz($U['department'] ?? ''); $ids = [];
    foreach (g_query($pdo, 'SELECT rid, data FROM app_records WHERE church_id = ? AND coll = ?', [$church, 'jaClubDefs'])->fetchAll() as $r) {
        $d = is_array($r['data']) ? $r['data'] : (json_decode((string) $r['data'], true) ?: []);
        if ($dn !== '' && dn_nz($d['nom'] ?? '') === $dn) { $ids[(string) $r['rid']] = true; }
    }
    return array_keys($ids);
}
function dn_club_of(string $coll, array $d): string
{
    if ($coll === 'jaClubDefs') { return (string) ($d['id'] ?? ''); }
    if ($coll === 'jaTrash' && ($d['t'] ?? '') === 'club') { return (string) (($d['club']['id'] ?? $d['id'] ?? '')); }
    return (string) ($d['clubId'] ?? '');
}
/* MAJ 01/12-C : activités des départements (droit du département concerné) ; rapports G.C.V (droit G.C.V ou Rapport). */
function dn_row_data($v): array { return is_array($v) ? $v : (json_decode((string) $v, true) ?: []); }
function dn_peut(array $U, string $coll, string $action, ?array $d = null): bool
{
    $m = DN_CONF[$coll]['mod'];
    if (ua_can($U, $m, $action)) { return true; }
    if ($coll === 'gcvRapports') { return ua_can($U, 'gcv', $action); }
    if ($coll === 'depEv') { return $d === null ? ua_any_dep($U, $action) : ua_can_dep($U, $m, $action, (string) ($d['dep'] ?? '')); }
    return false;
}
function dn_since($v): ?string
{
    $v = is_string($v) ? trim($v) : '';
    if ($v === '') { return null; }
    if (!preg_match('/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d+)?([+-]\d{2}(:?\d{2})?|Z)?$/', $v)) { dn_fail(422, 'Date « since » invalide.'); }
    return $v;
}
function dn_rows(PDO $pdo, array $U, ?int $church, array $colls, ?string $since): array
{
    $out = [];
    foreach ($colls as $coll) {
        $jr = !empty(DN_CONF[$coll]['journal']);
        if (!empty(DN_CONF[$coll]['global'])) {
            $w = ' WHERE coll = ? AND deleted_at IS NULL'; $a = [$coll];
            if ($since !== null) { $w .= ' AND updated_at > ?'; $a[] = $since; }
            foreach (g_query($pdo, 'SELECT rid, data, updated_at FROM app_global_records' . $w . ' ORDER BY id', $a)->fetchAll() as $r) {
                $d = is_array($r['data']) ? $r['data'] : (json_decode((string) $r['data'], true) ?: []);
                $out[] = ['coll' => $coll, 'church_id' => 0, 'id' => (string) $r['rid'], 'v' => (string) $r['updated_at'], 'data' => $d];
            }
            continue;
        }
        if (!$jr && empty(DN_CONF[$coll]['readall']) && (!dn_peut($U, $coll, 'view') || ($coll === 'budget' && fl_check($pdo, $U, 'budget', 'view')))) { continue; }
        $clubs = $church !== null ? dn_club_ids($pdo, $U, $church) : null;
        $w = ' WHERE coll = ?'; $a = [$coll];
        if ($jr && !$U['is_super'] && $U['role'] !== 'admin' && !ua_can($U, DN_CONF[$coll]['mod'], 'view')) { $w .= ' AND created_by = ?'; $a[] = (int) $U['id']; }
        if ($church !== null) { $w .= ' AND church_id = ?'; $a[] = $church; }
        if ($since !== null) { $w .= ' AND updated_at > ?'; $a[] = $since; }
        foreach (g_query($pdo, 'SELECT church_id, rid, data, updated_at FROM app_records' . $w . ' ORDER BY id', $a)->fetchAll() as $r) {
            $d = is_array($r['data']) ? $r['data'] : (json_decode((string) $r['data'], true) ?: []);
            if ($clubs !== null && in_array($coll, DN_CLUBCOLL, true) && !in_array(dn_club_of($coll, $d), $clubs, true)) { continue; }
            if ($coll === 'depEv' && !dn_peut($U, $coll, 'view', $d)) { continue; }
            $out[] = ['coll' => $coll, 'church_id' => (int) $r['church_id'], 'id' => (string) $r['rid'], 'v' => (string) $r['updated_at'], 'data' => $d];
        }
    }
    return $out;
}
function dn_canon($v) { if (is_array($v)) { if (!array_is_list($v)) { ksort($v); } return array_map('dn_canon', $v); } return $v; }
function dn_save(PDO $pdo, array $U, int $church, string $coll, array $rec, bool $dry = false): array
{
    $cf = dn_conf($coll);
    $id = !empty($cf['single']) ? 'main' : (isset($rec['id']) && (is_string($rec['id']) || is_int($rec['id'])) ? (string) $rec['id'] : '');
    if (!preg_match('/^[A-Za-z0-9_.:@-]{1,80}$/', $id)) { dn_fail(422, 'Identifiant invalide.'); }
    $data = $rec;
    if (!empty($cf['single'])) { $data = is_array($rec['data'] ?? null) ? $rec['data'] : []; }
    if (!empty($cf['single']) && !$data) { dn_fail(422, 'Objet vide refusé (jamais écrasé par du vide).'); }
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PARTIAL_OUTPUT_ON_ERROR);
    if ($json === false || strlen($json) > $cf['max']) { dn_fail(413, 'Enregistrement trop volumineux (maximum ' . (int) ($cf['max'] / 1000) . ' Ko).'); }
    if (isset(SX_COLL[$coll]) && empty($cf['single'])) {   // mesure disciplinaire : aucune charge pour un membre censuré / radié (nouvelles attributions)
        $sxo = g_query($pdo, 'SELECT data FROM app_records WHERE church_id = ? AND coll = ? AND rid = ?', [$church, $coll, $id])->fetchColumn();
        sx_guard($pdo, $church, $coll, $data, is_string($sxo) ? (json_decode($sxo, true) ?: []) : null);
    }
    if ($coll === 'numCfg' && !$U['is_super']) {   // code du numéro GEGISS : super administrateur seulement
        $old = g_query($pdo, 'SELECT data FROM app_records WHERE church_id = ? AND coll = ? AND rid = ?', [$church, $coll, $id])->fetchColumn();
        $od = is_string($old) ? (json_decode($old, true) ?: []) : [];
        if (($od['prefix'] ?? null) !== ($data['prefix'] ?? null)) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' donnees.numCfg'); dn_fail(403, 'Accès refusé : réservé au Superadmin.'); }
    }
    if (!empty($cf['global'])) {   // V1.100 — liste du système : commune à toutes les églises
        dn_need($U, $coll, 'edit');
        $gc = g_query($pdo, 'SELECT id FROM app_global_records WHERE coll = ? AND rid = ?', [$coll, $id])->fetchColumn();
        if ($dry) { return ['status' => $gc ? 200 : 201, 'created' => !$gc]; }
        g_tx($pdo, function () use ($pdo, $U, $coll, $id, $json, $gc) {
            if ($gc) { g_query($pdo, 'UPDATE app_global_records SET data = ?, deleted_at = NULL, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [$json, (int) $U['id'], (int) $gc]); }
            else { g_query($pdo, 'INSERT INTO app_global_records (coll, rid, data, created_by, updated_by) VALUES (?,?,?,?,?)', [$coll, $id, $json, (int) $U['id'], (int) $U['id']]); }
            ua_audit($pdo, $U, 'liste_systeme_' . ($gc ? 'modifiee' : 'ajoutee'), 'app_global_records', $coll . ':' . $id, []);
        });
        return ['status' => $gc ? 200 : 201, 'created' => !$gc, 'id' => $id];
    }
    $cur = g_query($pdo, 'SELECT id FROM app_records WHERE church_id = ? AND coll = ? AND rid = ?', [$church, $coll, $id])->fetchColumn();
    if (!empty($cf['journal'])) {
        if ($cur) { return ['status' => 200, 'created' => false, 'id' => $id, 'inchange' => true]; }   // ajout seul : jamais réécrit
        $rec['_uid'] = (int) $U['id']; $rec['_by'] = (string) ($U['full_name'] ?? ''); $data = $rec;
        $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PARTIAL_OUTPUT_ON_ERROR);
    }
    if (in_array($coll, DN_CLUBCOLL, true) && ($ck = dn_club_ids($pdo, $U, $church)) !== null) {
        $own = dn_club_of($coll, $data);
        if ($cur && $coll !== 'jaTrash') { $old = g_query($pdo, 'SELECT data FROM app_records WHERE id = ?', [(int) $cur])->fetchColumn(); $od = is_array($old) ? $old : (json_decode((string) $old, true) ?: []); if (!in_array(dn_club_of($coll, $od), $ck, true)) { $own = ''; } }
        if ($coll === 'jaClubDefs' && !$cur) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' donnees.jaClubDefs.creation_club'); dn_fail(403, 'Accès refusé : seuls l\'administrateur et le superadmin créent un club.'); }
        if (!in_array($own, $ck, true)) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' donnees.' . $coll . '.autre_club'); dn_fail(403, 'Accès refusé : cette fiche n\'appartient pas à votre club.'); }
    }
    if ($coll === 'depEv') {   // droit exigé sur le département de la fiche, avant ET après modification
        $nouv = $cur ? dn_row_data(g_query($pdo, 'SELECT data FROM app_records WHERE id = ?', [(int) $cur])->fetchColumn()) : null;
        $act2 = $cur && dn_canon($nouv) === dn_canon(json_decode($json, true)) ? 'view' : ($cur ? 'edit' : 'add');
        if (!dn_peut($U, $coll, $act2, $data) || ($nouv !== null && !dn_peut($U, $coll, $act2, $nouv))) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' donnees.depEv.' . $act2); dn_fail(403, 'Accès refusé : droit « depts / ' . $act2 . ' » non accordé pour ce département.'); }
    }
    if ($cur && (dn_peut($U, $coll, 'view') || dn_peut($U, $coll, 'add'))) {   // fiche renvoyée sans aucun changement : rien à écrire, aucun droit de modification requis
        $old = g_query($pdo, 'SELECT data FROM app_records WHERE id = ?', [(int) $cur])->fetchColumn();
        if (dn_canon(json_decode((string) $old, true)) === dn_canon(json_decode($json, true))) { return ['status' => 200, 'created' => false, 'id' => $id, 'inchange' => true]; }
    }
    $mienne = $cur && in_array($coll, ['musChoeurs', 'choList'], true) && !ua_can($U, $cf['mod'], 'edit') && ua_can($U, $cf['mod'], 'add')
        && (int) g_query($pdo, 'SELECT created_by FROM app_records WHERE id = ?', [(int) $cur])->fetchColumn() === (int) $U['id'];
    dn_need($U, $coll, $cur && !$mienne ? 'edit' : 'add');
    if ($dry) { return ['status' => $cur ? 200 : 201, 'created' => !$cur]; }
    g_tx($pdo, function () use ($pdo, $U, $church, $coll, $id, $json, $cur) {
        if ($cur) { g_query($pdo, 'UPDATE app_records SET data = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [$json, (int) $U['id'], (int) $cur]); }
        else { g_query($pdo, 'INSERT INTO app_records (church_id, coll, rid, data, created_by, updated_by) VALUES (?,?,?,?,?,?)', [$church, $coll, $id, $json, (int) $U['id'], (int) $U['id']]); }
    });
    return ['status' => $cur ? 200 : 201, 'created' => !$cur, 'id' => $id];
}

if ($method === 'GET') {
    $church = ua_church_scope($U, $_GET['church_id'] ?? null);
    $since = dn_since($_GET['since'] ?? '');
    if ($act === 'list' || $act === 'list_all') {
        if ($church === null) { g_fail(422, 'Indiquez l\'église (church_id).'); }
        $colls = $act === 'list' ? [(string) ($_GET['coll'] ?? '')] : array_keys(DN_CONF);
        if ($act === 'list') { dn_conf($colls[0]); dn_need($U, $colls[0], 'view'); }
        $now = (string) g_query($pdo, 'SELECT CURRENT_TIMESTAMP')->fetchColumn();
        $rows = dn_rows($pdo, $U, $church, $colls, $since);
        // V1.98 : suppressions survenues depuis « since » (sur un autre appareil) — pour que chaque appareil les applique aussi
        $gone = [];
        if ($since !== null) {
            foreach (g_query($pdo, "SELECT entity, entity_id FROM data_trash WHERE church_id = ? AND entity LIKE 'donnees:%' AND created_at > ? ORDER BY id LIMIT 3000", [$church, $since])->fetchAll() as $t) {
                $cl = substr((string) $t['entity'], 8);
                if (in_array($cl, $colls, true) && isset(DN_CONF[$cl]) && empty(DN_CONF[$cl]['journal']) && (!empty(DN_CONF[$cl]['readall']) || dn_peut($U, $cl, 'view'))) { $gone[] = ['coll' => $cl, 'id' => (string) $t['entity_id']]; }
            }
        }
        if ($since !== null) {
            foreach (g_query($pdo, 'SELECT coll, rid FROM app_global_records WHERE deleted_at IS NOT NULL AND updated_at > ? ORDER BY id LIMIT 3000', [$since])->fetchAll() as $t) {
                if (in_array((string) $t['coll'], $colls, true) && !empty(DN_CONF[$t['coll']]['global'] ?? null)) { $gone[] = ['coll' => (string) $t['coll'], 'id' => (string) $t['rid']]; }
            }
        }
        g_json(200, ['ok' => true, 'church_id' => $church, 'now' => $now, 'count' => count($rows), 'enregistrements' => $rows, 'supprimes' => $gone]);
    }
    if ($act === 'count') {
        if ($church === null) { g_fail(422, 'Indiquez l\'église (church_id).'); }
        $n = [];
        foreach (DN_CONF as $coll => $cf) { if (!empty($cf['global'])) { $n[$coll] = (int) g_query($pdo, 'SELECT COUNT(*) FROM app_global_records WHERE coll = ? AND deleted_at IS NULL', [$coll])->fetchColumn(); continue; } if (!empty($cf['journal']) || ($coll !== 'depEv' && dn_peut($U, $coll, 'view')) || ($coll === 'depEv' && ua_can($U, 'depts', 'view'))) { $n[$coll] = (int) g_query($pdo, 'SELECT COUNT(*) FROM app_records WHERE church_id = ? AND coll = ?', [$church, $coll])->fetchColumn(); } }
        g_json(200, ['ok' => true, 'count' => $n]);
    }
    g_fail(404, 'Action inconnue.');
}

$in = g_input(DN_MAX_BODY);
$coll = (string) ($in['coll'] ?? '');
dn_conf($coll);
if (!empty(DN_CONF[$coll]['global'])) { $church = 0; }   // V1.100 — liste du système : pas d'église
else {
    $church = ua_church_write($pdo, $U, $in['church_id'] ?? null);
    if ($church === null) { g_fail(422, 'Choisissez d\'abord l\'église concernée : un compte global doit indiquer l\'église de l\'enregistrement (church_id).'); }
}
if ($act === 'save') {
    $rec = $in['record'] ?? null;
    if (!is_array($rec)) { g_fail(422, 'record requis.'); }
    $r = dn_save($pdo, $U, $church, $coll, $rec);
    $st = (int) $r['status']; unset($r['status']);
    if ($st < 300) { ua_audit($pdo, $U, !empty($r['created']) ? 'donnees_created' : 'donnees_save', 'app_records', $coll, ['cree' => !empty($r['created'])]); }   // V1.105 : alimente le tableau de bord en direct
    g_json($st, ['ok' => true] + $r);
}
if ($act === 'import') {
    $recs = $in['records'] ?? null;
    if (!is_array($recs) || !array_is_list($recs)) { g_fail(422, 'records requis (liste).'); }
    if (count($recs) > DN_MAX_BATCH) { g_fail(413, 'Trop d\'enregistrements (maximum ' . DN_MAX_BATCH . ' par envoi).'); }
    $dry = !empty($in['dry_run']);
    $res = []; $c = 0; $u = 0; $x = 0;
    foreach ($recs as $i => $rec) {
        $id = is_array($rec) ? (string) ($rec['id'] ?? '') : '';
        try {
            if (!is_array($rec)) { dn_fail(422, 'Ligne invalide.'); }
            $r = dn_save($pdo, $U, $church, $coll, $rec, $dry);
            if (!empty($r['created'])) { $c++; } else { $u++; }
            $res[] = ['i' => $i, 'id' => $id, 'status' => (int) $r['status']];
        } catch (DnError $e) { $x++; $res[] = ['i' => $i, 'id' => $id, 'status' => $e->getCode() ?: 422, 'error' => $e->getMessage()]; }
    }
    if (!$dry && ($c || $u)) { ua_audit($pdo, $U, 'donnees_import', 'app_records', $coll, ['crees' => $c, 'mis_a_jour' => $u, 'refuses' => $x]); }
    g_json(200, ['ok' => true, 'dry_run' => $dry, 'crees' => $c, 'mis_a_jour' => $u, 'refuses' => $x, 'resultats' => $res]);
}
if ($act === 'delete') {
    $id = (string) ($in['id'] ?? '');
    if (!empty(DN_CONF[$coll]['single'])) { g_fail(422, 'Cet objet unique ne peut pas être supprimé.'); }
    if (!empty(DN_CONF[$coll]['global'])) {   // V1.100 — retrait « doux » : la ligne reste, marquée retirée (les autres appareils l'appliquent)
        if (!empty($U['is_super'])) { dn_need($U, $coll, 'delete'); }
    ua_delete_gate($pdo, $U, 'donnees', $coll . ':' . $id);   // MAJ 08/12-SEC : suppression = superadmin, ou admin sur ORDRE du superadmin
        $gc = g_query($pdo, 'SELECT id FROM app_global_records WHERE coll = ? AND rid = ? AND deleted_at IS NULL', [$coll, $id])->fetchColumn();
        if (!$gc) { g_fail(404, 'Enregistrement introuvable.'); }
        g_query($pdo, 'UPDATE app_global_records SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP, updated_by = ? WHERE id = ?', [(int) $U['id'], (int) $gc]);
        ua_audit($pdo, $U, 'liste_systeme_retiree', 'app_global_records', $coll . ':' . $id, []);
        g_json(200, ['ok' => true]);
    }
    $cur = g_query($pdo, 'SELECT * FROM app_records WHERE church_id = ? AND coll = ? AND rid = ?', [$church, $coll, $id])->fetch();
    if (!$cur) { g_fail(404, 'Enregistrement introuvable.'); }
    if (!empty($U['is_super'])) { dn_need($U, $coll, 'delete'); }
    ua_delete_gate($pdo, $U, 'donnees', $coll . ':' . $id);   // MAJ 08/12-SEC : suppression = superadmin, ou admin sur ORDRE du superadmin
    if ($coll === 'depEv' && !dn_peut($U, $coll, 'delete', dn_row_data($cur['data']))) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' donnees.depEv.delete'); g_fail(403, 'Accès refusé : droit « depts / delete » non accordé pour ce département.'); }
    if (in_array($coll, DN_CLUBCOLL, true) && ($ck = dn_club_ids($pdo, $U, $church)) !== null) {
        $od = is_array($cur['data']) ? $cur['data'] : (json_decode((string) $cur['data'], true) ?: []);
        if (!in_array(dn_club_of($coll, $od), $ck, true)) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' donnees.' . $coll . '.autre_club'); g_fail(403, 'Accès refusé : cette fiche n\'appartient pas à votre club.'); }
    }
    g_tx($pdo, function () use ($pdo, $U, $church, $cur, $coll, $id) {
        g_query($pdo, 'INSERT INTO data_trash (entity, entity_id, church_id, payload, deleted_by) VALUES (?,?,?,?,?)', ['donnees:' . $coll, $id, $church, is_string($cur['data']) ? $cur['data'] : json_encode($cur['data'], JSON_UNESCAPED_UNICODE), (int) $U['id']]);
        g_query($pdo, 'DELETE FROM app_records WHERE id = ?', [(int) $cur['id']]);
        ua_audit($pdo, $U, 'donnees_deleted', 'app_records', $coll . ':' . $id, []);
    });
    g_json(200, ['ok' => true]);
}
g_fail(404, 'Action inconnue.');
