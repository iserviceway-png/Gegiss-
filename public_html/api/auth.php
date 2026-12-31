<?php
declare(strict_types=1);

/**
 * GEGISS — authentification des utilisateurs de l'application (comptes serveur).
 *   POST a=login            {login, password}          → {token, exp, user}
 *   GET  a=me                                           → {user}
 *   POST a=logout                                       → révoque la session
 *   POST a=change_password  {old_password, new_password}→ change le mot de passe (révoque les autres sessions)
 * En-têtes : Authorization: Bearer <API_TOKEN> (porte d'entrée de l'application) + X-User-Token (session utilisateur).
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$act = (string) ($_GET['a'] ?? ($method === 'GET' ? 'me' : ''));

function au_profile(PDO $pdo, array $u): array
{
    $ch = $u['church_id'] ? g_query($pdo, 'SELECT id, nom, legacy_id FROM churches WHERE id = ?', [$u['church_id']])->fetch() : null;
    return ['id' => $u['id'], 'login' => $u['login'], 'nom' => $u['full_name'], 'role' => $u['role'], 'niveau' => $u['role_level'], 'service' => $u['department'],
        'legacy_id' => $u['legacy_id'], 'super' => $u['is_super'], 'must_change_pw' => $u['must_change_pw'], 'eglise' => $ch ?: null, 'eglises' => $u['church_list'] ?? [], 'droits' => $u['rights'],
        'imitation' => !empty($u['impersonator_id']) ? (string) g_query($pdo, 'SELECT login FROM users WHERE id = ?', [(int) $u['impersonator_id']])->fetchColumn() : null];
}

/** Redemande le mot de passe pour les opérations sensibles de la 2FA (limite d'essais par compte). */
function au_recheck_password(PDO $pdo, array $u, string $pw): void
{
    $b = 'totp_pw_u' . (int) $u['id'];
    if (g_rate_count($b, 900, false) >= 5) { header('Retry-After: 900'); g_fail(429, 'Trop d\'essais. Réessayez dans 15 minutes.'); }
    $h = (string) g_query($pdo, 'SELECT password_hash FROM users WHERE id = ?', [(int) $u['id']])->fetchColumn();
    if ($pw === '' || $h === '' || !password_verify($pw, $h)) { g_rate_count($b, 900, true); g_security_log('totp_pw_fail', 'u=' . (int) $u['id']); g_fail(401, 'Mot de passe incorrect.'); }
}

if ($method === 'GET') {
    if ($act !== 'me') { g_fail(404, 'Action inconnue.'); }
    $u = ua_user($pdo, true);
    g_json(200, ['ok' => true, 'user' => au_profile($pdo, $u)]);
}

$in = g_input();
switch ($act) {
    case 'login': {
        $login = strtolower(trim((string) ($in['login'] ?? '')));
        $pw = (string) ($in['password'] ?? '');
        if ($login === '' || $pw === '' || strlen($login) > 80 || strlen($pw) > 200) { g_fail(422, 'Identifiant et mot de passe requis.'); }
        if (g_rate_count('userlogin_ip', 900, false) >= 30) { header('Retry-After: 900'); g_security_log('userlogin_ip_limited'); g_fail(429, 'Trop de tentatives. Réessayez plus tard.'); }
        $log = static function (bool $ok, string $why) use ($pdo, $login) {
            g_query($pdo, 'INSERT INTO login_attempts (login, ip, success, reason, user_agent) VALUES (?,?,?,?,?)', [mb_substr($login, 0, 80), g_client_ip(), $ok, $why, mb_substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 200)]);
        };
        $u = g_query($pdo, 'SELECT id, password_hash, is_active, failed_attempts, locked_until, is_super FROM users WHERE LOWER(login) = ?', [$login])->fetch();
        $isSup = $u && filter_var($u['is_super'] ?? false, FILTER_VALIDATE_BOOLEAN);   // le superadmin n'est jamais verrouillé par les échecs (limite par IP conservée)
        $generic = 'Identifiant ou mot de passe incorrect.';
        if ($isSup && g_rate_count('superlogin_ip', 900, false) >= 5) { header('Retry-After: 900'); g_security_log('superlogin_ip_blocked'); $log(false, 'super_throttled'); g_fail(429, 'Trop de tentatives sur le compte racine depuis cette adresse. Réessayez dans 15 minutes.'); }
        if (!$u) { password_verify($pw, '$2y$10$abcdefghijklmnopqrstuuMfCbS4cQ0rFzKJm3mYk1b1jH1u1m7e2'); g_rate_count('userlogin_ip', 900, true); g_security_log('userlogin_fail'); $log(false, 'unknown'); g_fail(401, $generic); }
        if (!$isSup && $u['locked_until'] && ua_ts((string) $u['locked_until']) > time()) { g_security_log('userlogin_locked'); $log(false, 'locked'); g_fail(423, 'Compte temporairement verrouillé après plusieurs échecs. Réessayez dans quelques minutes.'); }
        if (!password_verify($pw, (string) $u['password_hash'])) {
            g_rate_count('userlogin_ip', 900, true);
            if ($isSup) { g_rate_count('superlogin_ip', 900, true); g_security_log('superlogin_fail'); }
            $n = (int) $u['failed_attempts'] + 1;
            g_query($pdo, 'UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?', [($isSup || $n >= UA_MAX_FAILS) ? 0 : $n, (!$isSup && $n >= UA_MAX_FAILS) ? gmdate('Y-m-d H:i:s', time() + UA_LOCK_SECONDS) : null, (int) $u['id']]);
            g_security_log('userlogin_fail');
            $log(false, 'bad_password');
            g_fail(401, $generic);
        }
        if (!filter_var($u['is_active'], FILTER_VALIDATE_BOOLEAN)) { $log(false, 'inactive'); try { if (g_query($pdo, "SELECT 1 FROM security_alerts WHERE user_id = ? AND reason LIKE 'policy_block%' AND resolved_at IS NULL", [(int) $u['id']])->fetchColumn()) { g_fail(403, 'Compte bloqué après 3 tentatives d\'accès non autorisées. Seul votre administrateur ou le superadmin peut le débloquer.'); } } catch (PDOException $e) { /* table absente */ } g_fail(403, 'Compte désactivé par l\'administration.'); }
        $ch = g_query($pdo, 'SELECT c.is_active FROM users x JOIN churches c ON c.id = x.church_id WHERE x.id = ?', [(int) $u['id']])->fetch();
        if ($ch && !filter_var($ch['is_active'], FILTER_VALIDATE_BOOLEAN)) { $w = g_query($pdo, 'SELECT x.church_id, r.code AS role FROM users x JOIN roles r ON r.id = x.role_id WHERE x.id = ?', [(int) $u['id']])->fetch(); if (ua_church_list($pdo, (int) $u['id'], (string) $w['role'], (int) $w['church_id'])) { $ch = null; } }   // V1.105 : église désactivée par le super administrateur
        if ($ch && !filter_var($ch['is_active'], FILTER_VALIDATE_BOOLEAN)) { $log(false, 'church_inactive'); g_fail(403, 'Votre église est désactivée par le super administrateur.'); }
        if (ua_blocked($pdo) && !filter_var(g_query($pdo, 'SELECT is_super FROM users WHERE id = ?', [(int) $u['id']])->fetchColumn(), FILTER_VALIDATE_BOOLEAN)) { $log(false, 'app_blocked'); g_fail(403, 'Application désactivée par le super administrateur.'); }
        if (password_needs_rehash((string) $u['password_hash'], defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT)) {
            g_query($pdo, 'UPDATE users SET password_hash = ? WHERE id = ?', [ua_hash($pw), (int) $u['id']]);
        }
        if ($isSup && ($al = trim((string) g_env('SUPERADMIN_IPS', ''))) !== '' && !in_array(g_client_ip(), array_map('trim', explode(',', $al)), true)) { g_security_log('super_ip_denied'); $log(false, 'super_ip'); g_fail(403, 'Le compte racine n\'est autorisé que depuis les adresses approuvées.'); }
        /* 2FA : le mot de passe est correct ; si le compte a activé la double authentification, un code est exigé (TOTP ou code de secours). */
        $tr = totp_available($pdo) ? totp_row($pdo, (int) $u['id']) : null;
        if ($tr && $tr['enabled']) {
            $given = totp_str($in['totp'] ?? '');
            if ($given === '') { $log(false, 'totp_required'); g_json(401, ['ok' => false, 'totp_required' => true, 'error' => 'Code de vérification requis.']); }
            if (!totp_check_login($pdo, (int) $u['id'], $given)) { $log(false, 'totp_bad'); g_fail(401, 'Code de vérification incorrect.'); }
        }
        g_query($pdo, 'UPDATE users SET failed_attempts = 0, locked_until = NULL, last_login_at = ?, last_login_ip = ? WHERE id = ?', [gmdate('Y-m-d H:i:s'), g_client_ip(), (int) $u['id']]);
        $log(true, 'ok');
        $t = ua_issue($pdo, (int) $u['id']);                 // nouvelle session à chaque connexion (jamais de réutilisation)
        $_SERVER['HTTP_X_USER_TOKEN'] = $t['token'];
        $me = ua_user($pdo, true);
        g_json(200, ['ok' => true, 'token' => $t['token'], 'exp' => $t['exp'], 'user' => au_profile($pdo, $me)]);
    }
    case 'totp_status': {
        $u = ua_user($pdo);
        $av = totp_available($pdo); $r = $av ? totp_row($pdo, (int) $u['id']) : null;
        g_json(200, ['ok' => true, 'available' => $av, 'enabled' => (bool) ($r['enabled'] ?? false), 'pending' => (bool) ($r['pending'] ?? false),
            'enforced' => totp_enforced_for($u), 'recovery_left' => ($r && $r['enabled']) ? totp_recovery_left($pdo, (int) $u['id']) : 0]);
    }
    case 'totp_setup': {   // 1) mot de passe actuel, 2) génération d'un secret en attente (non actif tant que le premier code n'est pas validé)
        $u = ua_user($pdo);
        if (!totp_available($pdo)) { g_fail(503, 'Double authentification indisponible : la migration 71 n\'est pas appliquée à la base.'); }
        au_recheck_password($pdo, $u, totp_str($in['password'] ?? '', 200));
        $r = totp_row($pdo, (int) $u['id']);
        if ($r && $r['enabled']) { g_fail(409, 'La double authentification est déjà active. Désactivez-la d\'abord si vous voulez la réenregistrer.'); }
        $sec = totp_new_secret();
        g_query($pdo, 'UPDATE users SET totp_secret_enc = ?, totp_enabled = ?, totp_last_step = 0 WHERE id = ?', [totp_seal($sec), false, (int) $u['id']]);
        g_json(200, ['ok' => true, 'secret' => totp_b32e($sec), 'uri' => totp_uri($sec, (string) $u['login']), 'issuer' => 'GEGISS', 'account' => (string) $u['login']]);
    }
    case 'totp_enable': {  // validation du premier code => activation + codes de secours (affichés une seule fois)
        $u = ua_user($pdo);
        if (!totp_available($pdo)) { g_fail(503, 'Double authentification indisponible.'); }
        $r = totp_row($pdo, (int) $u['id']);
        if (!$r || !$r['pending']) { g_fail(409, 'Aucun enregistrement en attente : recommencez la configuration.'); }
        if (g_rate_count('totp_en_u' . (int) $u['id'], 900, false) >= TOTP_MAX_FAILS) { header('Retry-After: 900'); g_fail(429, 'Trop d\'essais. Réessayez dans 15 minutes.'); }
        $step = totp_verify(totp_open($r['enc']), totp_str($in['code'] ?? ''), 0);
        if ($step === null) { g_rate_count('totp_en_u' . (int) $u['id'], 900, true); g_security_log('totp_enable_fail', 'u=' . (int) $u['id']); g_fail(422, 'Code incorrect. Vérifiez l\'heure de votre téléphone et réessayez.'); }
        $codes = g_tx($pdo, function () use ($pdo, $u, $step) {
            g_query($pdo, 'UPDATE users SET totp_enabled = ?, totp_last_step = ?, totp_enrolled_at = ? WHERE id = ?', [true, $step, gmdate('Y-m-d H:i:s'), (int) $u['id']]);
            $c = totp_make_recovery($pdo, (int) $u['id']);
            ua_audit($pdo, $u, 'totp_enable', 'users', (string) $u['id'], []);
            return $c;
        });
        g_json(200, ['ok' => true, 'recovery' => $codes]);
    }
    case 'totp_disable': {
        $u = ua_user($pdo);
        if (!totp_available($pdo)) { g_fail(503, 'Double authentification indisponible.'); }
        if (totp_enforced_for($u)) { g_fail(403, 'Votre profil exige la double authentification : elle ne peut pas être désactivée.'); }
        au_recheck_password($pdo, $u, totp_str($in['password'] ?? '', 200));
        $r = totp_row($pdo, (int) $u['id']);
        if (!$r || (!$r['enabled'] && !$r['pending'])) { g_json(200, ['ok' => true, 'enabled' => false]); }
        if ($r['enabled'] && !totp_check_login($pdo, (int) $u['id'], totp_str($in['code'] ?? ''))) { g_fail(401, 'Code de vérification incorrect.'); }
        g_tx($pdo, function () use ($pdo, $u) {
            g_query($pdo, 'UPDATE users SET totp_enabled = ?, totp_secret_enc = NULL, totp_last_step = 0 WHERE id = ?', [false, (int) $u['id']]);
            g_query($pdo, 'DELETE FROM user_recovery_codes WHERE user_id = ?', [(int) $u['id']]);
            ua_audit($pdo, $u, 'totp_disable', 'users', (string) $u['id'], []);
        });
        g_json(200, ['ok' => true, 'enabled' => false]);
    }
    case 'totp_recovery': {   // nouveaux codes de secours (les anciens sont invalidés)
        $u = ua_user($pdo);
        if (!totp_available($pdo)) { g_fail(503, 'Double authentification indisponible.'); }
        au_recheck_password($pdo, $u, totp_str($in['password'] ?? '', 200));
        $r = totp_row($pdo, (int) $u['id']);
        if (!$r || !$r['enabled']) { g_fail(409, 'La double authentification n\'est pas active.'); }
        if (!totp_check_login($pdo, (int) $u['id'], totp_str($in['code'] ?? ''))) { g_fail(401, 'Code de vérification incorrect.'); }
        $codes = g_tx($pdo, function () use ($pdo, $u) { $c = totp_make_recovery($pdo, (int) $u['id']); ua_audit($pdo, $u, 'totp_recovery_regen', 'users', (string) $u['id'], []); return $c; });
        g_json(200, ['ok' => true, 'recovery' => $codes]);
    }
    case 'totp_reset': {   // appareil perdu : le super administrateur réinitialise la 2FA d'un autre compte (jamais le sien : voir security/scripts/reset-totp.php)
        $u = ua_user($pdo);
        if (empty($u['is_super'])) { g_fail(403, 'Réservé au super administrateur.'); }
        if (!totp_available($pdo)) { g_fail(503, 'Double authentification indisponible.'); }
        $tid = (int) ($in['user_id'] ?? 0);
        if ($tid === (int) $u['id']) { g_fail(422, 'Pour votre propre compte, utilisez la procédure en ligne de commande (reset-totp.php).'); }
        $t = g_query($pdo, 'SELECT id, login FROM users WHERE id = ?', [$tid])->fetch();
        if (!$t) { g_fail(404, 'Compte introuvable.'); }
        g_tx($pdo, function () use ($pdo, $u, $tid) {
            g_query($pdo, 'UPDATE users SET totp_enabled = ?, totp_secret_enc = NULL, totp_last_step = 0 WHERE id = ?', [false, $tid]);
            g_query($pdo, 'DELETE FROM user_recovery_codes WHERE user_id = ?', [$tid]);
            g_query($pdo, 'UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', [gmdate('Y-m-d H:i:s'), $tid]);
            ua_audit($pdo, $u, 'totp_reset', 'users', (string) $tid, []);
        });
        g_security_log('totp_reset', 'by=' . (int) $u['id'] . ' target=' . $tid);
        g_json(200, ['ok' => true]);
    }
    case 'violation': {   // 3 tentatives d'accès à un espace non attribué => session bloquée, rapport à l'administrateur et au superadmin
        $u = ua_user($pdo);
        $mod = substr(preg_replace('/[^A-Za-z0-9_]/', '', (string) ($in['module'] ?? '')), 0, 40);
        $rr = g_query($pdo, 'SELECT r.code FROM users x JOIN roles r ON r.id = x.role_id WHERE x.id = ?', [(int) $u['id']])->fetchColumn();
        $ip = g_client_ip();
        g_query($pdo, 'INSERT INTO security_alerts (user_id, role, reason, ip) VALUES (?,?,?,?)', [(int) $u['id'], mb_substr((string) $rr, 0, 40), 'access_denied:' . $mod, $ip]);
        if (!empty($u['is_super']) || in_array((string) $rr, ['admin', 'admin_limite'], true)) { g_json(200, ['ok' => true, 'blocked' => false, 'restant' => 3]); }
        $n = (int) g_query($pdo, "SELECT COUNT(*) FROM security_alerts WHERE user_id = ? AND resolved_at IS NULL AND reason LIKE 'access_denied:%'", [(int) $u['id']])->fetchColumn();
        if ($n < 3) { g_json(200, ['ok' => true, 'blocked' => false, 'restant' => 3 - $n]); }
        $mods = implode(', ', array_map(static fn ($x) => substr((string) $x, 14), g_query($pdo, "SELECT reason FROM security_alerts WHERE user_id = ? AND resolved_at IS NULL AND reason LIKE 'access_denied:%' ORDER BY id DESC LIMIT 3", [(int) $u['id']])->fetchAll(PDO::FETCH_COLUMN)));
        g_tx($pdo, function () use ($pdo, $u, $rr, $ip, $mods) {
            g_query($pdo, 'UPDATE users SET is_active = ? WHERE id = ?', [false, (int) $u['id']]);
            g_query($pdo, 'UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', [gmdate('Y-m-d H:i:s'), (int) $u['id']]);
            g_query($pdo, 'INSERT INTO security_alerts (user_id, role, reason, ip) VALUES (?,?,?,?)', [(int) $u['id'], mb_substr((string) $rr, 0, 40), mb_substr('policy_block:3 tentatives d\'accès non autorisées (' . $mods . ')', 0, 250), $ip]);
            try { if (!empty($u['church_id'])) { g_query($pdo, 'INSERT INTO church_notifications (church_id, title, message) VALUES (?,?,?)', [(int) $u['church_id'], 'Compte bloqué : tentatives d\'accès non autorisées', 'Le compte « ' . ($u['login'] ?? $u['id']) . ' » a été bloqué après 3 tentatives d\'accès à : ' . $mods . '. Seul l\'administrateur ou le superadmin peut le débloquer.']); } } catch (Throwable $e) { /* facultatif */ }
            ua_audit($pdo, $u, 'access_block', 'users', (string) $u['id'], ['modules' => $mods]);
        });
        g_security_log('access_block', 'u=' . $u['id']);
        g_json(200, ['ok' => true, 'blocked' => true, 'restant' => 0]);
    }
    case 'alerts': {   // comptes bloqués à débloquer + demandes de membres à traiter (administrateur / superadmin / secrétariat)
        $u = ua_user($pdo);
        $sup = !empty($u['is_super']);
        $out = ['ok' => true, 'bloques' => [], 'pastoral' => 0, 'demandes' => 0];
        try {
            if ($sup || ua_can($u, 'users', 'edit')) {
                foreach (g_query($pdo, "SELECT a.user_id, a.reason, a.created_at, x.login, x.full_name, x.church_id, c.nom AS eglise FROM security_alerts a JOIN users x ON x.id = a.user_id LEFT JOIN churches c ON c.id = x.church_id WHERE a.reason LIKE 'policy_block%' AND a.resolved_at IS NULL AND x.is_active = ? ORDER BY a.id DESC LIMIT 50", [false])->fetchAll() as $r) {
                    if (!$sup && !ua_in_scope($u, (int) $r['church_id'])) { continue; }
                    $out['bloques'][] = ['user_id' => (int) $r['user_id'], 'login' => $r['login'], 'nom' => $r['full_name'], 'eglise' => $r['eglise'], 'date' => $r['created_at'], 'motif' => preg_replace('/^policy_block:/', '', (string) $r['reason'])];
                }
            }
        } catch (Throwable $e) { error_log('[GEGISS] alerts/bloques: ' . $e->getMessage()); }
        try {
            if ($sup || ua_can($u, 'membres', 'view')) {
                foreach (g_query($pdo, "SELECT church_id, kind, COUNT(*) AS n FROM member_requests WHERE status = 'nouvelle' GROUP BY church_id, kind")->fetchAll() as $r) {
                    if (!$sup && !ua_in_scope($u, (int) $r['church_id'])) { continue; }
                    if ($r['kind'] === 'pastoral') { $out['pastoral'] += (int) $r['n']; } else { $out['demandes'] += (int) $r['n']; }
                }
            }
        } catch (Throwable $e) { error_log('[GEGISS] alerts/demandes: ' . $e->getMessage()); }
        g_json(200, $out);
    }
    case 'policy_unblock': {   // seul l'administrateur de l'église ou le superadmin débloque
        $u = ua_user($pdo);
        if (empty($u['is_super'])) { ua_require($u, 'users', 'edit'); }
        $tid = (int) ($in['user_id'] ?? 0);
        $t = g_query($pdo, 'SELECT x.id, x.login, x.church_id, x.is_super, r.code AS role FROM users x JOIN roles r ON r.id = x.role_id WHERE x.id = ?', [$tid])->fetch();
        if (!$t || filter_var($t['is_super'], FILTER_VALIDATE_BOOLEAN) || (empty($u['is_super']) && !ua_in_scope($u, (int) $t['church_id']))) { g_fail(404, 'Compte introuvable.'); }
        if (empty($u['is_super']) && $t['role'] === 'admin') { g_fail(403, 'Seul le superadmin débloque un administrateur.'); }
        if (!g_query($pdo, "SELECT 1 FROM security_alerts WHERE user_id = ? AND reason LIKE 'policy_block%' AND resolved_at IS NULL", [$tid])->fetchColumn()) { g_fail(409, 'Ce compte n\'est pas bloqué pour tentatives non autorisées.'); }
        g_tx($pdo, function () use ($pdo, $u, $tid) {
            g_query($pdo, 'UPDATE users SET is_active = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?', [true, $tid]);
            g_query($pdo, "UPDATE security_alerts SET resolved_at = ? WHERE user_id = ? AND resolved_at IS NULL AND (reason LIKE 'policy_block%' OR reason LIKE 'access_denied:%' OR reason LIKE 'sanction_try:%')", [gmdate('Y-m-d H:i:s'), $tid]);
            ua_audit($pdo, $u, 'access_unblock', 'users', (string) $tid);
        });
        g_json(200, ['ok' => true]);
    }
    case 'visitor_alert': {   // e-mail à l'adresse de l'église quand un visiteur atteint sa 3e visite (une seule fois par visiteur)
        $u = ua_user($pdo);
        require_once dirname(__DIR__, 2) . '/config/courrier.php';
        $cid = (int) ($u['church_id'] ?? 0);
        $nom = mb_substr(trim((string) ($in['nom'] ?? '')), 0, 120);
        if ($cid <= 0 || $nom === '') { g_json(200, ['ok' => true, 'mail' => false]); }
        $ref = substr(sha1(mb_strtolower($nom)), 0, 40);
        try {
            if (g_query($pdo, 'SELECT 1 FROM visitor_alert_log WHERE church_id = ? AND ref = ?', [$cid, $ref])->fetchColumn()) { g_json(200, ['ok' => true, 'mail' => false, 'deja' => true]); }
            $c = g_query($pdo, 'SELECT nom, email FROM churches WHERE id = ?', [$cid])->fetch();
            $to = $c ? trim((string) $c['email']) : '';
            if (!filter_var($to, FILTER_VALIDATE_EMAIL)) { g_json(200, ['ok' => true, 'mail' => false, 'raison' => 'adresse e-mail de l\'église non renseignée']); }
            $n = max(3, min(99, (int) ($in['nb'] ?? 3)));
            cr_send_mail($to, 'Visiteur à inviter : ' . $nom . ' (' . $n . ' cultes)', "Bonjour,\n\nLe visiteur « " . $nom . " » a participé à " . $n . " cultes chez nous.\nPourriez-vous lui proposer de devenir membre de notre communauté adventiste de " . ($c['nom'] ?? '') . " ?\n\nMessage automatique GEGISS.\n", 'VISITEUR-' . $cid);
            g_query($pdo, 'INSERT INTO visitor_alert_log (church_id, ref) VALUES (?,?) ON CONFLICT DO NOTHING', [$cid, $ref]);
        } catch (PDOException $e) { error_log('[GEGISS] visitor_alert: ' . $e->getMessage()); g_json(200, ['ok' => true, 'mail' => false]); }
        g_json(200, ['ok' => true, 'mail' => true]);
    }
    case 'sanction_attempt': {   // charge confiée à un membre sous censure / radiation : 1er essai = avertissement ; insistance (ou 2e essai) = compte bloqué + rapport admin / superadmin + message au secrétariat
        $u = ua_user($pdo);
        require_once dirname(__DIR__, 2) . '/config/sanction.php';
        $nom = mb_substr(trim((string) ($in['name'] ?? '')), 0, 120);
        if ($nom === '') { g_fail(422, 'Nom requis.'); }
        $chg = mb_substr(trim((string) ($in['charge'] ?? '')), 0, 150);
        $stt = ($in['statut'] ?? '') === 'Radié' ? 'radié(e)' : 'censuré(e)';
        $cid = (int) ($u['church_id'] ?? 0);
        if ($cid <= 0 && isset($in['church_id'])) { $cid = (int) $in['church_id']; }
        $rr = (string) g_query($pdo, 'SELECT r.code FROM users x JOIN roles r ON r.id = x.role_id WHERE x.id = ?', [(int) $u['id']])->fetchColumn();
        $ip = g_client_ip();
        $ref = mb_substr(sx_norm($nom), 0, 60);
        $prev = (int) g_query($pdo, 'SELECT COUNT(*) FROM security_alerts WHERE user_id = ? AND resolved_at IS NULL AND reason LIKE ?', [(int) $u['id'], 'sanction_try:' . $ref . '|%'])->fetchColumn();
        g_query($pdo, 'INSERT INTO security_alerts (user_id, role, reason, ip) VALUES (?,?,?,?)', [(int) $u['id'], mb_substr($rr, 0, 40), mb_substr('sanction_try:' . $ref . '|' . $chg, 0, 240), $ip]);
        $insist = !empty($in['insist']) || $prev >= 1;
        if (!$insist) { g_json(200, ['ok' => true, 'blocked' => false, 'insist' => false]); }
        $adm = !empty($u['is_super']) || in_array($rr, ['admin', 'admin_limite'], true);
        $qui = (string) ($u['login'] ?? $u['id']);
        $txt = 'Le compte « ' . $qui . ' » a insisté pour confier la charge « ' . $chg . ' » à « ' . $nom . ' », ' . $stt . '. Un membre sous mesure disciplinaire n\'a droit à aucune fonction ni charge : l\'enregistrement a été refusé' . ($adm ? '.' : ' et le compte a été bloqué. Seul l\'administrateur ou le superadmin peut le débloquer.');
        g_tx($pdo, function () use ($pdo, $u, $rr, $ip, $adm, $cid, $txt, $nom, $chg) {
            if (!$adm) {
                g_query($pdo, 'UPDATE users SET is_active = ? WHERE id = ?', [false, (int) $u['id']]);
                g_query($pdo, 'UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', [gmdate('Y-m-d H:i:s'), (int) $u['id']]);
                g_query($pdo, 'INSERT INTO security_alerts (user_id, role, reason, ip) VALUES (?,?,?,?)', [(int) $u['id'], mb_substr($rr, 0, 40), mb_substr('policy_block:Charge confiée à un membre sous sanction (' . $nom . ' — ' . $chg . ')', 0, 240), $ip]);
            }
            try { if ($cid > 0) { g_query($pdo, 'INSERT INTO church_notifications (church_id, title, message) VALUES (?,?,?)', [$cid, 'Charge refusée : membre sous mesure disciplinaire', $txt]); } } catch (Throwable $e) { /* facultatif */ }
            ua_audit($pdo, $u, 'sanction_insist', 'users', (string) $u['id'], ['membre' => $nom, 'charge' => $chg]);
        });
        g_security_log('sanction_insist', 'u=' . $u['id']);
        g_json(200, ['ok' => true, 'blocked' => !$adm, 'insist' => true]);
    }
    case 'impersonate': {   // V1.105 : le SUPER ADMINISTRATEUR ouvre une session sous un autre compte (sans mot de passe) — tracé, limité à 60 min, jamais vers un autre super administrateur
        $u = ua_user($pdo);
        if (!$u['is_super']) { g_security_log('impersonate_denied', 'u=' . $u['id']); g_fail(403, 'Réservé au super administrateur.'); }
        ua_forbid_impersonation($u, 'enchaîner un second « connecté en tant que »');
        if (g_rate_count('impersonate', 600, true) > 30) { header('Retry-After: 600'); g_fail(429, 'Trop de demandes.'); }
        $tid = (int) ($in['user_id'] ?? 0);
        $t = g_query($pdo, 'SELECT u.id, u.login, u.full_name, u.is_active, u.is_super, u.church_id FROM users u WHERE u.id = ?', [$tid])->fetch();
        if (!$t) { g_fail(404, 'Compte introuvable.'); }
        if (filter_var($t['is_super'], FILTER_VALIDATE_BOOLEAN)) { g_security_log('impersonate_super_denied', 'u=' . $u['id']); g_fail(403, 'Impossible de se connecter sous un autre super administrateur.'); }
        if (!filter_var($t['is_active'], FILTER_VALIDATE_BOOLEAN)) { g_fail(409, 'Ce compte est désactivé : réactivez-le d\'abord.'); }
        $motif = mb_substr(trim((string) ($in['motif'] ?? '')), 0, 200);
        $tk = ua_issue($pdo, (int) $t['id']);
        $limit = time() + 3600;
        $sid = (string) json_decode(fed_b64d(explode('.', $tk['token'])[0]), true)['sid'];
        g_query($pdo, 'UPDATE user_sessions SET impersonator_id = ?, expires_at = ? WHERE token_hash = ?', [$u['id'], gmdate('Y-m-d H:i:s', $limit), hash('sha256', $sid)]);
        ua_audit($pdo, $u, 'impersonation_start', 'users', (string) $t['id'], ['cible' => $t['login'], 'motif' => $motif]);
        $_SERVER['HTTP_X_USER_TOKEN'] = $tk['token'];
        $me = ua_user($pdo, true);
        g_json(200, ['ok' => true, 'token' => $tk['token'], 'exp' => $limit, 'user' => au_profile($pdo, $me)]);
    }
    case 'impersonate_end': {
        $u = ua_user($pdo, true);
        if (empty($u['impersonator_id'])) { g_fail(409, 'Aucune session « connecté en tant que » en cours.'); }
        g_query($pdo, 'UPDATE user_sessions SET revoked_at = ? WHERE id = ?', [gmdate('Y-m-d H:i:s'), $u['sid_row']]);
        ua_audit($pdo, $u, 'impersonation_end', 'users', (string) $u['id']);
        g_json(200, ['ok' => true]);
    }
    case 'beat': {      // V1.105 : écran consulté (présence en direct) ; une ligne « consultation » n'est journalisée qu'au changement d'écran
        $u = ua_user($pdo);
        $v = (string) ($in['view'] ?? '');
        if (preg_match('/^[A-Za-z0-9_]{1,40}$/', $v) !== 1) { g_json(200, ['ok' => true]); }
        try {
            $last = (string) g_query($pdo, 'SELECT last_view FROM user_sessions WHERE id = ?', [$u['sid_row']])->fetchColumn();
            if ($last !== $v) {
                g_query($pdo, 'UPDATE user_sessions SET last_view = ?, last_seen = ? WHERE id = ?', [$v, gmdate('Y-m-d H:i:s'), $u['sid_row']]);
                ua_audit($pdo, $u, 'consultation', 'ecran', $v);
            }
        } catch (Throwable $e) { /* migration 27 absente */ }
        g_json(200, ['ok' => true]);
    }
    case 'logout': {
        $u = ua_user($pdo, true);
        g_query($pdo, 'UPDATE user_sessions SET revoked_at = ? WHERE id = ?', [gmdate('Y-m-d H:i:s'), $u['sid_row']]);
        g_json(200, ['ok' => true]);
    }
    case 'change_password': {
        $u = ua_user($pdo, true);
        ua_forbid_impersonation($u, 'changer le mot de passe du compte');
        $old = (string) ($in['old_password'] ?? ''); $new = (string) ($in['new_password'] ?? '');
        $h = (string) g_query($pdo, 'SELECT password_hash FROM users WHERE id = ?', [$u['id']])->fetchColumn();
        if (!password_verify($old, $h)) { g_security_log('chgpw_bad_old', 'u=' . $u['id']); g_fail(403, 'Ancien mot de passe incorrect.'); }
        if (!ua_password_ok($new)) { g_fail(422, 'Nouveau mot de passe trop faible : 10 caractères minimum avec minuscule, majuscule et chiffre.'); }
        if (hash_equals($old, $new)) { g_fail(422, 'Le nouveau mot de passe doit être différent.'); }
        g_query($pdo, 'UPDATE users SET password_hash = ?, must_change_pw = ?, password_changed_at = ? WHERE id = ?', [ua_hash($new), false, gmdate('Y-m-d H:i:s'), $u['id']]);
        g_query($pdo, 'UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND id <> ? AND revoked_at IS NULL', [gmdate('Y-m-d H:i:s'), $u['id'], $u['sid_row']]);
        ua_audit($pdo, $u, 'password_changed', 'users', (string) $u['id']);
        g_json(200, ['ok' => true]);
    }
    default:
        g_fail(404, 'Action inconnue.');
}
