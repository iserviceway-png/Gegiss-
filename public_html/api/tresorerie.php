<?php
declare(strict_types=1);

/**
 * GEGISS — API Trésorerie (V1.88) : transferts internes (caisse ↔ banque, trésorerie ↔ camp meeting…), clôtures annuelles et archives de trésorerie
 * du navigateur enregistrés côté serveur (tables `finance_transfers`, `fiscal_closings`, `treasury_archives`).
 * V1.89 : types supplémentaires K (camp meeting), D/V (Développement : activités, transferts), X/Y (École du Sabbat : cotisations, transferts), O (soldes d’ouverture) et GET a=soldes (soldes calculés par le serveur).
 * Authentification : Authorization: Bearer <API_TOKEN> + X-User-Token. Droit requis : module « finance » (view / add / edit). Suppression seulement des camp/activités Développement/cotisations École (copie en corbeille) ; jamais des transferts ni des clôtures.
 * Cloisonnement par église : celle du compte ; un compte global indique l'église (church_id) — jamais devinée.
 * Chaque enregistrement porte `__k` : 'T' (transfert), 'C' (clôture annuelle : champ `an`), 'A' (archive de trésorerie). Identifiant d'origine `id`, unique par église.
 *   GET  a=list | a=count   POST a=save {record, church_id?} | a=import {records, dry_run?}
 * Le serveur ne recalcule aucun solde : les montants sont validés (nombre ≥ 0, 2 décimales, devise USD/CDF/EUR) puis enregistrés tels quels.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';
require_once dirname(__DIR__, 2) . '/config/finlock.php';
require_once dirname(__DIR__, 2) . '/config/soldes.php';

$method = g_boot(['GET', 'POST']);
final class TrError extends RuntimeException {}
$trPrev = set_exception_handler(static function (Throwable $e) use (&$trPrev): void { if ($e instanceof TrError) { g_fail($e->getCode() ?: 422, $e->getMessage()); } if (is_callable($trPrev)) { $trPrev($e); } else { throw $e; } });
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
$act = (string) ($_GET['a'] ?? '');

const TR_MAX_RECORD = 60000;
const TR_MAX_BATCH = 500;

function tr_fail(int $code, string $msg): never { throw new TrError($msg, $code); }
/** Module de droits par type d'enregistrement ; les comptes de départements utilisent « biens » pour la clé « biens ». */
const TR_MOD = ['T' => 'finance', 'C' => 'finance', 'A' => 'finance', 'O' => 'finance', 'K' => 'camp', 'D' => 'developpement', 'V' => 'developpement', 'X' => 'ecole', 'Y' => 'ecole', 'P' => 'depts', 'Q' => 'depts', 'R' => 'depts', 'F' => 'chorale', 'G' => 'chorale', 'H' => 'chorale', 'W' => 'depts'];
function tr_mod(string $k, array $d = []): string { return in_array($k, ['P', 'Q', 'R', 'W'], true) && ($d['dep'] ?? '') === 'biens' ? 'biens' : (TR_MOD[$k] ?? 'finance'); }
function tr_need(array $U, string $k, string $action, array $d = []): void
{
    $m = tr_mod($k, $d);
    if ($m === 'finance') { fl_guard(g_db(), $U, 'finance', $action); }
    $ok = in_array($k, ['P', 'Q', 'R', 'W'], true) && $m === 'depts' ? ua_can_dep($U, $m, $action, (string) ($d['dep'] ?? '')) : ua_can($U, $m, $action);
    if (!$ok) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' tresorerie.' . $m . '.' . $action); tr_fail(403, 'Accès refusé : droit « ' . $m . ' / ' . $action . ' » non accordé.'); }
}
function tr_voit(array $U, string $k, array $r): bool
{
    if (!in_array($k, ['P', 'Q', 'R', 'W'], true)) { return true; }
    $d = tr_json($r['extra'] ?? null); $m = tr_mod($k, $d);
    return $m === 'depts' ? ua_can_dep($U, $m, 'view', (string) ($d['dep'] ?? '')) : ua_can($U, $m, 'view');
}
function tr_txt($v, int $max): ?string { $s = trim((string) ($v ?? '')); return $s === '' ? null : mb_substr($s, 0, $max); }
function tr_amount($v): string
{
    if (is_int($v) || is_float($v)) { $v = is_float($v) ? number_format($v, 2, '.', '') : (string) $v; }
    if (!is_string($v)) { tr_fail(422, 'Montant invalide.'); }
    $v = str_replace(',', '.', trim($v));
    if (!preg_match('/^-?\d{1,14}(\.\d{1,2})?$/', $v)) { tr_fail(422, 'Montant invalide (nombre, 2 décimales maximum).'); }
    return number_format((float) $v, 2, '.', '');
}
function tr_pos(string $a): string { if ((float) $a < 0) { tr_fail(422, 'Montant négatif refusé.'); } return $a; }
function tr_date($v, bool $required = true): ?string
{
    $v = is_string($v) ? trim($v) : '';
    if ($v === '') { if ($required) { tr_fail(422, 'Date requise.'); } return null; }
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})/', $v, $m) || !checkdate((int) $m[2], (int) $m[3], (int) $m[1]) || substr($v, 0, 10) < '1900-01-01') { tr_fail(422, 'Date invalide.'); }
    return substr($v, 0, 10);
}
function tr_cur($v): string
{
    $cur = strtoupper(trim((string) $v));
    if (!in_array($cur, GEGISS_CURRENCIES, true)) { tr_fail(422, 'Devise invalide (' . implode(', ', GEGISS_CURRENCIES) . ').'); }
    return $cur;
}

/** Prépare un enregistrement : valide, normalise, renvoie les champs SQL et le JSON complet. */
function tr_prepare(array $rec): array
{
    $k = (string) ($rec['__k'] ?? '');
    if (!isset(TR_MOD[$k])) { tr_fail(422, 'Type d\'enregistrement inconnu.'); }
    $id = isset($rec['id']) ? (string) $rec['id'] : '';
    if (!preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $id)) { tr_fail(422, 'Identifiant invalide.'); }
    unset($rec['__k'], $rec['att']);
    $json = json_encode($rec, JSON_UNESCAPED_UNICODE);
    if ($json === false || strlen($json) > TR_MAX_RECORD) { tr_fail(413, 'Enregistrement trop volumineux.'); }
    $p = ['k' => $k, 'legacy' => $id, 'json' => $json];
    if ($k === 'T') {
        $dir = strtoupper(trim((string) ($rec['dir'] ?? '')));
        $p += ['dir' => in_array($dir, ['E', 'S'], true) ? $dir : null, 'amount' => tr_pos(tr_amount($rec['montant'] ?? null)), 'cur' => tr_cur($rec['dev'] ?? ''),
            'label' => tr_txt($rec['lb'] ?? ($rec['motif'] ?? ''), 255), 'ref' => tr_txt($rec['ref'] ?? '', 40), 'status' => tr_txt($rec['st'] ?? ($rec['type'] ?? ''), 30), 'date' => tr_date($rec['date'] ?? '', false)];
    } elseif ($k === 'C') {
        $an = $rec['an'] ?? null;
        if (!is_numeric($an) || (int) $an < 1900 || (int) $an > 2200) { tr_fail(422, 'Année de clôture invalide.'); }
        $p += ['year' => (int) $an, 'closed_on' => tr_date($rec['date'] ?? '', false), 'closed_by' => tr_txt($rec['par'] ?? '', 150)];
    } elseif ($k === 'A') {
        $p += ['rtype' => tr_txt($rec['type'] ?? '', 40), 'ref' => tr_txt($rec['refTransfert'] ?? '', 60), 'name' => tr_txt($rec['nom'] ?? '', 150),
            'resp' => tr_txt($rec['diacre'] ?? ($rec['responsable'] ?? ''), 150), 'date' => tr_date($rec['dateOperation'] ?? '', false)];
    } elseif ($k === 'K') {
        $p += ['amount' => tr_pos(tr_amount($rec['montant'] ?? null)), 'cur' => tr_cur($rec['dev'] ?? ''), 'date' => tr_date($rec['date'] ?? ''), 'label' => tr_txt($rec['pers'] ?? '', 255), 'cat' => 'Camp meeting'];
    } elseif ($k === 'D') {
        $p += ['amount' => tr_pos(tr_amount($rec['montant'] ?? null)), 'cur' => tr_cur($rec['dev'] ?? ''), 'title' => tr_txt($rec['libelle'] ?? '', 200)];
    } elseif ($k === 'V') {
        $p += ['amount' => tr_pos(tr_amount($rec['montant'] ?? null)), 'cur' => tr_cur($rec['dev'] ?? ''), 'label' => tr_txt($rec['motif'] ?? '', 255), 'date' => tr_date($rec['date'] ?? '', false), 'status' => tr_txt($rec['st'] ?? '', 30)];
        if (empty($rec['src']) || empty($rec['dst'])) { tr_fail(422, 'Source et destination requises.'); }
    } elseif ($k === 'X') {
        $p += ['amount' => tr_pos(tr_amount($rec['montant'] ?? null)), 'cur' => tr_cur($rec['dev'] ?? ''), 'date' => tr_date($rec['date'] ?? '', false)];
    } elseif ($k === 'Y') {
        $p += ['amount' => tr_pos(tr_amount($rec['montant'] ?? null)), 'cur' => tr_cur($rec['dev'] ?? ''), 'date' => tr_date($rec['date'] ?? '', false)];
        if (empty($rec['src']) || empty($rec['dst'])) { tr_fail(422, 'Source et destination requises.'); }
    } elseif (isset(TR_ETYPE[$k])) { // P, Q, R, F, G, H : comptes des départements et caisses des chorales
        $dev = ($k === 'R' && empty($rec['dev'])) ? 'USD' : tr_cur($rec['dev'] ?? '');
        $p += ['amount' => tr_pos(tr_amount($rec['montant'] ?? '0')), 'cur' => $dev, 'date' => tr_date($rec['date'] ?? '', false), 'status' => tr_txt($rec['st'] ?? '', 30),
            'label' => tr_txt($rec['libelle'] ?? ($rec['motif'] ?? ''), 255), 'etype' => $k === 'W' ? (($rec['s'] ?? '') === 'S' ? 'SORTIE' : 'ENTREE') : ($k === 'F' ? (($rec['s'] ?? '') === 'S' ? 'SORTIE' : 'ENTREE') : TR_ETYPE[$k]), 'archived' => $k === 'R', 'd' => $rec];
        if (!str_starts_with($id, TR_PFX[$k])) { tr_fail(422, 'Identifiant invalide pour ce type.'); }
        if ($k === 'W' && !in_array($rec['s'] ?? '', ['E', 'S'], true)) { tr_fail(422, 'Sens (E/S) requis.'); }
        if (in_array($k, ['P', 'Q', 'R', 'W'], true) && !preg_match('/^[A-Za-z0-9_.:-]{1,40}$/', (string) ($rec['dep'] ?? ''))) { tr_fail(422, 'Département requis.'); }
        if ($k === 'F' && (tr_txt($rec['__chor'] ?? '', 150) === null || !in_array($rec['s'] ?? '', ['E', 'S'], true))) { tr_fail(422, 'Chorale et sens (E/S) requis.'); }
        if (in_array($k, ['G', 'H'], true) && tr_txt($rec['chorale'] ?? '', 150) === null) { tr_fail(422, 'Chorale requise.'); }
        if ($k === 'Q' && (float) $p['amount'] <= 0) { tr_fail(422, 'Montant du transfert requis.'); }
    } else { // O : soldes d'ouverture (caisse = ro, camp = rc) par devise
        $o = [];
        foreach (['ro' => 'caisse', 'rc' => 'camp'] as $f => $label) {
            foreach ((array) ($rec[$f] ?? []) as $cur => $v) { $o[] = [tr_cur($cur), $label, tr_amount($v === '' || $v === null ? '0' : $v)]; }
        }
        $p += ['open' => $o];
    }
    return $p;
}

function tr_find(PDO $pdo, string $k, int $church, string $legacy): ?array
{
    $r = g_query($pdo, 'SELECT * FROM ' . TR_TABLE[$k] . ' WHERE church_id = ? AND legacy_id = ?', [$church, $legacy])->fetch();
    return $r ?: null;
}
function tr_out(string $k, array $r): array
{
    $d = tr_json($r['extra'] ?? ($r['snapshot'] ?? null));
    if ($k === 'C') { $d = ['an' => (int) $r['fiscal_year'], 'date' => (string) ($r['closed_on'] ?? ''), 'par' => (string) ($r['closed_by'] ?? '')]; }
    $d['id'] = (string) $r['legacy_id'];
    return ['id' => (string) $r['legacy_id'], 'k' => $k, 'sid' => (int) $r['id'], 'v' => (string) $r['updated_at'], 'data' => $d];
}

function tr_save(PDO $pdo, array $U, int $church, array $rec, bool $dry = false): array
{
    $p = tr_prepare($rec);
    $k = $p['k'];
    if ($k === 'O') {
        tr_need($U, 'O', 'edit');
        if ($dry) { return ['status' => 200, 'dry_run' => true, 'created' => false]; }
        g_tx($pdo, function () use ($pdo, $p, $church) {
            foreach ($p['open'] as [$cur, $label, $amt]) {
                $ex = g_query($pdo, 'SELECT id FROM finance_openings WHERE church_id = ? AND currency = ? AND label = ?', [$church, $cur, $label])->fetchColumn();
                if ($ex) { g_query($pdo, 'UPDATE finance_openings SET balance = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [$amt, (int) $ex]); }
                else { g_query($pdo, 'INSERT INTO finance_openings (church_id, currency, label, balance) VALUES (?,?,?,?)', [$church, $cur, $label, $amt]); }
            }
        });
        ua_audit($pdo, $U, 'tresorerie_opening', 'finance_openings', (string) $church, []);
        return ['status' => 200, 'created' => false, 'id' => $p['legacy'], 'k' => 'O'];
    }
    $cur = tr_find($pdo, $k, $church, $p['legacy']);
    tr_need($U, $k, $cur ? 'edit' : 'add', $p['d'] ?? []);
    if ($cur && isset(TR_ETYPE[$k])) {   // MAJ 01/12-C : protection de la modification
        tr_need($U, $k, 'edit', tr_json($cur['extra'] ?? null));   // droit aussi sur le département d'origine
        if ($k === 'Q' && empty($U['is_super']) && (string) ($cur['status'] ?? '') === 'Reçu' && ((string) $p['status'] !== 'Reçu' || abs((float) $cur['amount'] - (float) $p['amount']) > 0.001)) {
            tr_fail(409, 'Transfert déjà reçu : son montant et son statut ne peuvent plus être modifiés (réservé au Superadmin).');
        }
    }
    if ($dry) { return ['status' => $cur ? 200 : 201, 'dry_run' => true, 'created' => !$cur]; }
    try {
        g_tx($pdo, function () use ($pdo, $p, $k, $cur, $church, $U) {
            $id = $cur ? (int) $cur['id'] : 0;
            $q = static function (string $upd, array $ua, string $ins, array $ia) use ($pdo, $id) { if ($id) { g_query($pdo, $upd, array_merge($ua, [$id])); } else { g_query($pdo, $ins, $ia); } };
            $w = function () use ($pdo, $p, $k, $q, $church, $U) {
            if ($k === 'T') {
                $q('UPDATE finance_transfers SET direction=?, amount=?, currency=?, label=?, ref=?, status=?, extra=? WHERE id=?', [$p['dir'], $p['amount'], $p['cur'], $p['label'], $p['ref'], $p['status'], $p['json']],
                   'INSERT INTO finance_transfers (church_id, direction, amount, currency, label, ref, status, extra, legacy_id) VALUES (?,?,?,?,?,?,?,?,?)', [$church, $p['dir'], $p['amount'], $p['cur'], $p['label'], $p['ref'], $p['status'], $p['json'], $p['legacy']]);
            } elseif ($k === 'C') {
                $q('UPDATE fiscal_closings SET fiscal_year=?, closed_on=?, closed_by=? WHERE id=?', [$p['year'], $p['closed_on'], $p['closed_by']],
                   'INSERT INTO fiscal_closings (church_id, fiscal_year, closed_on, closed_by, legacy_id) VALUES (?,?,?,?,?)', [$church, $p['year'], $p['closed_on'], $p['closed_by'], $p['legacy']]);
            } elseif ($k === 'A') {
                $q('UPDATE treasury_archives SET record_type=?, ref_transfer=?, name=?, responsible=?, record_date=?, snapshot=? WHERE id=?', [$p['rtype'], $p['ref'], $p['name'], $p['resp'], $p['date'], $p['json']],
                   'INSERT INTO treasury_archives (church_id, record_type, ref_transfer, name, responsible, record_date, snapshot, legacy_id) VALUES (?,?,?,?,?,?,?,?)', [$church, $p['rtype'], $p['ref'], $p['name'], $p['resp'], $p['date'], $p['json'], $p['legacy']]);
            } elseif ($k === 'K') {
                $q('UPDATE finance_entries SET amount=?, currency=?, entry_date=?, label=?, extra=? WHERE id=?', [$p['amount'], $p['cur'], $p['date'], $p['label'], $p['json']],
                   "INSERT INTO finance_entries (church_id, entry_type, category, amount, currency, entry_date, created_by, label, source, status, extra, legacy_id) VALUES (?,'ENTREE','Camp meeting',?,?,?,?,?,'camp','VALIDE',?,?)", [$church, $p['amount'], $p['cur'], $p['date'], (int) $U['id'], $p['label'], $p['json'], $p['legacy']]);
            } elseif ($k === 'D') {
                $q('UPDATE development_activities SET title=?, budget=?, currency=?, extra=? WHERE id=?', [$p['title'], $p['amount'], $p['cur'], $p['json']],
                   'INSERT INTO development_activities (church_id, title, budget, currency, extra, legacy_id) VALUES (?,?,?,?,?,?)', [$church, $p['title'], $p['amount'], $p['cur'], $p['json'], $p['legacy']]);
            } elseif ($k === 'V') {
                $q('UPDATE development_transfers SET amount=?, currency=?, label=?, transfer_date=?, status=?, extra=? WHERE id=?', [$p['amount'], $p['cur'], $p['label'], $p['date'], $p['status'], $p['json']],
                   'INSERT INTO development_transfers (church_id, amount, currency, label, transfer_date, status, extra, legacy_id) VALUES (?,?,?,?,?,?,?,?)', [$church, $p['amount'], $p['cur'], $p['label'], $p['date'], $p['status'], $p['json'], $p['legacy']]);
            } elseif ($k === 'X') {
                $q('UPDATE sabbath_contributions SET amount=?, currency=?, contribution_date=?, extra=? WHERE id=?', [$p['amount'], $p['cur'], $p['date'], $p['json']],
                   'INSERT INTO sabbath_contributions (church_id, amount, currency, contribution_date, extra, legacy_id) VALUES (?,?,?,?,?,?)', [$church, $p['amount'], $p['cur'], $p['date'], $p['json'], $p['legacy']]);
            } elseif (isset(TR_ETYPE[$k])) {
                $q('UPDATE department_finance_entries SET label=?, amount=?, currency=?, entry_date=?, status=?, archived=?, extra=? WHERE id=?', [$p['label'], $p['amount'], $p['cur'], $p['date'], $p['status'], $p['archived'] ? 'true' : 'false', $p['json']],
                   'INSERT INTO department_finance_entries (church_id, entry_type, label, amount, currency, entry_date, status, archived, extra, legacy_id) VALUES (?,?,?,?,?,?,?,?,?,?)', [$church, $p['etype'], $p['label'], $p['amount'], $p['cur'], $p['date'], $p['status'], $p['archived'] ? 'true' : 'false', $p['json'], $p['legacy']]);
            } else {
                $q('UPDATE sabbath_transfers SET amount=?, currency=?, transfer_date=?, extra=? WHERE id=?', [$p['amount'], $p['cur'], $p['date'], $p['json']],
                   'INSERT INTO sabbath_transfers (church_id, amount, currency, transfer_date, extra, legacy_id) VALUES (?,?,?,?,?,?)', [$church, $p['amount'], $p['cur'], $p['date'], $p['json'], $p['legacy']]);
            }
            };
            soldes_guard($pdo, $church, soldes_debit_keys($k, tr_json($p['json']), (string) ($p['cur'] ?? '')), $w);
        });
        ua_audit($pdo, $U, $cur ? 'tresorerie_updated' : 'tresorerie_created', TR_TABLE[$k], $p['legacy'], []);
        return ['status' => $cur ? 200 : 201, 'created' => !$cur] + tr_out($k, tr_find($pdo, $k, $church, $p['legacy']));
    } catch (SoldeException $e) {
        g_security_log('overdraft_refused', 'u=' . (int) $U['id'] . ' ' . $k);
        return ['status' => 409, 'error' => $e->getMessage(), 'code' => 'solde_insuffisant'];
    } catch (PDOException $e) {
        if (str_starts_with((string) $e->getCode(), '23')) { g_security_log('tresorerie_conflict', 'u=' . (int) $U['id']); return ['status' => 409, 'error' => 'Conflit : identifiant ou année de clôture déjà utilisé(e).']; }
        throw $e;
    }
}

if ($method === 'GET') {
    $church = ua_church_scope($U, $_GET['church_id'] ?? null);
    if ($act === 'soldes') {
        if ($church === null) { g_fail(422, 'Indiquez l\'église (church_id).'); }
        $acc = ['caisse' => ['finance'], 'banque' => ['finance'], 'camp' => ['camp', 'finance'], 'developpement' => ['developpement'], 'ecole' => ['ecole']];
        $S = tr_soldes($pdo, $church); $out = [];
        foreach ($S as $dev => $m) { foreach ($m as $a => $v) { foreach ($acc[$a] as $mod) { if (ua_can($U, $mod, 'view')) { $out[$dev][$a] = $v; break; } } } }
        $X = tr_dep_soldes($pdo, $church); $dep = []; $ch = [];
        foreach ($X['dep'] as $k => $m) { if ($k !== 'biens' && ua_can_dep($U, 'depts', 'view', (string) $k)) { $dep[$k] = $m; } }
        if (ua_can($U, 'biens', 'view') && isset($X['dep']['biens'])) { $dep['biens'] = $X['dep']['biens']; }
        if (ua_can($U, 'chorale', 'view') || ua_can($U, 'musique', 'view')) { $ch = $X['chor']; }
        $dfin = [];
        foreach ($X['depfin'] as $k => $m) { if ($k !== 'biens' && ua_can_dep($U, 'depts', 'view', (string) $k)) { $dfin[$k] = $m; } }
        if (ua_can($U, 'biens', 'view') && isset($X['depfin']['biens'])) { $dfin['biens'] = $X['depfin']['biens']; }
        if (!$out && !$dep && !$ch) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' tresorerie.soldes'); tr_fail(403, 'Accès refusé : aucun droit de consultation des comptes.'); }
        g_json(200, ['ok' => true, 'church_id' => $church, 'calcule_par' => 'serveur', 'soldes' => $out, 'departements' => $dep, 'chorales' => $ch, 'caisses_dep' => $dfin]);
    }
    $kinds = [];
    foreach (TR_TABLE as $k => $t) { if (ua_can($U, TR_MOD[$k], 'view') || (in_array($k, ['P', 'Q', 'R', 'W'], true) && (ua_can($U, 'biens', 'view') || ua_any_dep($U, 'view'))) || (in_array($k, ['F', 'G', 'H'], true) && ua_can($U, 'musique', 'view'))) { $kinds[] = $k; } }
    if (fl_check($pdo, $U, 'finance', 'view')) { $kinds = array_values(array_filter($kinds, static fn ($k) => TR_MOD[$k] !== 'finance')); }
    if (!$kinds) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' tresorerie.view'); tr_fail(403, 'Accès refusé : aucun droit de consultation.'); }
    if ($act === 'count') { $n = []; foreach ($kinds as $k) { $n[$k] = count(array_filter(tr_rows($pdo, $k, $church), static fn ($r) => tr_voit($U, $k, $r))); } g_json(200, ['ok' => true, 'count' => $n]); }
    if ($act === 'list') {
        $out = [];
        foreach ($kinds as $k) { foreach (tr_rows($pdo, $k, $church) as $r) { if (!tr_voit($U, $k, $r)) { continue; } $out[] = tr_out($k, $r); } }
        if ($church !== null && ua_can($U, 'finance', 'view')) {
            $o = ['ro' => [], 'rc' => []];
            foreach (g_query($pdo, 'SELECT currency, label, balance FROM finance_openings WHERE church_id = ?', [$church])->fetchAll() as $r) { $o[$r['label'] === 'camp' ? 'rc' : 'ro'][$r['currency']] = (float) $r['balance']; }
            if ($o['ro'] || $o['rc']) { $out[] = ['id' => 'ouverture', 'k' => 'O', 'sid' => 0, 'v' => '', 'data' => ['id' => 'ouverture'] + $o]; }
        }
        g_json(200, ['ok' => true, 'church_id' => $church, 'count' => count($out), 'enregistrements' => $out]);
    }
    g_fail(404, 'Action inconnue.');
}

$in = g_input(2000000);
$church = ua_church_write($pdo, $U, $in['church_id'] ?? null);
if ($church === null) { g_fail(422, 'Choisissez d\'abord l\'église concernée : un compte global doit indiquer l\'église de l\'enregistrement (church_id).'); }
if ($act === 'save') {
    $rec = $in['record'] ?? null;
    if (!is_array($rec)) { g_fail(422, 'record requis.'); }
    $r = tr_save($pdo, $U, $church, $rec);
    $st = (int) $r['status']; unset($r['status']);
    g_json($st, ($st < 300 ? ['ok' => true] : ['ok' => false]) + $r);
}
if ($act === 'delete') {
    $id = (string) ($in['id'] ?? '');
    $k = ['k_' => 'K', 'd_' => 'D', 'x_' => 'X', 'p_' => 'P', 'r_' => 'R', 'f_' => 'F', 'g_' => 'G', 'w_' => 'W'][substr($id, 0, 2)] ?? null;
    if ($k === null) { g_fail(422, 'Ce type d\'enregistrement ne peut pas être supprimé (écriture comptable).'); }
    $cur = tr_find($pdo, $k, $church, $id);
    if (!$cur) { g_fail(404, 'Enregistrement introuvable.'); }
    if (!empty($U['is_super'])) { tr_need($U, $k, 'delete', tr_json($cur['extra'] ?? null)); }
    ua_delete_gate($pdo, $U, 'tresorerie', $id);   // MAJ 08/12-SEC : suppression = superadmin, ou admin sur ORDRE du superadmin
    try { g_tx($pdo, function () use ($pdo, $U, $church, $cur, $k) {
    soldes_guard($pdo, $church, array_keys(soldes_flat($pdo, $church)), function () use ($pdo, $U, $church, $cur, $k) {
        g_query($pdo, 'INSERT INTO data_trash (entity, entity_id, church_id, payload, deleted_by) VALUES (?,?,?,?,?)', ['tresorerie', (string) $cur['legacy_id'], $church, json_encode(tr_out($k, $cur), JSON_UNESCAPED_UNICODE), (int) $U['id']]);
        g_query($pdo, 'DELETE FROM ' . TR_TABLE[$k] . ' WHERE id = ?', [(int) $cur['id']]);
        ua_audit($pdo, $U, 'tresorerie_deleted', TR_TABLE[$k], (string) $cur['legacy_id'], []);
    });
    }); } catch (SoldeException $e) { g_fail(409, 'Suppression refusée : ' . lcfirst($e->getMessage())); }
    g_json(200, ['ok' => true]);
}
if ($act === 'import') {
    $recs = $in['records'] ?? null;
    if (!is_array($recs) || !array_is_list($recs)) { g_fail(422, 'records requis (liste).'); }
    if (count($recs) > TR_MAX_BATCH) { g_fail(413, 'Trop d\'enregistrements (maximum ' . TR_MAX_BATCH . ' par envoi).'); }
    $dry = !empty($in['dry_run']);
    $res = []; $c = 0; $u = 0; $x = 0;
    foreach ($recs as $i => $rec) {
        $id = is_array($rec) ? (string) ($rec['id'] ?? '') : '';
        try {
            if (!is_array($rec)) { tr_fail(422, 'Ligne invalide.'); }
            $r = tr_save($pdo, $U, $church, $rec, $dry);
            $st = (int) $r['status'];
            if ($st >= 300) { $x++; $res[] = ['i' => $i, 'id' => $id, 'status' => $st, 'error' => $r['error'] ?? 'Refusé']; continue; }
            if (!empty($r['created'])) { $c++; } else { $u++; }
            $res[] = ['i' => $i, 'id' => $id, 'status' => $st];
        } catch (TrError $e) { $x++; $res[] = ['i' => $i, 'id' => $id, 'status' => $e->getCode() ?: 422, 'error' => $e->getMessage()]; }
    }
    if (!$dry) { ua_audit($pdo, $U, 'tresorerie_import', 'finance_transfers', null, ['crees' => $c, 'mis_a_jour' => $u, 'refuses' => $x]); }
    g_json(200, ['ok' => true, 'dry_run' => $dry, 'crees' => $c, 'mis_a_jour' => $u, 'refuses' => $x, 'resultats' => $res]);
}
g_fail(404, 'Action inconnue.');
