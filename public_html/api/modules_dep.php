<?php
declare(strict_types=1);

/**
 * GEGISS (V1.106) — Modules ministères/départements ↔ tables de la base (lecture ; resynchronisation réservée au super administrateur).
 *   GET  a=catalog[&church_id=]   → pour chaque module : table dédiée, état du lien, lignes par type, dernière mise à jour
 *   GET  a=sample&code=mifem[&church_id=]  → 25 dernières lignes de la table du module
 *   POST a=resync                 → recopie structurée de TOUTES les données existantes (aucune suppression)
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
if (!$U['is_super'] && ($U['role'] ?? '') !== 'admin' && !ua_can($U, 'depts', 'view')) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' modules_dep'); g_fail(403, 'Accès refusé.'); }
$act = (string) ($_GET['a'] ?? 'catalog');
try { $ok = (bool) $pdo->query("SELECT to_regclass('public.department_catalog')")->fetchColumn(); } catch (Throwable $e) { $ok = false; }
if (!$ok) { g_fail(503, 'Les tables des modules ne sont pas encore installées : relancez la mise à jour GEGISS.'); }
$church = ua_church_scope($U, $_GET['church_id'] ?? null);

if ($method === 'POST') {
    if ($act !== 'resync') { g_fail(405, 'Action inconnue.'); }
    if (!$U['is_super']) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' modules_dep.resync'); g_fail(403, 'Réservé au super administrateur.'); }
    $n = (int) $pdo->query('SELECT dm_backfill()')->fetchColumn();
    ua_audit($pdo, $U, 'modules_dep_resync', 'department_catalog', '-', ['lignes' => $n]);
    g_json(200, ['ok' => true, 'lignes' => $n]);
}

$cat = g_query($pdo, 'SELECT code, label, icon, rights_module, table_name FROM department_catalog WHERE is_active ORDER BY sort_order')->fetchAll();
if ($act === 'sample') {
    $code = (string) ($_GET['code'] ?? '');
    $row = null; foreach ($cat as $c) { if ($c['code'] === $code) { $row = $c; } }
    if ($row === null) { g_fail(422, 'Module inconnu.'); }
    $sql = 'SELECT kind, rid, title, event_date, place, responsible, amount, status, updated_at FROM ' . $row['table_name'] . ($church !== null ? ' WHERE church_id = ?' : '') . ' ORDER BY updated_at DESC LIMIT 25';
    g_json(200, ['ok' => true, 'code' => $code, 'table' => $row['table_name'], 'lignes' => g_query($pdo, $sql, $church !== null ? [$church] : [])->fetchAll()]);
}
$out = [];
foreach ($cat as $c) {
    $t = (string) $c['table_name'];
    $exists = (bool) g_query($pdo, 'SELECT to_regclass(?)', ['public.' . $t])->fetchColumn();
    $kinds = []; $total = 0; $last = null;
    if ($exists) {
        $w = $church !== null ? ' WHERE church_id = ?' : '';
        foreach (g_query($pdo, 'SELECT kind, COUNT(*) AS n, MAX(updated_at) AS m FROM ' . $t . $w . ' GROUP BY kind ORDER BY kind', $church !== null ? [$church] : [])->fetchAll() as $r) { $kinds[(string) $r['kind']] = (int) $r['n']; $total += (int) $r['n']; if ($last === null || (string) $r['m'] > $last) { $last = (string) $r['m']; } }
    }
    $dep = $church !== null ? (int) g_query($pdo, 'SELECT COUNT(*) FROM departments WHERE church_id = ? AND code = ?', [$church, $c['code']])->fetchColumn() : (int) g_query($pdo, 'SELECT COUNT(*) FROM departments WHERE code = ?', [$c['code']])->fetchColumn();
    $out[] = ['code' => $c['code'], 'label' => $c['label'], 'icon' => $c['icon'], 'droit' => $c['rights_module'], 'table' => $t, 'table_ok' => $exists, 'departement_lie' => $dep > 0, 'lignes' => $total, 'types' => $kinds, 'maj' => $last];
}
g_json(200, ['ok' => true, 'church_id' => $church, 'modules' => $out]);
