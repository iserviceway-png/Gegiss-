<?php
declare(strict_types=1);

/**
 * GEGISS — API Finances (V1.85) : écritures (entrées et sorties) du navigateur enregistrées côté serveur (table `finance_entries`).
 * Authentification : Authorization: Bearer <API_TOKEN> + X-User-Token. Droits : « finance » (entrées) / « sorties » (sorties) — view / add / edit / delete.
 * Cloisonnement par église : celle du compte ; un compte global indique l'église (church_id) — jamais devinée.
 * Chaque écriture porte `__k` : 'E' (entrée) ou 'S' (sortie). Identifiant d'origine `id`, unique par église. Les pièces jointes (att) ne sont PAS envoyées.
 *   GET  a=list | a=count
 *   POST a=save {record, church_id?} | a=import {records, dry_run?} | a=delete {id}
 * Aucun montant n'est modifié par le serveur : il est validé (nombre ≥ 0, 2 décimales, devise USD/CDF/EUR) puis enregistré tel quel.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';
require_once dirname(__DIR__, 2) . '/config/finlock.php';
require_once dirname(__DIR__, 2) . '/config/soldes.php';

$method = g_boot(['GET', 'POST']);
final class FiError extends RuntimeException {}
$fiPrev = set_exception_handler(static function (Throwable $e) use (&$fiPrev): void { if ($e instanceof FiError) { g_fail($e->getCode() ?: 422, $e->getMessage()); } if (is_callable($fiPrev)) { $fiPrev($e); } else { throw $e; } });
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
$act = (string) ($_GET['a'] ?? '');

const FI_MAX_RECORD = 60000;
const FI_MAX_BATCH = 500;

function fi_fail(int $code, string $msg): never { throw new FiError($msg, $code); }
function fi_mod(string $k): string { return $k === 'S' ? 'sorties' : 'finance'; }
function fi_need(array $U, string $k, string $action): void
{
    $m = fi_mod($k);
    fl_guard(g_db(), $U, $m, $action);
    if (!ua_can($U, $m, $action)) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' ' . $m . '.' . $action); fi_fail(403, 'Accès refusé : droit « ' . $m . ' / ' . $action . ' » non accordé.'); }
}
function fi_txt($v, int $max): ?string { $s = trim((string) ($v ?? '')); return $s === '' ? null : mb_substr($s, 0, $max); }
function fi_amount($v): string
{
    if (is_int($v) || is_float($v)) { $v = is_float($v) ? number_format($v, 2, '.', '') : (string) $v; }
    if (!is_string($v)) { fi_fail(422, 'Montant invalide.'); }
    $v = str_replace(',', '.', trim($v));
    if (!preg_match('/^\d{1,14}(\.\d{1,2})?$/', $v)) { fi_fail(422, 'Montant invalide (nombre positif, 2 décimales maximum).'); }
    return number_format((float) $v, 2, '.', '');
}
function fi_date($v): string
{
    $v = is_string($v) ? trim($v) : '';
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})/', $v, $m) || !checkdate((int) $m[2], (int) $m[3], (int) $m[1]) || substr($v, 0, 10) < '1900-01-01') { fi_fail(422, 'Date invalide.'); }
    return substr($v, 0, 10);
}

function fi_prepare(array $rec): array
{
    $k = (string) ($rec['__k'] ?? '');
    if ($k !== 'E' && $k !== 'S') { fi_fail(422, 'Type d\'écriture requis (entrée ou sortie).'); }
    $id = isset($rec['id']) ? (string) $rec['id'] : '';
    if (!preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $id)) { fi_fail(422, 'Identifiant d\'écriture invalide.'); }
    $cur = strtoupper(trim((string) ($rec['dev'] ?? '')));
    if (!in_array($cur, GEGISS_CURRENCIES, true)) { fi_fail(422, 'Devise invalide (' . implode(', ', GEGISS_CURRENCIES) . ').'); }
    unset($rec['__k'], $rec['att']);
    $json = json_encode($rec, JSON_UNESCAPED_UNICODE);
    if ($json === false || strlen($json) > FI_MAX_RECORD) { fi_fail(413, 'Écriture trop volumineuse.'); }
    if ($k === 'E') {
        $cat = fi_txt($rec['type'] ?? '', 40) ?? 'Autre'; $label = fi_txt($rec['pers'] ?? '', 255); $status = 'VALIDE';
    } else {
        $cat = fi_txt($rec['cat'] ?? '', 40) ?? 'Sortie'; $label = fi_txt(trim((string) ($rec['benef'] ?? '') . ' — ' . (string) ($rec['motif'] ?? ''), ' —'), 255); $status = mb_strtoupper(fi_txt($rec['st'] ?? '', 30) ?? 'CRÉÉE');
    }
    return ['k' => $k, 'legacy' => $id, 'type' => $k === 'S' ? 'SORTIE' : 'ENTREE', 'cat' => $cat, 'amount' => fi_amount($rec['montant'] ?? null), 'cur' => $cur,
        'date' => fi_date($rec['date'] ?? ''), 'label' => $label, 'src' => fi_txt($rec['src'] ?? '', 100), 'status' => mb_substr($status, 0, 30), 'ref' => fi_txt($rec['ref'] ?? '', 40), 'json' => $json];
}

function fi_json($v): array { if (is_array($v)) { return $v; } $d = is_string($v) ? json_decode($v, true) : null; return is_array($d) ? $d : []; }
function fi_out(array $r): array
{
    $d = fi_json($r['extra']);
    $d['id'] = (string) $r['legacy_id'];
    return ['id' => (string) $r['legacy_id'], 'k' => $r['entry_type'] === 'SORTIE' ? 'S' : 'E', 'sid' => (int) $r['id'], 'montant' => (string) $r['amount'], 'dev' => (string) $r['currency'], 'v' => (string) $r['updated_at'], 'data' => $d];
}
const FI_SEL = 'SELECT f.id, f.legacy_id, f.entry_type, f.amount, f.currency, f.extra, f.updated_at FROM finance_entries f';
function fi_find(PDO $pdo, int $church, string $legacy): ?array
{
    $r = g_query($pdo, FI_SEL . ' WHERE f.church_id = ? AND f.legacy_id = ?', [$church, $legacy])->fetch();
    return $r ?: null;
}

function fi_save(PDO $pdo, array $U, int $church, array $rec, bool $dry = false): array
{
    $p = fi_prepare($rec);
    $cur = fi_find($pdo, $church, $p['legacy']);
    if ($cur && $cur['entry_type'] !== $p['type']) { return ['status' => 409, 'error' => 'Conflit : cet identifiant est déjà utilisé par une écriture de l\'autre sens.']; }
    fi_need($U, $p['k'], $cur ? 'edit' : 'add');
    if ($dry) { return ['status' => $cur ? 200 : 201, 'dry_run' => true, 'created' => !$cur]; }
    try {
        $keys = $p['type'] === 'SORTIE' ? soldes_debit_keys('S', tr_json($p['json']), (string) $p['cur']) : [];
        if ($cur) {
            g_tx($pdo, function () use ($pdo, $p, $cur, $church, $keys) {
                soldes_guard($pdo, $church, $keys, function () use ($pdo, $p, $cur) {
                    g_query($pdo, 'UPDATE finance_entries SET category=?, amount=?, currency=?, entry_date=?, label=?, source=?, status=?, reference=?, extra=? WHERE id=?',
                        [$p['cat'], $p['amount'], $p['cur'], $p['date'], $p['label'], $p['src'], $p['status'], $p['ref'], $p['json'], (int) $cur['id']]);
                });
            });
            ua_audit($pdo, $U, 'finance_updated', 'finance_entries', $p['legacy'], []);
            return ['status' => 200, 'created' => false] + fi_out(fi_find($pdo, $church, $p['legacy']));
        }
        g_tx($pdo, function () use ($pdo, $p, $church, $U, $keys) {
            soldes_guard($pdo, $church, $keys, function () use ($pdo, $p, $church, $U) {
            g_query($pdo, 'INSERT INTO finance_entries (church_id, entry_type, category, amount, currency, entry_date, created_by, label, source, status, reference, extra, legacy_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
                [$church, $p['type'], $p['cat'], $p['amount'], $p['cur'], $p['date'], (int) $U['id'], $p['label'], $p['src'], $p['status'], $p['ref'], $p['json'], $p['legacy']]);
            });
        });
        ua_audit($pdo, $U, 'finance_created', 'finance_entries', $p['legacy'], []);
        return ['status' => 201, 'created' => true] + fi_out(fi_find($pdo, $church, $p['legacy']));
    } catch (SoldeException $e) {
        g_security_log('overdraft_refused', 'u=' . (int) $U['id'] . ' finances');
        return ['status' => 409, 'error' => $e->getMessage(), 'code' => 'solde_insuffisant'];
    } catch (PDOException $e) {
        if (str_starts_with((string) $e->getCode(), '23')) { g_security_log('finance_conflict', 'u=' . (int) $U['id']); return ['status' => 409, 'error' => 'Conflit : identifiant déjà utilisé.']; }
        throw $e;
    }
}

if ($method === 'GET') {
    $church = ua_church_scope($U, $_GET['church_id'] ?? null);
    if (!ua_can($U, 'finance', 'view') && !ua_can($U, 'sorties', 'view')) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' finances.view'); fi_fail(403, 'Accès refusé : droit « finance » ou « sorties » non accordé.'); }
    $vE = ua_can($U, 'finance', 'view'); $vS = ua_can($U, 'sorties', 'view');
    $fE = $vE ? fl_check($pdo, $U, 'finance', 'view') : null; $fS = $vS ? fl_check($pdo, $U, 'sorties', 'view') : null;
    if (($vE ? $fE : $fS) && (!$vS || $fS) && (!$vE || $fE)) { $x = $fE ?: $fS; g_fail($x[0], $x[1]); }
    if ($fE) { $vE = false; } if ($fS) { $vS = false; }
    $w = ' WHERE 1=1' . ($church === null ? '' : ' AND f.church_id = ?') . ($vE && $vS ? '' : ($vE ? " AND f.entry_type = 'ENTREE'" : " AND f.entry_type = 'SORTIE'"));
    $w .= " AND NOT (f.entry_type = 'ENTREE' AND f.legacy_id LIKE 'k\\_%')";
    $a = $church === null ? [] : [$church];
    if ($act === 'count') { g_json(200, ['ok' => true, 'count' => (int) g_query($pdo, 'SELECT COUNT(*) FROM finance_entries f' . $w, $a)->fetchColumn()]); }
    if ($act === 'list') {
        $rows = g_query($pdo, FI_SEL . $w . ' ORDER BY f.id', $a)->fetchAll();
        g_json(200, ['ok' => true, 'church_id' => $church, 'count' => count($rows), 'ecritures' => array_map('fi_out', $rows)]);
    }
    g_fail(404, 'Action inconnue.');
}

$in = g_input(2000000);
$church = ua_church_write($pdo, $U, $in['church_id'] ?? null);
if ($church === null) { g_fail(422, 'Choisissez d\'abord l\'église concernée : un compte global doit indiquer l\'église de l\'écriture (church_id).'); }
if ($act === 'save') {
    $rec = $in['record'] ?? null;
    if (!is_array($rec)) { g_fail(422, 'record requis.'); }
    $r = fi_save($pdo, $U, $church, $rec);
    $st = (int) $r['status']; unset($r['status']);
    g_json($st, ($st < 300 ? ['ok' => true] : ['ok' => false]) + $r);
}
if ($act === 'import') {
    $recs = $in['records'] ?? null;
    if (!is_array($recs) || !array_is_list($recs)) { g_fail(422, 'records requis (liste).'); }
    if (count($recs) > FI_MAX_BATCH) { g_fail(413, 'Trop d\'écritures (maximum ' . FI_MAX_BATCH . ' par envoi).'); }
    $dry = !empty($in['dry_run']);
    $res = []; $c = 0; $u = 0; $x = 0;
    foreach ($recs as $i => $rec) {
        $id = is_array($rec) ? (string) ($rec['id'] ?? '') : '';
        try {
            if (!is_array($rec)) { fi_fail(422, 'Ligne invalide.'); }
            $r = fi_save($pdo, $U, $church, $rec, $dry);
            $st = (int) $r['status'];
            if ($st >= 300) { $x++; $res[] = ['i' => $i, 'id' => $id, 'status' => $st, 'error' => $r['error'] ?? 'Refusé']; continue; }
            if (!empty($r['created'])) { $c++; } else { $u++; }
            $res[] = ['i' => $i, 'id' => $id, 'status' => $st];
        } catch (FiError $e) { $x++; $res[] = ['i' => $i, 'id' => $id, 'status' => $e->getCode() ?: 422, 'error' => $e->getMessage()]; }
    }
    if (!$dry) { ua_audit($pdo, $U, 'finance_import', 'finance_entries', null, ['crees' => $c, 'mis_a_jour' => $u, 'refuses' => $x]); }
    g_json(200, ['ok' => true, 'dry_run' => $dry, 'crees' => $c, 'mis_a_jour' => $u, 'refuses' => $x, 'resultats' => $res]);
}
if ($act === 'delete') {
    $id = (string) ($in['id'] ?? '');
    $cur = fi_find($pdo, $church, $id);
    if (!$cur) { g_fail(404, 'Écriture introuvable.'); }
    fi_need($U, $cur['entry_type'] === 'SORTIE' ? 'S' : 'E', 'delete');   // audit 30/12 : droit du module + verrou financier exigés AUSSI pour un administrateur muni d'un ordre
    ua_delete_gate($pdo, $U, 'finances', $id);   // MAJ 08/12-SEC : suppression = superadmin, ou admin sur ORDRE du superadmin
    try { g_tx($pdo, function () use ($pdo, $U, $church, $cur) {
    soldes_guard($pdo, $church, array_keys(soldes_flat($pdo, $church)), function () use ($pdo, $U, $church, $cur) {
        g_query($pdo, 'INSERT INTO data_trash (entity, entity_id, church_id, payload, deleted_by) VALUES (?,?,?,?,?)', ['finance', (string) $cur['legacy_id'], $church, json_encode(fi_out($cur), JSON_UNESCAPED_UNICODE), (int) $U['id']]);
        g_query($pdo, 'DELETE FROM finance_entries WHERE id = ?', [(int) $cur['id']]);
        ua_audit($pdo, $U, 'finance_deleted', 'finance_entries', (string) $cur['legacy_id'], []);
    });
    }); } catch (SoldeException $e) { g_fail(409, 'Suppression refusée : ' . lcfirst($e->getMessage())); }
    g_json(200, ['ok' => true]);
}
g_fail(404, 'Action inconnue.');
