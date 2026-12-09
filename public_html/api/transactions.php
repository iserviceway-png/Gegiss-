<?php
declare(strict_types=1);

/**
 * GEGISS — API Transactions financières
 *   GET  /api/transactions.php[?church_id=&type=&currency=&from=&to=&limit=&offset=]
 *   POST /api/transactions.php {church_id, entry_type: ENTREE|SORTIE, category, amount, currency?, entry_date, donor_id?, created_by?}
 * Authentification : Authorization: Bearer <API_TOKEN> (appareil) + X-User-Token (session individuelle, voir auth.php).
 * Droits : module « finance » (entrées) / « sorties » ; église imposée par le compte ; auteur = compte connecté (created_by du navigateur ignoré).
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

/** Normalise le type : accepte entrée/entree/recette → ENTREE ; sortie/dépense/depense → SORTIE. */
function tx_type(mixed $v): string
{
    $s = is_string($v) ? strtolower(trim(strtr($v, ['é' => 'e', 'è' => 'e', 'É' => 'e']))) : '';
    return match ($s) {
        'entree', 'recette', 'income'     => 'ENTREE',
        'sortie', 'depense', 'expense'    => 'SORTIE',
        default => g_fail(422, 'Champ « entry_type » invalide (ENTREE ou SORTIE).'),
    };
}

function tx_currency(mixed $v): string
{
    $c = is_string($v) ? strtoupper(trim($v)) : '';
    if (!in_array($c, GEGISS_CURRENCIES, true)) {
        g_fail(422, 'Champ « currency » invalide (' . implode(', ', GEGISS_CURRENCIES) . ').');
    }
    return $c;
}

$method = g_boot(['GET', 'POST']);
g_require_auth();                 // porte d'entrée de l'application (jeton d'appareil) : NE SUFFIT PLUS
$pdo = g_db();
$U = ua_user($pdo);               // V1.64+ : session utilisateur individuelle obligatoire (401 sinon)

/** Module de droits selon le sens de l'écriture : entrées → « finance », sorties → « sorties ». */
function tx_module(string $type): string { return $type === 'SORTIE' ? 'sorties' : 'finance'; }

if ($method === 'GET') {
    [$limit, $offset] = g_page();
    $church = ua_church_scope($U, $_GET['church_id'] ?? null);   // église imposée : la sienne (403 si une autre est demandée)
    $where = [];
    $args  = [];
    if ($church !== null) { $where[] = 't.church_id = ?'; $args[] = $church; }
    // sens autorisés = ceux pour lesquels l'utilisateur détient le droit « voir »
    $okTypes = array_values(array_filter(['ENTREE', 'SORTIE'], fn ($t) => ua_can($U, tx_module($t), 'view')));
    if (!$okTypes) { ua_require($U, 'finance', 'view'); }
    if (isset($_GET['type'])) {
        $want = tx_type($_GET['type']);
        ua_require($U, tx_module($want), 'view');
        $okTypes = [$want];
    }
    $where[] = 't.entry_type IN (' . implode(',', array_fill(0, count($okTypes), '?')) . ')';
    foreach ($okTypes as $t) { $args[] = $t; }
    if (isset($_GET['currency']))  { $where[] = 't.currency = ?';   $args[] = tx_currency($_GET['currency']); }
    if (isset($_GET['from']))      { $where[] = 't.entry_date >= ?'; $args[] = g_date($_GET['from'], 'from'); }
    if (isset($_GET['to']))        { $where[] = 't.entry_date <= ?'; $args[] = g_date($_GET['to'], 'to'); }
    $w    = ' WHERE ' . implode(' AND ', $where);
    $from = ' FROM finance_entries t JOIN churches c ON c.id = t.church_id JOIN districts d ON d.id = c.district_id' . $w;

    $total = (int) g_query($pdo, 'SELECT COUNT(*)' . $from, $args)->fetchColumn();
    $rows  = g_query(
        $pdo,
        'SELECT t.id, t.church_id, t.entry_type, t.category, t.amount, t.currency, t.entry_date, t.donor_id, t.created_by, t.created_at,
                c.nom AS eglise, d.nom AS district' . $from . ' ORDER BY t.entry_date DESC, t.id DESC LIMIT ? OFFSET ?',
        array_merge($args, [$limit, $offset])
    )->fetchAll();
    g_json(200, ['ok' => true, 'data' => $rows, 'meta' => ['total' => $total, 'limit' => $limit, 'offset' => $offset]]);
}

/* POST : l'auteur et l'église viennent de la SESSION, jamais du navigateur */
$b        = g_input();
$type     = tx_type($b['entry_type'] ?? null);
ua_require($U, tx_module($type), 'add');
$churchId = ua_church_scope($U, $b['church_id'] ?? null);
if ($churchId === null) { g_fail(422, 'church_id requis pour un compte global.'); }
$category = g_str($b['category'] ?? null, 'category', 1, 40);
$amount   = g_money($b['amount'] ?? null, 'amount');
$currency = tx_currency($b['currency'] ?? 'USD');
$date     = g_date($b['entry_date'] ?? null, 'entry_date');
$donorId  = isset($b['donor_id'])   && $b['donor_id']   !== '' ? g_int($b['donor_id'], 'donor_id')     : null;

if (!g_query($pdo, 'SELECT 1 FROM churches WHERE id = ?', [$churchId])->fetchColumn()) {
    g_fail(404, 'Église introuvable.');
}
if ($donorId !== null && !g_query($pdo, 'SELECT 1 FROM members WHERE id = ? AND church_id = ?', [$donorId, $churchId])->fetchColumn()) {
    g_fail(422, 'Donateur introuvable dans cette église.');
}

g_query(
    $pdo,
    'INSERT INTO finance_entries (church_id, entry_type, category, amount, currency, entry_date, donor_id, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [$churchId, $type, $category, $amount, $currency, $date, $donorId, $U['id']]
);
$id = g_insert_id($pdo, 'finance_entries');
ua_audit($pdo, $U, 'finance_entry_created', 'finance_entries', (string) $id, ['type' => $type, 'currency' => $currency, 'montant' => $amount]);
g_json(201, ['ok' => true, 'id' => $id]);
