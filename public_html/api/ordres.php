<?php
declare(strict_types=1);

/**
 * GEGISS — Ordres de suppression (MAJ 08/12-SEC).
 *   GET  a=list                              superadmin : tous les ordres récents + liste des admins ; autre compte : ses propres ordres
 *   POST a=issue {user_id, module, entity_id?, uses?(1-50), hours?(1-72), note?}   SUPERADMIN seul
 *   POST a=revoke {id}                                                         SUPERADMIN seul
 * module : membres | finances | tresorerie | bapteme | donnees | *  (tous).
 * Le superadmin supprime sans ordre. Tout est journalisé (audit_logs).
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
ua_orders_schema($pdo);
$act = (string) ($_GET['a'] ?? 'list');
const OR_MODULES = ['membres', 'finances', 'tresorerie', 'bapteme', 'donnees', '*'];

if ($method === 'GET' && $act === 'list') {
    $since = gmdate('Y-m-d H:i:s', time() - 7 * 86400);
    if ($U['is_super']) {
        $rows = g_query($pdo, 'SELECT o.id, o.to_user_id, u.login, u.full_name, o.module, o.entity_id, o.uses_left, o.expires_at, o.revoked_at, o.note, o.created_at FROM delete_orders o LEFT JOIN users u ON u.id = o.to_user_id WHERE o.created_at > ? ORDER BY o.id DESC LIMIT 100', [$since])->fetchAll();
        $adm = g_query($pdo, 'SELECT id, login, full_name, church_id FROM users WHERE is_active = ? AND (is_super IS NULL OR is_super = ?) ORDER BY full_name LIMIT 500', [true, false])->fetchAll();
        g_json(200, ['ok' => true, 'ordres' => $rows, 'admins' => $adm, 'modules' => OR_MODULES]);
    }
    $rows = g_query($pdo, 'SELECT id, module, entity_id, uses_left, expires_at, revoked_at, note, created_at FROM delete_orders WHERE to_user_id = ? AND created_at > ? ORDER BY id DESC LIMIT 50', [(int) $U['id'], $since])->fetchAll();
    g_json(200, ['ok' => true, 'ordres' => $rows]);
}
if ($method !== 'POST') { g_fail(404, 'Action inconnue.'); }
if (!$U['is_super']) { g_security_log('orders_denied', 'u=' . (int) $U['id']); g_fail(403, 'Réservé au super administrateur.'); }
$in = g_input(4000);
if ($act === 'issue') {
    $uid = g_int($in['user_id'] ?? null, 'user_id');
    $t = g_query($pdo, 'SELECT id, is_super, is_active FROM users WHERE id = ?', [$uid])->fetch();
    if (!$t) { g_fail(404, 'Compte introuvable.'); }
    if (filter_var($t['is_super'], FILTER_VALIDATE_BOOLEAN)) { g_fail(422, 'Le superadmin n\'a pas besoin d\'ordre.'); }
    $mod = (string) ($in['module'] ?? '');
    if (!in_array($mod, OR_MODULES, true)) { g_fail(422, 'Module invalide.'); }
    $ent = isset($in['entity_id']) && $in['entity_id'] !== '' ? mb_substr((string) $in['entity_id'], 0, 120) : null;
    $uses = g_int($in['uses'] ?? 1, 'uses', 1, 50);
    $hours = g_int($in['hours'] ?? 2, 'hours', 1, 72);
    $note = mb_substr(trim((string) ($in['note'] ?? '')), 0, 200);
    $exp = gmdate('Y-m-d H:i:s', time() + $hours * 3600);
    $sql = 'INSERT INTO delete_orders (issued_by, to_user_id, module, entity_id, uses_left, expires_at, note) VALUES (?,?,?,?,?,?,?)';
    $args = [(int) $U['id'], $uid, $mod, $ent, $uses, $exp, $note];
    if (g_is_pg($pdo)) { $oid = (int) g_query($pdo, $sql . ' RETURNING id', $args)->fetchColumn(); } else { g_query($pdo, $sql, $args); $oid = (int) $pdo->lastInsertId(); }
    ua_audit($pdo, $U, 'ordre_suppression_emis', 'users', (string) $uid, ['module' => $mod, 'entity' => $ent, 'usages' => $uses, 'heures' => $hours]);
    g_json(201, ['ok' => true, 'id' => $oid, 'expire' => $exp]);
}
if ($act === 'revoke') {
    $oid = g_int($in['id'] ?? null, 'id');
    g_query($pdo, 'UPDATE delete_orders SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL', [gmdate('Y-m-d H:i:s'), $oid]);
    ua_audit($pdo, $U, 'ordre_suppression_revoque', 'delete_orders', (string) $oid, []);
    g_json(200, ['ok' => true]);
}
g_fail(404, 'Action inconnue.');
