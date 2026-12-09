<?php
declare(strict_types=1);

/**
 * GEGISS V1.92 — Verrouillage financier : état, déverrouillage et verrouillage de la session (mot de passe vérifié par le serveur).
 *   GET  a=status            → {config, unlocked, reste_s, niveaux:{finance,sorties,budget,statsFin}}  (lisible par tout compte rattaché : l'écran s'y conforme)
 *   POST a=unlock {password} → déverrouille la session pendant « idle » minutes ; 5 échecs = blocage 5 min de la session
 *   POST a=lock              → reverrouille
 *   POST a=ping              → prolonge un déverrouillage encore valide (jamais un verrou expiré)
 * La configuration elle-même s'écrit par le magasin de données (collection « finlock », droit « finlock »).
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';
require_once dirname(__DIR__, 2) . '/config/finlock.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
$act = (string) ($_GET['a'] ?? '');
if ($U['is_super'] || $U['church_id'] === null) { g_json(200, ['ok' => true, 'config' => null, 'unlocked' => true, 'reste_s' => 0, 'niveaux' => new stdClass()]); }
$cfg = fl_cfg($pdo, (int) $U['church_id']);
$sid = (int) $U['sid_row'];
$row = static function () use ($pdo, $sid): array { try { return g_query($pdo, 'SELECT fin_unlocked_at, fin_fail_count, fin_block_until FROM user_sessions WHERE id = ?', [$sid])->fetch() ?: []; } catch (Throwable $e) { return []; } };

if ($method === 'GET' && $act === 'status') {
    $r = $row(); $idle = $cfg['idle'] ?? 10; $ts = !empty($r['fin_unlocked_at']) ? strtotime((string) $r['fin_unlocked_at']) : 0;
    $left = $ts ? max(0, $idle * 60 - (time() - $ts)) : 0;
    $niv = []; if ($cfg) { foreach (FL_MODS as $m) { $niv[$m] = $cfg['on'] ? fl_level($cfg, $U, $m) : 'legacy'; } }
    g_json(200, ['ok' => true, 'config' => $cfg, 'unlocked' => !$cfg || !$cfg['on'] || !$cfg['reauth'] || $left > 0, 'reste_s' => $left, 'niveaux' => $niv ?: new stdClass()]);
}
if ($method === 'POST' && $act === 'unlock') {
    $in = json_decode((string) file_get_contents('php://input'), true);
    $pw = is_array($in) ? (string) ($in['password'] ?? '') : '';
    $r = $row();
    if (!empty($r['fin_block_until']) && strtotime((string) $r['fin_block_until']) > time()) { g_fail(429, 'Trop d\'essais : réessayez dans ' . (int) ceil((strtotime((string) $r['fin_block_until']) - time()) / 60) . ' min.'); }
    $h = (string) g_query($pdo, 'SELECT password_hash FROM users WHERE id = ?', [(int) $U['id']])->fetchColumn();
    if ($pw === '' || strlen($pw) > 200 || !password_verify($pw, $h)) {
        $n = (int) ($r['fin_fail_count'] ?? 0) + 1;
        if ($n >= 5) { g_query($pdo, 'UPDATE user_sessions SET fin_fail_count = 0, fin_block_until = ' . (g_is_pg($pdo) ? "CURRENT_TIMESTAMP + INTERVAL '5 minutes'" : 'DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 5 MINUTE)') . ' WHERE id = ?', [$sid]); g_security_log('finlock_blocked', 'u=' . (int) $U['id']); }
        else { g_query($pdo, 'UPDATE user_sessions SET fin_fail_count = ? WHERE id = ?', [$n, $sid]); }
        g_security_log('finlock_bad_password', 'u=' . (int) $U['id']);
        g_fail(403, $n >= 5 ? 'Trop d\'essais : session bloquée 5 min.' : 'Mot de passe incorrect (' . $n . '/5).');
    }
    g_query($pdo, 'UPDATE user_sessions SET fin_unlocked_at = CURRENT_TIMESTAMP, fin_fail_count = 0, fin_block_until = NULL WHERE id = ?', [$sid]);
    ua_audit($pdo, $U, 'finlock_unlock', 'user_sessions', (string) $sid, []);
    g_json(200, ['ok' => true, 'idle' => $cfg['idle'] ?? 10]);
}
if ($method === 'POST' && $act === 'ping') {
    $r = $row(); $ts = !empty($r['fin_unlocked_at']) ? strtotime((string) $r['fin_unlocked_at']) : 0; $ok = $ts && time() - $ts <= ($cfg['idle'] ?? 10) * 60;
    if ($ok) { g_query($pdo, 'UPDATE user_sessions SET fin_unlocked_at = CURRENT_TIMESTAMP WHERE id = ?', [$sid]); }
    g_json(200, ['ok' => true, 'unlocked' => (bool) $ok]);
}
if ($method === 'POST' && $act === 'lock') {
    g_query($pdo, 'UPDATE user_sessions SET fin_unlocked_at = NULL WHERE id = ?', [$sid]);
    g_json(200, ['ok' => true]);
}
g_fail(404, 'Action inconnue.');
