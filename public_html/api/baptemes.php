<?php
declare(strict_types=1);

/**
 * GEGISS — API Baptêmes (V1.69) : dossiers baptismaux enregistrés côté serveur (table `baptisms`, déjà liée à `members`).
 * Authentification : Authorization: Bearer <API_TOKEN> + X-User-Token (session utilisateur).
 * Droits : module « bapteme » (view / add / edit / delete) ; lier un dossier à un membre exige en plus un droit « membres » (add ou edit).
 * Cloisonnement strict par église de l'utilisateur ; l'église n'est JAMAIS lue dans la requête.
 *   GET  a=list                  dossiers de l'église
 *   GET  a=count                 nombre de dossiers
 *   POST a=save   {record}       création / modification d'un dossier (clé : identifiant d'origine `id`, unique par église)
 *   POST a=import {records, dry_run?}   reprise des dossiers déjà saisis dans le navigateur : sans doublon, sans suppression, résultat par ligne
 *   POST a=delete {id}           suppression (copie conservée en corbeille) — le membre lié n'est JAMAIS touché
 * Ce fichier n'écrit jamais dans `members` : le module Baptême ne modifie pas les informations administratives du membre.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
final class BpError extends RuntimeException {}
$bpPrev = set_exception_handler(static function (Throwable $e) use (&$bpPrev): void { if ($e instanceof BpError) { g_fail($e->getCode() ?: 422, $e->getMessage()); } if (is_callable($bpPrev)) { $bpPrev($e); } else { throw $e; } });
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
$act = (string) ($_GET['a'] ?? '');

const BP_MAX_RECORD = 60000;
const BP_MAX_BATCH = 500;

function bp_fail(int $code, string $msg): never { throw new BpError($msg, $code); }
function bp_need(array $U, string $module, string $action): void
{
    if (!ua_can($U, $module, $action)) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' ' . $module . '.' . $action); bp_fail(403, 'Accès refusé : droit « ' . $module . ' / ' . $action . ' » non accordé.'); }
}
function bp_date($v, string $label, bool $required = false): ?string
{
    $v = is_string($v) ? trim($v) : '';
    if ($v === '') { if ($required) { bp_fail(422, $label . ' requise.'); } return null; }
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})/', $v, $m) || !checkdate((int) $m[2], (int) $m[3], (int) $m[1])) { bp_fail(422, $label . ' invalide.'); }
    $d = substr($v, 0, 10);
    if ($d > gmdate('Y-m-d', time() + 86400)) { bp_fail(422, $label . ' ne peut pas être dans le futur.'); }
    if ($d < '1900-01-01') { bp_fail(422, $label . ' invalide.'); }
    return $d;
}
function bp_txt($v, int $max): ?string { $s = trim((string) ($v ?? '')); return $s === '' ? null : mb_substr($s, 0, $max); }

/** Valide un dossier venant du navigateur : jamais de confiance dans l'église, l'identité ni les droits. */
function bp_prepare(array $rec): array
{
    unset($rec['certDoc'], $rec['doc']);   // les pièces jointes ne sont pas stockées côté serveur dans cette version
    $id = isset($rec['id']) ? (string) $rec['id'] : '';
    if (!preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $id)) { bp_fail(422, 'Identifiant de dossier invalide.'); }
    $nom = trim((string) ($rec['nom'] ?? ''));
    if (mb_strlen($nom) < 2 || mb_strlen($nom) > 150) { bp_fail(422, 'Nom invalide (2 à 150 caractères).'); }
    $sexe = strtoupper(trim((string) ($rec['sexe'] ?? '')));
    if ($sexe !== '' && !in_array($sexe, ['M', 'F'], true)) { bp_fail(422, 'Sexe invalide (M ou F).'); }
    $ref = trim((string) ($rec['ref'] ?? ''));
    if ($ref !== '' && !preg_match('/^[A-Za-z0-9._\/-]{3,40}$/', $ref)) { bp_fail(422, 'Référence de dossier invalide.'); }
    $mid = isset($rec['membreId']) && $rec['membreId'] !== '' && $rec['membreId'] !== null ? (string) $rec['membreId'] : null;
    if ($mid !== null && !preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $mid)) { bp_fail(422, 'Identifiant de membre invalide.'); }
    $age = isset($rec['age']) && is_numeric($rec['age']) && (int) $rec['age'] >= 0 && (int) $rec['age'] < 150 ? (int) $rec['age'] : null;
    $json = json_encode($rec, JSON_UNESCAPED_UNICODE);
    if ($json === false || strlen($json) > BP_MAX_RECORD) { bp_fail(413, 'Dossier trop volumineux.'); }
    return ['legacy' => $id, 'nom' => $nom, 'sexe' => $sexe !== '' ? $sexe : null, 'age' => $age, 'date' => bp_date($rec['date'] ?? '', 'Date du baptême'),
        'pasteur' => bp_txt($rec['pasteur'] ?? '', 150), 'lieu' => bp_txt($rec['lieu'] ?? '', 150), 'cert' => bp_txt($rec['certNo'] ?? '', 60), 'note' => bp_txt($rec['observation'] ?? '', 4000),
        'ref' => $ref !== '' ? $ref : null, 'type' => bp_txt($rec['type'] ?? '', 40), 'statut' => bp_txt($rec['statutDossier'] ?? '', 30), 'membre' => $mid, 'json' => $json,
        'integrated' => $mid !== null ? bp_date($rec['integreLe'] ?? '', 'Date d\'intégration') : null];
}

function bp_json($v): array { if (is_array($v)) { return $v; } $d = is_string($v) ? json_decode($v, true) : null; return is_array($d) ? $d : []; }

function bp_member_id(PDO $pdo, array $U, int $church, ?string $legacy, ?int $current): ?int
{
    if ($legacy === null) { return null; }
    $m = g_query($pdo, 'SELECT id FROM members WHERE church_id = ? AND legacy_id = ?', [$church, $legacy])->fetch();
    if (!$m) { bp_fail(422, 'Le membre lié n\'existe pas dans cette église : intégrez-le d\'abord dans le module Membres.'); }
    $mid = (int) $m['id'];
    if ($current !== $mid && !ua_can($U, 'membres', 'add') && !ua_can($U, 'membres', 'edit')) { bp_fail(403, 'Lier un dossier à un membre exige un droit « membres » (ajout ou modification).'); }
    return $mid;
}

function bp_out(array $r): array
{
    $d = bp_json($r['extra']);
    $d['id'] = (string) $r['legacy_id'];
    $d['nom'] = (string) $r['full_name'];
    $d['date'] = $r['baptism_date'] !== null ? substr((string) $r['baptism_date'], 0, 10) : '';
    if (!empty($r['reference'])) { $d['ref'] = (string) $r['reference']; }
    if (!empty($r['member_legacy'])) { $d['membreId'] = (string) $r['member_legacy']; }
    return ['id' => (string) $r['legacy_id'], 'sid' => (int) $r['id'], 'v' => (string) $r['updated_at'], 'data' => $d];
}

const BP_SEL = 'SELECT b.id, b.legacy_id, b.full_name, b.baptism_date, b.reference, b.extra, b.updated_at, m.legacy_id AS member_legacy FROM baptisms b LEFT JOIN members m ON m.id = b.member_id';

function bp_find(PDO $pdo, int $church, string $legacy): ?array
{
    $r = g_query($pdo, BP_SEL . ' WHERE b.church_id = ? AND b.legacy_id = ?', [$church, $legacy])->fetch();
    return $r ?: null;
}

function bp_save(PDO $pdo, array $U, int $church, array $rec, bool $dry = false): array
{
    $p = bp_prepare($rec);
    $cur = bp_find($pdo, $church, $p['legacy']);
    $curMember = null;
    if ($cur) { $cm = g_query($pdo, 'SELECT member_id FROM baptisms WHERE id = ?', [(int) $cur['id']])->fetch(); $curMember = $cm && $cm['member_id'] !== null ? (int) $cm['member_id'] : null; }
    bp_need($U, 'bapteme', $cur ? 'edit' : 'add');
    $mid = bp_member_id($pdo, $U, $church, $p['membre'], $curMember);
    // Un dossier déjà lié à un membre ne peut pas être re-lié à un AUTRE membre par ce canal (protège « une seule identité »).
    if ($cur && $curMember !== null && $mid !== null && $mid !== $curMember) { return ['status' => 409, 'error' => 'Ce dossier est déjà lié à un autre membre.']; }
    if ($cur && $curMember !== null && $mid === null) { $mid = $curMember; }   // jamais de déliaison silencieuse
    if ($mid !== null) {
        $other = g_query($pdo, 'SELECT legacy_id FROM baptisms WHERE member_id = ? AND church_id = ?' . ($cur ? ' AND id <> ?' : ''), $cur ? [$mid, $church, (int) $cur['id']] : [$mid, $church])->fetch();
        if ($other) { return ['status' => 409, 'error' => 'Ce membre possède déjà un dossier baptismal : ' . $other['legacy_id']]; }
    }
    // La référence d'un dossier est définitive : une mise à jour sans référence ne l'efface pas, une référence différente est refusée.
    if ($cur && !empty($cur['reference'])) {
        if ($p['ref'] !== null && $p['ref'] !== $cur['reference']) { return ['status' => 409, 'error' => 'La référence d\'un dossier ne peut pas être modifiée.']; }
        if ($p['ref'] === null) { $p['ref'] = (string) $cur['reference']; $d = json_decode($p['json'], true); $d['ref'] = $p['ref']; $p['json'] = json_encode($d, JSON_UNESCAPED_UNICODE); }
    }
    if ($dry) { return ['status' => $cur ? 200 : 201, 'dry_run' => true, 'created' => !$cur]; }
    $integrated = $mid !== null ? ($p['integrated'] ?? gmdate('Y-m-d H:i:s')) : null;
    try {
        if ($cur) {
            g_tx($pdo, function () use ($pdo, $p, $cur, $mid, $integrated) {
                g_query($pdo, 'UPDATE baptisms SET full_name=?, sex=?, age=?, baptism_date=?, officiant=?, place=?, certificate_no=?, note=?, reference=?, baptism_type=?, dossier_status=?, member_id=?, integrated_at=COALESCE(integrated_at, ?), extra=? WHERE id=?',
                    [$p['nom'], $p['sexe'], $p['age'], $p['date'], $p['pasteur'], $p['lieu'], $p['cert'], $p['note'], $p['ref'], $p['type'], $p['statut'], $mid, $integrated, $p['json'], (int) $cur['id']]);
            });
            ua_audit($pdo, $U, 'bapteme_updated', 'baptisms', $p['legacy'], ['member_linked' => $mid !== null]);
            return ['status' => 200, 'created' => false] + bp_out(bp_find($pdo, $church, $p['legacy']));
        }
        g_tx($pdo, function () use ($pdo, $p, $church, $mid, $integrated) {
            g_query($pdo, 'INSERT INTO baptisms (church_id, member_id, full_name, sex, age, baptism_date, officiant, place, certificate_no, note, reference, baptism_type, dossier_status, integrated_at, extra, legacy_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                [$church, $mid, $p['nom'], $p['sexe'], $p['age'], $p['date'], $p['pasteur'], $p['lieu'], $p['cert'], $p['note'], $p['ref'], $p['type'], $p['statut'], $integrated, $p['json'], $p['legacy']]);
        });
        ua_audit($pdo, $U, 'bapteme_created', 'baptisms', $p['legacy'], ['member_linked' => $mid !== null]);
        return ['status' => 201, 'created' => true] + bp_out(bp_find($pdo, $church, $p['legacy']));
    } catch (PDOException $e) {
        if (str_starts_with((string) $e->getCode(), '23')) { g_security_log('bapteme_conflict', 'u=' . (int) $U['id']); return ['status' => 409, 'error' => 'Conflit : identifiant, référence ou membre déjà utilisé par un autre dossier.']; }
        throw $e;
    }
}

/* ───────────────────────────── GET ───────────────────────────── */
if ($method === 'GET') {
    bp_need($U, 'bapteme', 'view');
    $church = ua_church_scope($U, $_GET['church_id'] ?? null);
    $w = $church === null ? '' : ' WHERE b.church_id = ?';
    $a = $church === null ? [] : [$church];
    if ($act === 'count') { g_json(200, ['ok' => true, 'count' => (int) g_query($pdo, 'SELECT COUNT(*) FROM baptisms b' . $w, $a)->fetchColumn()]); }
    if ($act === 'list') {
        $rows = g_query($pdo, BP_SEL . $w . ' ORDER BY b.id', $a)->fetchAll();
        g_json(200, ['ok' => true, 'church_id' => $church, 'count' => count($rows), 'baptemes' => array_map('bp_out', $rows)]);
    }
    g_fail(404, 'Action inconnue.');
}

/* ───────────────────────────── POST ───────────────────────────── */
$in = g_input(2000000);
$church = ua_church_write($pdo, $U, $in['church_id'] ?? null);
if ($church === null) { g_fail(422, 'Choisissez d\'abord l\'église concernée : un compte global doit indiquer l\'église du dossier (church_id).'); }
if ($act === 'save') {
    if (!ua_can($U, 'bapteme', 'add') && !ua_can($U, 'bapteme', 'edit')) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' bapteme.save'); bp_fail(403, 'Accès refusé : droit « bapteme / ajout ou modification » non accordé.'); }   // droit vérifié AVANT toute validation de contenu
    $rec = $in['record'] ?? null;
    if (!is_array($rec)) { g_fail(422, 'record requis.'); }
    $r = bp_save($pdo, $U, $church, $rec);
    $st = (int) $r['status']; unset($r['status']);
    g_json($st, ($st < 300 ? ['ok' => true] : ['ok' => false]) + $r);
}
if ($act === 'import') {
    $recs = $in['records'] ?? null;
    if (!is_array($recs) || !array_is_list($recs)) { g_fail(422, 'records requis (liste).'); }
    if (count($recs) > BP_MAX_BATCH) { g_fail(413, 'Trop de dossiers (maximum ' . BP_MAX_BATCH . ' par envoi).'); }
    $dry = !empty($in['dry_run']);
    $res = []; $c = 0; $u = 0; $x = 0;
    foreach ($recs as $i => $rec) {
        $id = is_array($rec) ? (string) ($rec['id'] ?? '') : '';
        try {
            if (!is_array($rec)) { bp_fail(422, 'Ligne invalide.'); }
            $r = bp_save($pdo, $U, $church, $rec, $dry);
            $st = (int) $r['status'];
            if ($st >= 300) { $x++; $res[] = ['i' => $i, 'id' => $id, 'status' => $st, 'error' => $r['error'] ?? 'Refusé']; continue; }
            if (!empty($r['created'])) { $c++; } else { $u++; }
            $res[] = ['i' => $i, 'id' => $id, 'status' => $st];
        } catch (BpError $e) { $x++; $res[] = ['i' => $i, 'id' => $id, 'status' => $e->getCode() ?: 422, 'error' => $e->getMessage()]; }
    }
    if (!$dry) { ua_audit($pdo, $U, 'bapteme_import', 'baptisms', null, ['crees' => $c, 'mis_a_jour' => $u, 'refuses' => $x]); }
    g_json(200, ['ok' => true, 'dry_run' => $dry, 'crees' => $c, 'mis_a_jour' => $u, 'refuses' => $x, 'resultats' => $res]);
}
if ($act === 'delete') {
    if (!empty($U['is_super'])) { bp_need($U, 'bapteme', 'delete'); }
    $id = (string) ($in['id'] ?? '');
    ua_delete_gate($pdo, $U, 'bapteme', $id);   // MAJ 08/12-SEC : suppression = superadmin, ou admin sur ORDRE du superadmin
    $cur = bp_find($pdo, $church, $id);
    if (!$cur) { g_fail(404, 'Dossier introuvable.'); }
    g_tx($pdo, function () use ($pdo, $U, $church, $cur) {
        g_query($pdo, 'INSERT INTO data_trash (entity, entity_id, church_id, payload, deleted_by) VALUES (?,?,?,?,?)', ['bapteme', (string) $cur['legacy_id'], $church, json_encode(bp_out($cur)['data'], JSON_UNESCAPED_UNICODE), (int) $U['id']]);
        g_query($pdo, 'DELETE FROM baptisms WHERE id = ?', [(int) $cur['id']]);   // le membre lié n'est pas touché (aucune cascade vers members)
        ua_audit($pdo, $U, 'bapteme_deleted', 'baptisms', (string) $cur['legacy_id'], []);
    });
    g_json(200, ['ok' => true]);
}
g_fail(404, 'Action inconnue.');
