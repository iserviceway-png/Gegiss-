<?php
declare(strict_types=1);

/**
 * GEGISS — Santé de l'application (surveillance intelligente).
 *   POST a=report   (jeton d'application) {kind,message,source,page,build,ua,role,fixed,action} -> enregistre / incrémente un incident (dédoublonné)
 *   GET  a=list     SUPERADMIN -> {rows, ouverts}
 *   GET  a=poll     SUPERADMIN -> {ouverts, max_id, auto}
 *   POST a=resolve  SUPERADMIN {id} -> marque « résolu » (rien n'est supprimé)
 * Aucune donnée personnelle : seulement le type d'incident, le message technique, la page et le rôle.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$act = (string) ($_GET['a'] ?? '');
$pg = g_is_pg($pdo);
if ($pg) { g_query($pdo, "SELECT set_config('app.scope', 'all', false)"); }
$tsc = $pg ? 'TIMESTAMPTZ' : 'TIMESTAMP';
$idc = $pg ? 'BIGSERIAL PRIMARY KEY' : 'BIGINT AUTO_INCREMENT PRIMARY KEY';
try {
    $pdo->exec("CREATE TABLE IF NOT EXISTS sys_health_reports (id $idc, fp VARCHAR(20) NOT NULL UNIQUE, kind VARCHAR(20) NOT NULL, message VARCHAR(300) NOT NULL, source VARCHAR(200) NOT NULL DEFAULT '', page VARCHAR(120) NOT NULL DEFAULT '', build VARCHAR(40) NOT NULL DEFAULT '', ua VARCHAR(160) NOT NULL DEFAULT '', role VARCHAR(30) NOT NULL DEFAULT '', occurrences INT NOT NULL DEFAULT 1, auto_fixed SMALLINT NOT NULL DEFAULT 0, action VARCHAR(200) NOT NULL DEFAULT '', status VARCHAR(10) NOT NULL DEFAULT 'ouvert', first_at $tsc NOT NULL DEFAULT CURRENT_TIMESTAMP, last_at $tsc NOT NULL DEFAULT CURRENT_TIMESTAMP, resolved_by VARCHAR(80) NOT NULL DEFAULT '')");
} catch (Throwable $e) { g_fail(500, 'Stockage de la surveillance indisponible.'); }

function sh_cut($v, int $n): string { return mb_substr(trim(str_replace("\0", '', (string) $v)), 0, $n, 'UTF-8'); }

if ($method === 'POST' && $act === 'report') {
    if (g_rate_count('sante_report', 600, true) > 60) { g_fail(429, 'Trop de rapports.'); }
    $in = g_input();
    $kind = sh_cut($in['kind'] ?? '', 20);
    if (!in_array($kind, ['error', 'promise', 'network', 'blank', 'menu', 'data', 'slow', 'heal'], true)) { g_fail(422, 'Type inconnu.'); }
    $msg = sh_cut($in['message'] ?? '', 300);
    if ($msg === '') { g_fail(422, 'Message vide.'); }
    $src = sh_cut($in['source'] ?? '', 200);
    $fp = substr(sha1($kind . '|' . $msg . '|' . $src), 0, 20);
    $fixed = !empty($in['fixed']) ? 1 : 0;
    $ex = g_query($pdo, 'SELECT id FROM sys_health_reports WHERE fp = ?', [$fp])->fetchColumn();
    if ($ex) {
        g_query($pdo, "UPDATE sys_health_reports SET occurrences = occurrences + 1, last_at = CURRENT_TIMESTAMP, auto_fixed = CASE WHEN ? = 1 THEN 1 ELSE auto_fixed END, status = CASE WHEN status = 'resolu' THEN 'ouvert' ELSE status END WHERE id = ?", [$fixed, (int) $ex]);
    } else {
        g_query($pdo, 'INSERT INTO sys_health_reports (fp, kind, message, source, page, build, ua, role, auto_fixed, action) VALUES (?,?,?,?,?,?,?,?,?,?)',
            [$fp, $kind, $msg, $src, sh_cut($in['page'] ?? '', 120), sh_cut($in['build'] ?? '', 40), sh_cut($in['ua'] ?? '', 160), sh_cut($in['role'] ?? '', 30), $fixed, sh_cut($in['action'] ?? '', 200)]);
    }
    g_json(200, ['ok' => true]);
}

$U = ua_user($pdo);
if (empty($U['is_super'])) { g_security_log('right_denied', 'sante.' . $act); g_fail(403, 'Réservé au super administrateur.'); }

if ($method === 'GET' && $act === 'list') {
    $rows = g_query($pdo, "SELECT id, kind, message, source, page, role, occurrences, auto_fixed, action, status, last_at FROM sys_health_reports ORDER BY (CASE WHEN status = 'ouvert' THEN 0 ELSE 1 END), last_at DESC LIMIT 200")->fetchAll();
    $o = (int) g_query($pdo, "SELECT COUNT(*) FROM sys_health_reports WHERE status = 'ouvert'")->fetchColumn();
    foreach ($rows as &$r) { $r['id'] = (int) $r['id']; $r['occurrences'] = (int) $r['occurrences']; $r['auto_fixed'] = (int) $r['auto_fixed']; $r['last_at'] = (string) $r['last_at']; }
    g_json(200, ['ok' => true, 'rows' => $rows, 'ouverts' => $o]);
}
if ($method === 'GET' && $act === 'poll') {
    $o = (int) g_query($pdo, "SELECT COUNT(*) FROM sys_health_reports WHERE status = 'ouvert'")->fetchColumn();
    $mx = (int) g_query($pdo, 'SELECT COALESCE(MAX(id), 0) FROM sys_health_reports')->fetchColumn();
    $au = (int) g_query($pdo, "SELECT COUNT(*) FROM sys_health_reports WHERE status = 'ouvert' AND auto_fixed = 1")->fetchColumn();
    g_json(200, ['ok' => true, 'ouverts' => $o, 'max_id' => $mx, 'auto' => $au > 0]);
}
if ($method === 'POST' && $act === 'resolve') {
    $in = g_input(); $id = (int) ($in['id'] ?? 0);
    if ($id <= 0) { g_fail(422, 'Identifiant invalide.'); }
    g_query($pdo, "UPDATE sys_health_reports SET status = 'resolu', resolved_by = ? WHERE id = ?", [sh_cut($U['login'] ?? '', 80), $id]);
    g_json(200, ['ok' => true]);
}
g_fail(404, 'Action inconnue.');
