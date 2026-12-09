<?php
declare(strict_types=1);

/**
 * GEGISS — API Rapports fédération / Union (droits contrôlés CÔTÉ SERVEUR)
 *   GET /api/rapports.php?section=tresorier|secretaire|donateurs|baptises|comparaison|presidents|general
 *       [&from=AAAA-MM-JJ&to=AAAA-MM-JJ&federation_id=&district_id=&church_id=&currency=USD|CDF|EUR&category=dime|offrande|autre]
 * Entêtes : Authorization: Bearer <API_TOKEN>  +  X-Fed-Token: <jeton de /api/fed_auth.php>
 *
 * Règles : trésorier = finances seulement ; secrétaire = administration/statistiques seulement ;
 * président = les deux ; compte UCO = toutes les fédérations de son Union ; jamais d'église hors périmètre.
 * Les devises ne sont jamais additionnées. Une donnée absente n'est jamais présentée comme 0 (valeur null).
 */
require __DIR__ . '/_init.php';
require_once __DIR__ . '/../../config/fedauth.php';

g_boot(['GET']);
g_require_auth();
$pdo  = g_db();
$acct = fed_account($pdo);
// Réceptionniste, archiviste, secrétaire de direction, responsable départemental : aucun rapport général / statistique / finance
require_once __DIR__ . '/../../config/courrier.php';
$crx = g_query($pdo, 'SELECT courrier_role, superior_id, department FROM federation_accounts WHERE id = ?', [(int) $acct['id']])->fetch() ?: [];
$crr = strtoupper((string) ($crx['courrier_role'] ?? '')) ?: cr_function_role((string) ($acct['fed_role'] ?? ''));
if (cr_courrier_only(['crole' => $crr, 'superior_id' => $crx['superior_id'] ?? null, 'is_dept' => $crr === 'ASSISTANT' && empty($crx['superior_id']) && trim((string) ($crx['department'] ?? '')) !== ''])) {
    g_security_log('rapport_denied_courrier_only', 'acct=' . (int) $acct['id']);
    g_fail(403, 'Accès refusé : ce compte n\'a accès qu\'au circuit de courrier.');
}
$isDept = $crr === 'ASSISTANT' && empty($crx['superior_id']) && trim((string) ($crx['department'] ?? '')) !== '';

$section = (string) ($_GET['section'] ?? '');
if ($section === 'perimetre') {   // liste des fédérations / districts / églises accessibles (aucun droit de rapport requis)
    $f = fed_scope_federations($pdo, $acct);
    if (!$f) { g_fail(403, 'Aucune fédération rattachée à ce compte.'); }
    $rows = g_query($pdo, 'SELECT c.id, c.nom, d.id AS district_id, d.nom AS district, f.id AS federation_id, f.nom AS federation
        FROM churches c JOIN districts d ON d.id = c.district_id JOIN federations f ON f.id = d.federation_id
        WHERE f.id IN (' . implode(',', array_fill(0, count($f), '?')) . ') ORDER BY f.nom, d.nom, c.nom', $f)->fetchAll();
    $rights = array_keys(array_filter($acct['rights']));
    g_json(200, ['ok' => true, 'compte' => ['nom' => $acct['full_name'], 'role' => $acct['fed_role'], 'federation' => $acct['fed_code']], 'droits' => $rights, 'eglises' => $rows]);
}
$need = [
    'tresorier'   => ['rap_tresorier'],
    'secretaire'  => ['rap_secretaire'],
    'donateurs'   => ['rap_donateurs', 'rap_tresorier'],
    'baptises'    => ['rap_baptises', 'rap_secretaire'],
    'comparaison' => ['rap_comparaison'],
    'presidents'  => ['rap_presidents'],
    'general'     => ['rap_generer'],
];
if (!isset($need[$section])) {
    g_fail(422, 'Paramètre « section » invalide.');
}
if ($isDept && in_array($section, ['tresorier', 'donateurs', 'comparaison', 'general', 'presidents'], true)) {   // responsable départemental : jamais de finances ni de vue d'ensemble
    g_security_log('rapport_denied_dept', 'acct=' . (int) $acct['id'] . ' section=' . $section);
    g_fail(403, 'Accès refusé : section financière ou générale non autorisée pour un responsable départemental.');
}
fed_require($acct, ...$need[$section]);
$finOk = fed_can($acct, 'rap_tresorier');
$admOk = fed_can($acct, 'rap_secretaire');
if ($section === 'general' && !$finOk && !$admOk) {
    fed_require($acct, 'rap_tresorier'); // refus journalisé
}
if ($section === 'comparaison' && !$finOk && !$admOk) {
    fed_require($acct, 'rap_tresorier');
}
if ($section === 'presidents' && strtoupper((string) $acct['fed_code']) !== 'UCO') {
    g_security_log('rapport_denied', 'presidents_non_uco acct=' . (int) $acct['id']);
    g_fail(403, 'Réservé au président de l\'Union.');
}

/* ───── Périmètre (jamais d'église hors des fédérations autorisées) ───── */
$allowedFeds = fed_scope_federations($pdo, $acct);
if (!$allowedFeds) {
    g_fail(403, 'Aucune fédération rattachée à ce compte.');
}
$feds = $allowedFeds;
if (isset($_GET['federation_id']) && $_GET['federation_id'] !== '') {
    $f = g_int($_GET['federation_id'], 'federation_id');
    if (!in_array($f, $allowedFeds, true)) {
        g_security_log('scope_denied', 'federation=' . $f . ' acct=' . (int) $acct['id']);
        g_fail(403, 'Fédération hors de votre périmètre.');
    }
    $feds = [$f];
}
$in = implode(',', array_fill(0, count($feds), '?'));
$cond = ["d.federation_id IN ($in)"];
$args = $feds;
if (isset($_GET['district_id']) && $_GET['district_id'] !== '') {
    $cond[] = 'd.id = ?'; $args[] = g_int($_GET['district_id'], 'district_id');
}
if (isset($_GET['church_id']) && $_GET['church_id'] !== '') {
    $cond[] = 'c.id = ?'; $args[] = g_int($_GET['church_id'], 'church_id');
}
$churchRows = g_query($pdo, 'SELECT c.id, c.nom, c.pasteur_principal AS pasteur, d.id AS district_id, d.nom AS district, f.id AS federation_id, f.nom AS federation
    FROM churches c JOIN districts d ON d.id = c.district_id JOIN federations f ON f.id = d.federation_id
    WHERE ' . implode(' AND ', $cond) . ' ORDER BY f.nom, d.nom, c.nom', $args)->fetchAll();
if ((isset($_GET['church_id']) && $_GET['church_id'] !== '' || isset($_GET['district_id']) && $_GET['district_id'] !== '') && !$churchRows) {
    g_security_log('scope_denied', 'church_or_district acct=' . (int) $acct['id']);
    g_fail(403, 'Église ou district hors de votre périmètre.');
}
$ids = array_map(fn($r) => (int) $r['id'], $churchRows);
$byId = [];
foreach ($churchRows as $r) { $byId[(int) $r['id']] = $r; }
$cin = $ids ? implode(',', array_fill(0, count($ids), '?')) : 'NULL';

/* ───── Période, devise, catégorie ───── */
$year = (int) gmdate('Y');
$from = isset($_GET['from']) && $_GET['from'] !== '' ? g_date($_GET['from'], 'from') : "$year-01-01";
$to   = isset($_GET['to'])   && $_GET['to']   !== '' ? g_date($_GET['to'], 'to')     : "$year-12-31";
if ($from > $to) { g_fail(422, 'Période invalide : « from » doit précéder « to ».'); }
$cur = null;
if (isset($_GET['currency']) && $_GET['currency'] !== '') {
    $cur = strtoupper((string) $_GET['currency']);
    if (!in_array($cur, GEGISS_CURRENCIES, true)) { g_fail(422, 'Devise invalide.'); }
}
$cat = null;
if (isset($_GET['category']) && $_GET['category'] !== '') {
    $cat = strtolower((string) $_GET['category']);
    if (!in_array($cat, ['dime', 'offrande', 'autre'], true)) { g_fail(422, 'Catégorie invalide.'); }
}
$shift = fn(string $d) => gmdate('Y-m-d', strtotime($d . ' -1 year'));

function rp_bucket(string $category): string
{
    $c = mb_strtolower(trim($category), 'UTF-8');
    $c = strtr($c, ['î' => 'i', 'é' => 'e']);
    return str_starts_with($c, 'dime') ? 'dime' : (str_starts_with($c, 'offrande') ? 'offrande' : 'autre');
}

/** Finances d'une fenêtre : totaux par devise (jamais additionnées), par église, donateurs distincts. */
function rp_finance(PDO $pdo, string $cin, array $ids, string $from, string $to, ?string $cur, ?string $cat): array
{
    $out = ['par_devise' => [], 'par_eglise' => [], 'sorties_en_attente' => [], 'donateurs' => ['dime' => 0, 'offrande' => 0]];
    if (!$ids) { return $out; }
    $rows = g_query($pdo, "SELECT church_id, entry_type, category, currency, amount, status, donor_id FROM finance_entries
        WHERE church_id IN ($cin) AND entry_date BETWEEN ? AND ?" . ($cur ? ' AND currency = ?' : ''),
        array_merge($ids, [$from, $to], $cur ? [$cur] : []))->fetchAll();
    $don = ['dime' => [], 'offrande' => []];
    foreach ($rows as $r) {
        $b = rp_bucket((string) $r['category']);
        if ($r['entry_type'] === 'ENTREE' && $cat && $b !== $cat) { continue; }
        $cu = (string) $r['currency'];
        $ok = strtoupper((string) $r['status']) === 'VALIDE';
        if ($r['entry_type'] === 'SORTIE' && !$ok) {
            $out['sorties_en_attente'][$cu] = round(($out['sorties_en_attente'][$cu] ?? 0) + (float) $r['amount'], 2);
            continue;
        }
        $k = $r['entry_type'] === 'SORTIE' ? 'sorties' : $b;
        $out['par_devise'][$cu][$k] = round(($out['par_devise'][$cu][$k] ?? 0) + (float) $r['amount'], 2);
        $cid = (int) $r['church_id'];
        $out['par_eglise'][$cid][$cu][$k] = round(($out['par_eglise'][$cid][$cu][$k] ?? 0) + (float) $r['amount'], 2);
        if ($r['entry_type'] === 'ENTREE' && $r['donor_id'] && isset($don[$b])) { $don[$b][(int) $r['donor_id']] = 1; }
    }
    foreach ($out['par_devise'] as $cu => &$v) {
        $e = ($v['dime'] ?? 0) + ($v['offrande'] ?? 0) + ($v['autre'] ?? 0);
        $v['entrees'] = round($e, 2);
        $v['solde']   = round($e - ($v['sorties'] ?? 0), 2);
    }
    unset($v);
    $out['donateurs'] = ['dime' => count($don['dime']), 'offrande' => count($don['offrande'])];
    return $out;
}

function rp_members(PDO $pdo, string $cin, array $ids, array $byId, string $from, string $to): array
{
    $o = ['effectif' => null, 'par_eglise' => [], 'hommes' => 0, 'femmes' => 0, 'enfants' => 0, 'admissions' => 0, 'transferts' => 0, 'departs' => 0];
    if (!$ids) { return $o; }
    $rows = g_query($pdo, "SELECT church_id, gender, status, category, joined_at, is_baptised FROM members WHERE church_id IN ($cin)", $ids)->fetchAll();
    $o['effectif'] = 0;
    foreach ($rows as $m) {
        $o['effectif']++;
        $cid = (int) $m['church_id'];
        $o['par_eglise'][$cid] = ($o['par_eglise'][$cid] ?? 0) + 1;
        $cat = mb_strtolower((string) $m['category'], 'UTF-8');
        if ($cat === 'enfants') { $o['enfants']++; } elseif ($cat === 'femmes' || ($cat === '' && strtoupper((string) $m['gender']) === 'F')) { $o['femmes']++; } else { $o['hommes']++; }
        if ($m['joined_at'] && $m['joined_at'] >= $from && $m['joined_at'] <= $to) { $o['admissions']++; }
        $st = (string) $m['status'];
        if (in_array($st, ['Transféré', 'Transfert demandé'], true)) { $o['transferts']++; }
        if (in_array($st, ['Radié', 'Inactif', 'Censuré'], true)) { $o['departs']++; }
    }
    return $o;
}

/** Baptisés : uniquement le registre des baptêmes (table baptisms), une personne = une fois, église = lieu du baptême. */
function rp_baptises(PDO $pdo, string $cin, array $ids, array $byId, string $from, string $to, string $pf, string $pt): array
{
    $o = ['total' => 0, 'nouveaux' => 0, 'precedent' => 0, 'par_eglise' => [], 'par_district' => [], 'par_federation' => []];
    if (!$ids) { return $o; }
    $rows = g_query($pdo, "SELECT church_id, full_name, baptism_date FROM baptisms WHERE church_id IN ($cin) AND (baptism_date IS NULL OR baptism_date <= ?)", array_merge($ids, [$to]))->fetchAll();
    $seen = [];
    foreach ($rows as $r) {
        $k = mb_strtolower(trim((string) $r['full_name']), 'UTF-8');
        if (!isset($seen[$k]) || ($r['baptism_date'] && (!$seen[$k]['d'] || $r['baptism_date'] < $seen[$k]['d']))) {
            $seen[$k] = ['c' => (int) $r['church_id'], 'd' => (string) $r['baptism_date']];
        }
    }
    foreach ($seen as $s) {
        $c = $byId[$s['c']] ?? null;
        if (!$c) { continue; }
        $new = $s['d'] !== '' && $s['d'] >= $from && $s['d'] <= $to;
        $o['total']++;
        if ($new) { $o['nouveaux']++; }
        if ($s['d'] !== '' && $s['d'] >= $pf && $s['d'] <= $pt) { $o['precedent']++; }
        foreach ([['par_eglise', $c['id'], $c['nom']], ['par_district', $c['district_id'], $c['district']], ['par_federation', $c['federation_id'], $c['federation']]] as [$key, $id, $nom]) {
            $o[$key][(int) $id]['nom'] = $nom;
            $o[$key][(int) $id]['total'] = ($o[$key][(int) $id]['total'] ?? 0) + 1;
            $o[$key][(int) $id]['nouveaux'] = ($o[$key][(int) $id]['nouveaux'] ?? 0) + ($new ? 1 : 0);
        }
    }
    foreach (['par_eglise', 'par_district', 'par_federation'] as $k) { $o[$k] = array_values($o[$k]); }
    return $o;
}

$pf = $shift($from); $pt = $shift($to);
$resp = ['ok' => true, 'section' => $section, 'compte' => ['nom' => $acct['full_name'], 'role' => $acct['fed_role']],
    'periode' => ['from' => $from, 'to' => $to], 'perimetre' => ['eglises' => count($ids), 'federations' => count($feds)]];

$wantFin = in_array($section, ['tresorier', 'donateurs', 'general', 'comparaison'], true) && $finOk;
$wantAdm = in_array($section, ['secretaire', 'baptises', 'general', 'comparaison'], true) && $admOk;

if ($wantFin) {
    $resp['finance'] = rp_finance($pdo, $cin, $ids, $from, $to, $cur, $cat);
    $resp['finance']['par_eglise'] = array_map(fn($cid, $v) => ['eglise' => $byId[$cid]['nom'] ?? $cid, 'district' => $byId[$cid]['district'] ?? null, 'montants' => $v], array_keys($resp['finance']['par_eglise']), $resp['finance']['par_eglise']);
    $transmis = array_map(fn($x) => $x['eglise'], $resp['finance']['par_eglise']);
    $resp['eglises_sans_donnee'] = array_values(array_diff(array_map(fn($r) => $r['nom'], $churchRows), $transmis));
}
if ($wantAdm) {
    $mem = rp_members($pdo, $cin, $ids, $byId, $from, $to);
    $mem['par_eglise'] = array_map(fn($cid, $n) => ['eglise' => $byId[$cid]['nom'] ?? $cid, 'membres' => $n], array_keys($mem['par_eglise']), $mem['par_eglise']);
    $resp['administration'] = $mem;
    $resp['baptises'] = rp_baptises($pdo, $cin, $ids, $byId, $from, $to, $pf, $pt);
    $resp['nb_districts'] = count(array_unique(array_map(fn($r) => $r['district_id'], $churchRows)));
}
if ($section === 'donateurs' && $wantFin) {
    $rows = g_query($pdo, "SELECT m.full_name, c.nom AS eglise, d.nom AS district, t.currency, t.category, SUM(t.amount) AS total
        FROM finance_entries t JOIN members m ON m.id = t.donor_id JOIN churches c ON c.id = t.church_id JOIN districts d ON d.id = c.district_id
        WHERE t.church_id IN ($cin) AND t.entry_type = 'ENTREE' AND t.entry_date BETWEEN ? AND ?" . ($cur ? ' AND t.currency = ?' : '') . '
        GROUP BY m.id, m.full_name, c.nom, d.nom, t.currency, t.category ORDER BY t.currency, total DESC',
        array_merge($ids, [$from, $to], $cur ? [$cur] : []))->fetchAll();
    $agg = [];
    foreach ($rows as $r) {
        $b = rp_bucket((string) $r['category']);
        if ($b === 'autre') { continue; }
        $k = $r['full_name'] . '|' . $r['eglise'] . '|' . $r['currency'];
        $agg[$k] ??= ['membre' => $r['full_name'], 'eglise' => $r['eglise'], 'district' => $r['district'], 'devise' => $r['currency'], 'dimes' => 0.0, 'offrandes' => 0.0, 'periode' => "$from → $to"];
        $agg[$k][$b === 'dime' ? 'dimes' : 'offrandes'] += (float) $r['total'];
    }
    $list = array_values($agg);
    $resp['donateurs'] = $list;
    $top = [];
    foreach (['dimes', 'offrandes'] as $f) {
        foreach (array_unique(array_column($list, 'devise')) as $d) {
            $l = array_filter($list, fn($x) => $x['devise'] === $d && $x[$f] > 0);
            usort($l, fn($a, $b) => $b[$f] <=> $a[$f]);
            $top[$f][$d] = array_map(fn($x) => ['membre' => $x['membre'], 'eglise' => $x['eglise'], 'montant' => round($x[$f], 2)], array_slice($l, 0, 3));
        }
    }
    $resp['top3'] = $top;
}
if ($section === 'comparaison') {
    $resp['periode_precedente'] = ['from' => $pf, 'to' => $pt];
    if ($wantFin) { $resp['finance_precedente'] = rp_finance($pdo, $cin, $ids, $pf, $pt, $cur, $cat); unset($resp['finance_precedente']['par_eglise']); unset($resp['finance']['par_eglise']); }
    if ($wantAdm) { $resp['baptises_precedent'] = $resp['baptises']['precedent']; }
    $resp['formule'] = 'Évolution (%) = (année 2 − année 1) ÷ année 1 × 100 ; base nulle ⇒ non calculable (null).';
}
if ($section === 'presidents') {
    $rows = g_query($pdo, "SELECT f.id AS federation_id, f.nom AS federation, a.full_name, a.fed_role, a.is_blocked FROM federations f
        LEFT JOIN federation_accounts a ON a.federation_id = f.id WHERE f.id IN (" . implode(',', array_fill(0, count($allowedFeds), '?')) . ') ORDER BY f.nom', $allowedFeds)->fetchAll();
    $resp['presidents'] = array_values(array_filter($rows, fn($r) => $r['full_name'] === null || preg_match('/pr[ée]sident/iu', (string) $r['fed_role'])));
}
g_json(200, $resp);
