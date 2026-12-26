<?php
declare(strict_types=1);

/**
 * GEGISS V1.89/V1.90 — Calcul des soldes par le SERVEUR (caisse, banque, camp, développement, école, comptes de départements/biens, caisses de chorales)
 * et contrôle de découvert. Partagé par api/tresorerie.php et api/finances.php. Aucune écriture ici hors de la transaction de l'appelant.
 */
final class SoldeException extends RuntimeException {}

function tr_json($v): array { if (is_array($v)) { return $v; } $d = is_string($v) ? json_decode($v, true) : null; return is_array($d) ? $d : []; }

const TR_TABLE = ['T' => 'finance_transfers', 'C' => 'fiscal_closings', 'A' => 'treasury_archives', 'K' => 'finance_entries', 'D' => 'development_activities', 'V' => 'development_transfers', 'X' => 'sabbath_contributions', 'Y' => 'sabbath_transfers',
    'P' => 'department_finance_entries', 'Q' => 'department_finance_entries', 'R' => 'department_finance_entries', 'F' => 'department_finance_entries', 'G' => 'department_finance_entries', 'H' => 'department_finance_entries', 'W' => 'department_finance_entries'];
/** Type d'écriture (ENTREE/SORTIE/TRANSFERT, contrainte de la table) ; le type d'enregistrement se reconnaît au préfixe de l'identifiant d'origine. */
const TR_ETYPE = ['P' => 'ENTREE', 'Q' => 'TRANSFERT', 'R' => 'ENTREE', 'F' => 'ENTREE', 'G' => 'ENTREE', 'H' => 'TRANSFERT', 'W' => 'ENTREE'];
const TR_PFX = ['P' => 'p_', 'Q' => 'q_', 'R' => 'r_', 'F' => 'f_', 'G' => 'g_', 'H' => 'h_', 'W' => 'w_'];

/** Lit tous les enregistrements d'un type pour une église (ou toutes). */
function tr_rows(PDO $pdo, string $k, ?int $church): array
{
    $w = $church === null ? '' : ' AND church_id = ' . (int) $church;
    $extra = '';
    if ($k === 'K') { $extra = " AND entry_type='ENTREE' AND legacy_id LIKE 'k\\_%'"; }
    elseif (isset(TR_PFX[$k])) { $extra = " AND legacy_id LIKE '" . TR_PFX[$k][0] . "\\_%'"; }
    return g_query($pdo, 'SELECT * FROM ' . TR_TABLE[$k] . ' WHERE 1=1' . $w . $extra . ' ORDER BY id')->fetchAll();
}

/** Nom normalisé (minuscules, sans accents ni espaces multiples) pour rapprocher chorales et départements. */
function tr_nz($v): string
{
    $s = mb_strtolower(trim((string) $v));
    $s = strtr($s, ['à' => 'a', 'â' => 'a', 'ä' => 'a', 'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e', 'î' => 'i', 'ï' => 'i', 'ô' => 'o', 'ö' => 'o', 'ù' => 'u', 'û' => 'u', 'ü' => 'u', 'ç' => 'c', 'œ' => 'oe']);
    return preg_replace('/\s+/', ' ', $s) ?? $s;
}

/**
 * Comptes des départements/biens (entrées − transferts, par clé et devise) et caisses des chorales
 * (contributions + recettes + entrées de séance − sorties payées − sorties de finance non rejetées − transferts), comme l'écran.
 */
function tr_dep_soldes(PDO $pdo, int $church): array
{
    $dep = []; $chor = []; $wf = [];
    foreach (tr_rows($pdo, 'W', $church) as $r) { $d = tr_json($r['extra']); $k = (string) ($d['dep'] ?? ''); if ($k !== '') { $sg = ($d['s'] ?? '') === 'S' ? -1 : 1; if ($sg < 0 && ($d['st'] ?? '') !== '' && ($d['st'] ?? '') !== 'Payée') { continue; } $wf[$k][(string) $r['currency']] = round(($wf[$k][(string) $r['currency']] ?? 0) + $sg * (float) $r['amount'], 2); } }
    foreach (tr_rows($pdo, 'P', $church) as $r) { $d = tr_json($r['extra']); $k = (string) ($d['dep'] ?? ''); if ($k !== '') { $dep[$k][(string) $r['currency']] = round(($dep[$k][(string) $r['currency']] ?? 0) + (float) $r['amount'], 2); } }
    foreach (tr_rows($pdo, 'Q', $church) as $r) { $d = tr_json($r['extra']); $k = (string) ($d['dep'] ?? ''); if ($k !== '') { $dep[$k][(string) $r['currency']] = round(($dep[$k][(string) $r['currency']] ?? 0) - (float) $r['amount'], 2); } }
    $addc = static function (string $n, string $cur, float $m) use (&$chor) { if ($n !== '') { $chor[$n][$cur] = round(($chor[$n][$cur] ?? 0) + $m, 2); } };
    foreach (tr_rows($pdo, 'G', $church) as $r) { $d = tr_json($r['extra']); $addc(tr_nz($d['chorale'] ?? ''), (string) $r['currency'], (float) $r['amount']); }
    foreach (tr_rows($pdo, 'F', $church) as $r) {
        $d = tr_json($r['extra']); $n = tr_nz($d['__chor'] ?? '');
        if (($d['s'] ?? '') === 'E') { $addc($n, (string) $r['currency'], (float) $r['amount']); }
        elseif (($d['s'] ?? '') === 'S' && ($d['st'] ?? '') === 'Payée') { $addc($n, (string) $r['currency'], -(float) $r['amount']); }
    }
    foreach (tr_rows($pdo, 'H', $church) as $r) { $d = tr_json($r['extra']); if (empty($d['annule'])) { $addc(tr_nz($d['chorale'] ?? ''), (string) $r['currency'], -(float) $r['amount']); } }
    foreach (g_query($pdo, 'SELECT entry_type, currency, amount, extra FROM finance_entries WHERE church_id = ?', [$church])->fetchAll() as $r) {
        $d = tr_json($r['extra']);
        if ($r['entry_type'] === 'ENTREE') { $addc(tr_nz($d['dept'] ?? ($d['departement'] ?? '')), (string) $r['currency'], (float) $r['amount']); }
        elseif (!preg_match('/rejet|refus|annul/iu', (string) ($d['st'] ?? ''))) { $addc(tr_nz($d['dept'] ?? ($d['bdept'] ?? '')), (string) $r['currency'], -(float) $r['amount']); }
    }
    return ['dep' => $dep, 'chor' => $chor, 'depfin' => $wf];
}

/** Tous les soldes à plat : « c|USD|caisse », « d|<département>|USD », « h|<chorale>|USD ». */
function soldes_flat(PDO $pdo, int $church): array
{
    $o = [];
    foreach (tr_soldes($pdo, $church) as $dev => $m) { foreach ($m as $a => $v) { $o["c|$dev|$a"] = (float) $v; } }
    $x = tr_dep_soldes($pdo, $church);
    foreach ($x['dep'] as $k => $m) { foreach ($m as $dev => $v) { $o["d|$k|$dev"] = (float) $v; } }
    foreach ($x['chor'] as $k => $m) { foreach ($m as $dev => $v) { $o["h|$k|$dev"] = (float) $v; } }
    foreach ($x['depfin'] as $k => $m) { foreach ($m as $dev => $v) { $o["w|$k|$dev"] = (float) $v; } }
    return $o;
}

/** Comptes débités par un enregistrement (pour le contrôle de découvert). */
function soldes_debit_keys(string $k, array $d, string $dev): array
{
    $dev = strtoupper($dev);
    switch ($k) {
        case 'T': if (!empty($d['src']) && !empty($d['dst']) && !in_array($d['type'] ?? '', ['developpement', 'ecole'], true)) { return ["c|$dev|" . $d['src']]; } return [];
        case 'V': case 'Y': return !empty($d['src']) ? ["c|$dev|" . $d['src']] : [];
        case 'W': return (($d['s'] ?? '') === 'S' && !empty($d['dep']) && (($d['st'] ?? '') === '' || ($d['st'] ?? '') === 'Payée')) ? ["w|" . $d['dep'] . "|$dev"] : [];
        case 'Q': return !empty($d['dep']) ? ["d|" . $d['dep'] . "|$dev"] : [];
        case 'H': return empty($d['annule']) && !empty($d['chorale']) ? ['h|' . tr_nz($d['chorale']) . "|$dev"] : [];
        case 'F': return (($d['s'] ?? '') === 'S' && ($d['st'] ?? '') === 'Payée' && !empty($d['__chor'])) ? ['h|' . tr_nz($d['__chor']) . "|$dev"] : [];
        case 'S': return (($d['st'] ?? '') === 'Archivée') ? ["c|$dev|" . (strtolower((string) ($d['src'] ?? '')) ?: 'caisse')] : [];
    }
    return [];
}

/**
 * Contrôle de découvert : exécute l'écriture $write, puis refuse (exception, donc annulation de la transaction de l'appelant)
 * si un compte débité devient négatif ET plus bas qu'avant. Un compte déjà négatif ne peut donc plus être débité davantage.
 */
function soldes_guard(PDO $pdo, int $church, array $keys, callable $write): void
{
    if (!$keys) { $write(); return; }
    $before = soldes_flat($pdo, $church);
    $write();
    $after = soldes_flat($pdo, $church);
    foreach ($keys as $key) {
        $b = $before[$key] ?? 0.0; $a = $after[$key] ?? 0.0;
        if ($a < -0.004 && $a < $b - 0.004) {
            [$t, $n, $x] = array_pad(explode('|', $key), 3, '');
            $lib = $t === 'c' ? ('compte ' . $x . ' (' . $n . ')') : ($t === 'w' ? ('caisse du département « ' . $n . ' » (' . $x . ')') : ($t === 'd' ? ('compte du département « ' . $n . ' » (' . $x . ')') : ('caisse de la chorale « ' . $n . ' » (' . $x . ')')));
            throw new SoldeException('Solde insuffisant : le ' . $lib . ' passerait à ' . number_format($a, 2, '.', ' ') . ' (disponible avant : ' . number_format($b, 2, '.', ' ') . ').', 409);
        }
    }
}

/**
 * Soldes calculés par le SERVEUR, par église, devise et compte (caisse, banque, camp, developpement, ecole).
 * Mêmes règles que l'écran : ouverture (caisse/camp) + entrées par compte + camp + activités Développement + cotisations École
 * − sorties « Archivée » par compte ± transferts (source → destination) ; les copies miroir (type developpement / ecole) ne sont pas comptées deux fois.
 * Les entrées, camp et sorties dont la date est antérieure ou égale à la dernière clôture annuelle sont exclues : elles sont déjà dans le solde d'ouverture.
 */
function tr_soldes(PDO $pdo, int $church): array
{
    $S = [];
    $add = static function (string $dev, string $acc, float $m) use (&$S) { $S[$dev][$acc] = round(($S[$dev][$acc] ?? 0) + $m, 2); };
    foreach (GEGISS_CURRENCIES as $c) { foreach (['caisse', 'banque', 'camp', 'developpement', 'ecole'] as $a) { $S[$c][$a] = 0.0; } }
    $cut = g_query($pdo, 'SELECT MAX(fiscal_year) FROM fiscal_closings WHERE church_id = ?', [$church])->fetchColumn();
    $cutDate = $cut ? ((int) $cut) . '-12-31' : '';
    foreach (g_query($pdo, 'SELECT currency, label, balance FROM finance_openings WHERE church_id = ?', [$church])->fetchAll() as $r) { if (isset($S[$r['currency']]) && in_array($r['label'], ['caisse', 'camp'], true)) { $add($r['currency'], $r['label'], (float) $r['balance']); } }
    $num = static fn($v): float => (float) str_replace(',', '.', (string) ($v ?? 0));
    foreach (g_query($pdo, 'SELECT entry_type, currency, amount, entry_date, legacy_id, extra FROM finance_entries WHERE church_id = ?', [$church])->fetchAll() as $r) {
        if ($cutDate !== '' && (string) $r['entry_date'] <= $cutDate) { continue; }
        $d = tr_json($r['extra']); $dev = (string) $r['currency']; if (!isset($S[$dev])) { continue; }
        if ($r['entry_type'] === 'ENTREE') {
            if (str_starts_with((string) $r['legacy_id'], 'k_')) { $add($dev, 'camp', (float) $r['amount']); }
            else { $acc = strtolower((string) ($d['src'] ?? '') ?: 'caisse'); if (isset($S[$dev][$acc])) { $add($dev, $acc, (float) $r['amount']); } }
        } elseif (($d['st'] ?? '') === 'Archivée') {
            $acc = strtolower((string) ($d['src'] ?? '') ?: 'caisse'); if (isset($S[$dev][$acc])) { $add($dev, $acc, -(float) $r['amount']); }
        }
    }
    foreach (tr_rows($pdo, 'D', $church) as $r) { $dev = (string) $r['currency']; if (isset($S[$dev])) { $add($dev, 'developpement', (float) $r['budget']); } }
    foreach (tr_rows($pdo, 'X', $church) as $r) { $dev = (string) $r['currency']; if (isset($S[$dev])) { $add($dev, 'ecole', (float) $r['amount']); } }
    foreach (tr_rows($pdo, 'V', $church) as $r) {
        $d = tr_json($r['extra']); $dev = (string) $r['currency']; if (!isset($S[$dev]) || empty($d['src']) || empty($d['dst'])) { continue; }
        $m = (float) $r['amount'];
        if (isset($S[$dev][$d['src']])) { $add($dev, $d['src'], -$m); }
        if (($d['st'] ?? '') === 'Reçu' && isset($S[$dev][$d['dst']])) { $add($dev, $d['dst'], $m); }
    }
    foreach (['T', 'Y'] as $k) {
        foreach (tr_rows($pdo, $k, $church) as $r) {
            $d = tr_json($r['extra']); $dev = (string) $r['currency']; if (!isset($S[$dev]) || empty($d['src']) || empty($d['dst'])) { continue; }
            if ($k === 'T' && in_array($d['type'] ?? '', ['developpement', 'ecole'], true)) { continue; } /* copies miroir */
            $m = (float) $r['amount'];
            if (isset($S[$dev][$d['src']])) { $add($dev, $d['src'], -$m); }
            if (isset($S[$dev][$d['dst']])) { $add($dev, $d['dst'], $m); }
        }
    }
    return $S;
}
