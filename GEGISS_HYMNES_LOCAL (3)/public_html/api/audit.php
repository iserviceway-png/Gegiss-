<?php
declare(strict_types=1);

/**
 * GEGISS — Journal d'audit DU SERVEUR (V1.102), lecture seule : table `audit_logs` alimentée par toutes les API.
 *   GET a=list [q=&user=&action=&entity=&from=YYYY-MM-DD&to=YYYY-MM-DD&church_id=&limit=(≤500)&offset=]
 * Droit « audit » (voir). Un compte rattaché ne voit QUE les entrées de son église ; le superadmin voit tout (filtre église optionnel).
 * Aucune écriture, aucune suppression : le journal du serveur n'est pas modifiable depuis le navigateur.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET']);
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
ua_require($U, 'audit', 'view');
if ((string) ($_GET['a'] ?? 'list') !== 'list') { g_fail(404, 'Action inconnue.'); }

$w = []; $args = [];
if (!$U['is_super']) { $w[] = 'church_id = ?'; $args[] = (int) ($U['church_id'] ?? 0); }
elseif (($_GET['church_id'] ?? '') !== '') { $w[] = 'church_id = ?'; $args[] = (int) $_GET['church_id']; }
foreach (['user' => 'actor', 'action' => 'action', 'entity' => 'entity'] as $p => $col) {
    $v = trim((string) ($_GET[$p] ?? ''));
    if ($v !== '') { $w[] = $col . ' = ?'; $args[] = mb_substr($v, 0, 150); }
}
foreach (['from' => '>=', 'to' => '<='] as $p => $op) {
    $v = trim((string) ($_GET[$p] ?? ''));
    if ($v !== '') {
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $v)) { g_fail(422, 'Date invalide (AAAA-MM-JJ).'); }
        $w[] = $op === '>=' ? 'created_at >= ?' : 'created_at < ?';
        $args[] = $op === '>=' ? $v . ' 00:00:00' : gmdate('Y-m-d', strtotime($v . ' UTC') + 86400) . ' 00:00:00';
    }
}
$q = trim((string) ($_GET['q'] ?? ''));
if ($q !== '') { $w[] = "(LOWER(action) LIKE ? ESCAPE '!' OR LOWER(COALESCE(actor,'')) LIKE ? ESCAPE '!' OR LOWER(COALESCE(entity_id,'')) LIKE ? ESCAPE '!')"; $like = '%' . str_replace(['!', '%', '_'], ['!!', '!%', '!_'], mb_strtolower(mb_substr($q, 0, 80))) . '%'; array_push($args, $like, $like, $like); }
$where = $w ? ' WHERE ' . implode(' AND ', $w) : '';
$limit = max(1, min(500, (int) ($_GET['limit'] ?? 200)));
$off = max(0, (int) ($_GET['offset'] ?? 0));
$total = (int) g_query($pdo, 'SELECT COUNT(*) FROM audit_logs' . $where, $args)->fetchColumn();
$rows = g_query($pdo, 'SELECT id, actor, church_id, action, entity, entity_id, detail, ip, created_at FROM audit_logs' . $where . ' ORDER BY id DESC LIMIT ' . $limit . ' OFFSET ' . $off, $args)->fetchAll();
foreach ($rows as &$r) { $d = is_string($r['detail']) ? json_decode($r['detail'], true) : $r['detail']; $r['detail'] = is_array($d) ? $d : []; $r['id'] = (int) $r['id']; }
unset($r);
g_json(200, ['ok' => true, 'total' => $total, 'items' => $rows]);
