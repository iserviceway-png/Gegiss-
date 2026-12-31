<?php
declare(strict_types=1);

/**
 * GEGISS — Connexion d'un responsable fédéral
 *   POST /api/fed_auth.php {login, password}  →  {ok, token, expires_in, account:{nom, role, federation}}
 * Entêtes : Authorization: Bearer <API_TOKEN>. Le jeton obtenu s'utilise ensuite avec « X-Fed-Token ».
 */
require __DIR__ . '/_init.php';
require_once __DIR__ . '/../../config/fedauth.php';

g_boot(['POST']);
g_require_auth();
if (g_rate_count('fedlogin', 900, false) >= 8) {
    g_security_log('fedlogin_locked');
    header('Retry-After: 900');
    g_fail(429, 'Trop de tentatives. Réessayez plus tard.');
}
$b     = g_input();
$login = g_str($b['login'] ?? null, 'login', 2, 80);
$pw    = (string) ($b['password'] ?? '');
if ($pw === '' || strlen($pw) > 200) {
    g_fail(422, 'Mot de passe requis.');
}
$pdo = g_db();
/* Verrou par compte appliqué CÔTÉ SERVEUR (table portal_fed_locks, tenue par portail.php) : compte bloqué ou suspendu = aucune tentative de mot de passe. */
try {
    $lk = g_query($pdo, 'SELECT blocked, COALESCE(GREATEST(0, EXTRACT(EPOCH FROM (locked_until - CURRENT_TIMESTAMP)))::int, 0) AS left_s FROM portal_fed_locks WHERE login_key = ?', [g_fed_key($login)])->fetch();
    if ($lk && (filter_var($lk['blocked'], FILTER_VALIDATE_BOOLEAN) || (int) $lk['left_s'] > 0)) {
        g_security_log('fedlogin_account_locked');
        g_fail(423, 'Accès temporairement verrouillé pour ce compte. Réessayez plus tard ou contactez l\'administration.');
    }
} catch (PDOException $e) { /* table absente (migration non appliquée) : pas de verrou serveur */ }
try {
    $a = g_query($pdo, 'SELECT id, full_name, fed_code, fed_role, password_hash, is_blocked, courrier_access FROM federation_accounts WHERE login = ?', [$login])->fetch();
} catch (Throwable $e) {   // migration 09 non appliquée
    $a = g_query($pdo, 'SELECT id, full_name, fed_code, fed_role, password_hash, is_blocked FROM federation_accounts WHERE login = ?', [$login])->fetch();
}
$hash = $a && is_string($a['password_hash']) ? $a['password_hash'] : '$2y$10$abcdefghijklmnopqrstuuAbCdEfGhIjKlMnOpQrStUvWxYz01234';
$ok   = password_verify($pw, $hash) && $a && !filter_var($a['is_blocked'], FILTER_VALIDATE_BOOLEAN);
if (!$ok) {
    g_rate_count('fedlogin', 900, true);
    g_rate_count('fedmark_fail:' . g_fed_key($login), 900, true);   // preuve serveur d'un vrai échec : seul cet échec peut ensuite être comptabilisé par le portail
    g_security_log('fedlogin_fail');
    g_fail(401, 'Identifiants incorrects.');
}
if (($a['courrier_access'] ?? 'actif') !== 'actif') {   // suspendu / désactivé par l'administration : pas de nouvelle session
    g_security_log('fedlogin_access_not_active', 'acct=' . (int) $a['id']);
    g_fail(403, 'Accès suspendu ou désactivé par l\'administration.');
}
g_rate_count('fedmark_ok:' . g_fed_key($login), 900, true);   // preuve serveur d'une vraie réussite (pour fed_ok)
g_json(200, ['ok' => true, 'token' => fed_issue_token((int) $a['id']), 'expires_in' => FED_TOKEN_TTL,
    'account' => ['nom' => $a['full_name'], 'role' => $a['fed_role'], 'federation' => $a['fed_code']]]);
