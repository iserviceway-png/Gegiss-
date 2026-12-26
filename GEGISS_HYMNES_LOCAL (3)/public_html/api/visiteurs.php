<?php
declare(strict_types=1);

/**
 * GEGISS — API Visiteurs (V1.85) : fiches de visiteurs enregistrées côté serveur (table `visitors`).
 * Authentification : Authorization: Bearer <API_TOKEN> + X-User-Token. Droits : module « visiteurs » (view / add / edit / delete).
 * Cloisonnement par église : celle du compte ; un compte global indique l'église (church_id) — jamais devinée.
 *   GET  a=list | a=count
 *   POST a=save {record, church_id?}     création / modification (clé : identifiant d'origine `id`, unique par église)
 *   POST a=import {records, dry_run?}    reprise des fiches du navigateur : sans doublon, sans suppression, résultat par ligne
 *   POST a=delete {id}                   suppression (copie conservée en corbeille)
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
final class ViError extends RuntimeException {}
$viPrev = set_exception_handler(static function (Throwable $e) use (&$viPrev): void { if ($e instanceof ViError) { g_fail($e->getCode() ?: 422, $e->getMessage()); } if (is_callable($viPrev)) { $viPrev($e); } else { throw $e; } });
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
$act = (string) ($_GET['a'] ?? '');

const VI_MAX_RECORD = 60000;
const VI_MAX_BATCH = 500;

function vi_fail(int $code, string $msg): never { throw new ViError($msg, $code); }
function vi_need(array $U, string $action): void
{
    if (!ua_can($U, 'visiteurs', $action)) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' visiteurs.' . $action); vi_fail(403, 'Accès refusé : droit « visiteurs / ' . $action . ' » non accordé.'); }
}
function vi_txt($v, int $max): ?string { $s = trim((string) ($v ?? '')); return $s === '' ? null : mb_substr($s, 0, $max); }
function vi_date($v): ?string
{
    $v = is_string($v) ? trim($v) : '';
    if ($v === '') { return null; }
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})/', $v, $m) || !checkdate((int) $m[2], (int) $m[3], (int) $m[1]) || substr($v, 0, 10) < '1900-01-01') { vi_fail(422, 'Date de visite invalide.'); }
    return substr($v, 0, 10);
}

function vi_prepare(array $rec): array
{
    $id = isset($rec['id']) ? (string) $rec['id'] : '';
    if (!preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $id)) { vi_fail(422, 'Identifiant de visiteur invalide.'); }
    $nom = trim((string) ($rec['nom'] ?? ''));
    if (mb_strlen($nom) < 2 || mb_strlen($nom) > 150) { vi_fail(422, 'Nom invalide (2 à 150 caractères).'); }
    $sexe = strtoupper(trim((string) ($rec['sexe'] ?? '')));
    if ($sexe !== '' && !in_array($sexe, ['M', 'F'], true)) { vi_fail(422, 'Sexe invalide (M ou F).'); }
    $visits = is_array($rec['visits'] ?? null) ? array_values(array_filter($rec['visits'], 'is_string')) : [];
    sort($visits);
    $json = json_encode($rec, JSON_UNESCAPED_UNICODE);
    if ($json === false || strlen($json) > VI_MAX_RECORD) { vi_fail(413, 'Fiche trop volumineuse.'); }
    return ['legacy' => $id, 'nom' => $nom, 'tel' => vi_txt($rec['tel'] ?? '', 40), 'adr' => vi_txt($rec['adresse'] ?? '', 255), 'sexe' => $sexe !== '' ? $sexe : null,
        'invite' => vi_txt($rec['invite'] ?? '', 150), 'note' => vi_txt($rec['note'] ?? '', 4000), 'first' => vi_date($visits[0] ?? ''), 'par' => vi_txt($rec['par'] ?? '', 150), 'json' => $json];
}

function vi_json($v): array { if (is_array($v)) { return $v; } $d = is_string($v) ? json_decode($v, true) : null; return is_array($d) ? $d : []; }
function vi_out(array $r): array
{
    $d = vi_json($r['extra']);
    $d['id'] = (string) $r['legacy_id'];
    $d['nom'] = (string) $r['full_name'];
    return ['id' => (string) $r['legacy_id'], 'sid' => (int) $r['id'], 'v' => (string) $r['updated_at'], 'data' => $d];
}
const VI_SEL = 'SELECT v.id, v.legacy_id, v.full_name, v.extra, v.updated_at FROM visitors v';
function vi_find(PDO $pdo, int $church, string $legacy): ?array
{
    $r = g_query($pdo, VI_SEL . ' WHERE v.church_id = ? AND v.legacy_id = ?', [$church, $legacy])->fetch();
    return $r ?: null;
}

function vi_save(PDO $pdo, array $U, int $church, array $rec, bool $dry = false): array
{
    $p = vi_prepare($rec);
    $cur = vi_find($pdo, $church, $p['legacy']);
    vi_need($U, $cur ? 'edit' : 'add');
    if ($dry) { return ['status' => $cur ? 200 : 201, 'dry_run' => true, 'created' => !$cur]; }
    try {
        if ($cur) {
            g_tx($pdo, function () use ($pdo, $p, $cur) {
                g_query($pdo, 'UPDATE visitors SET full_name=?, phone=?, address=?, sex=?, invited_by=?, note=?, first_visit_on=?, extra=? WHERE id=?',
                    [$p['nom'], $p['tel'], $p['adr'], $p['sexe'], $p['invite'], $p['note'], $p['first'], $p['json'], (int) $cur['id']]);
            });
            ua_audit($pdo, $U, 'visiteur_updated', 'visitors', $p['legacy'], []);
            return ['status' => 200, 'created' => false] + vi_out(vi_find($pdo, $church, $p['legacy']));
        }
        g_tx($pdo, function () use ($pdo, $p, $church) {
            g_query($pdo, 'INSERT INTO visitors (church_id, full_name, phone, address, sex, invited_by, note, first_visit_on, created_by, extra, legacy_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
                [$church, $p['nom'], $p['tel'], $p['adr'], $p['sexe'], $p['invite'], $p['note'], $p['first'], $p['par'], $p['json'], $p['legacy']]);
        });
        ua_audit($pdo, $U, 'visiteur_created', 'visitors', $p['legacy'], []);
        return ['status' => 201, 'created' => true] + vi_out(vi_find($pdo, $church, $p['legacy']));
    } catch (PDOException $e) {
        if (str_starts_with((string) $e->getCode(), '23')) { g_security_log('visiteur_conflict', 'u=' . (int) $U['id']); return ['status' => 409, 'error' => 'Conflit : identifiant déjà utilisé.']; }
        throw $e;
    }
}

if ($method === 'GET') {
    vi_need($U, 'view');
    $church = ua_church_scope($U, $_GET['church_id'] ?? null);
    $w = $church === null ? '' : ' WHERE v.church_id = ?';
    $a = $church === null ? [] : [$church];
    if ($act === 'count') { g_json(200, ['ok' => true, 'count' => (int) g_query($pdo, 'SELECT COUNT(*) FROM visitors v' . $w, $a)->fetchColumn()]); }
    if ($act === 'list') {
        $rows = g_query($pdo, VI_SEL . $w . ' ORDER BY v.id', $a)->fetchAll();
        g_json(200, ['ok' => true, 'church_id' => $church, 'count' => count($rows), 'visiteurs' => array_map('vi_out', $rows)]);
    }
    g_fail(404, 'Action inconnue.');
}

$in = g_input(2000000);
$church = ua_church_write($pdo, $U, $in['church_id'] ?? null);
if ($church === null) { g_fail(422, 'Choisissez d\'abord l\'église concernée : un compte global doit indiquer l\'église du visiteur (church_id).'); }
if ($act === 'save') {
    if (!ua_can($U, 'visiteurs', 'add') && !ua_can($U, 'visiteurs', 'edit')) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' visiteurs.save'); vi_fail(403, 'Accès refusé : droit « visiteurs / ajout ou modification » non accordé.'); }
    $rec = $in['record'] ?? null;
    if (!is_array($rec)) { g_fail(422, 'record requis.'); }
    $r = vi_save($pdo, $U, $church, $rec);
    $st = (int) $r['status']; unset($r['status']);
    g_json($st, ($st < 300 ? ['ok' => true] : ['ok' => false]) + $r);
}
if ($act === 'import') {
    $recs = $in['records'] ?? null;
    if (!is_array($recs) || !array_is_list($recs)) { g_fail(422, 'records requis (liste).'); }
    if (count($recs) > VI_MAX_BATCH) { g_fail(413, 'Trop de fiches (maximum ' . VI_MAX_BATCH . ' par envoi).'); }
    $dry = !empty($in['dry_run']);
    $res = []; $c = 0; $u = 0; $x = 0;
    foreach ($recs as $i => $rec) {
        $id = is_array($rec) ? (string) ($rec['id'] ?? '') : '';
        try {
            if (!is_array($rec)) { vi_fail(422, 'Ligne invalide.'); }
            $r = vi_save($pdo, $U, $church, $rec, $dry);
            $st = (int) $r['status'];
            if ($st >= 300) { $x++; $res[] = ['i' => $i, 'id' => $id, 'status' => $st, 'error' => $r['error'] ?? 'Refusé']; continue; }
            if (!empty($r['created'])) { $c++; } else { $u++; }
            $res[] = ['i' => $i, 'id' => $id, 'status' => $st];
        } catch (ViError $e) { $x++; $res[] = ['i' => $i, 'id' => $id, 'status' => $e->getCode() ?: 422, 'error' => $e->getMessage()]; }
    }
    if (!$dry) { ua_audit($pdo, $U, 'visiteur_import', 'visitors', null, ['crees' => $c, 'mis_a_jour' => $u, 'refuses' => $x]); }
    g_json(200, ['ok' => true, 'dry_run' => $dry, 'crees' => $c, 'mis_a_jour' => $u, 'refuses' => $x, 'resultats' => $res]);
}
if ($act === 'delete') {
    vi_need($U, 'delete');
    $id = (string) ($in['id'] ?? '');
    $cur = vi_find($pdo, $church, $id);
    if (!$cur) { g_fail(404, 'Visiteur introuvable.'); }
    g_tx($pdo, function () use ($pdo, $U, $church, $cur) {
        g_query($pdo, 'INSERT INTO data_trash (entity, entity_id, church_id, payload, deleted_by) VALUES (?,?,?,?,?)', ['visiteur', (string) $cur['legacy_id'], $church, json_encode(vi_out($cur)['data'], JSON_UNESCAPED_UNICODE), (int) $U['id']]);
        g_query($pdo, 'DELETE FROM visitors WHERE id = ?', [(int) $cur['id']]);
        ua_audit($pdo, $U, 'visiteur_deleted', 'visitors', (string) $cur['legacy_id'], []);
    });
    g_json(200, ['ok' => true]);
}
g_fail(404, 'Action inconnue.');
