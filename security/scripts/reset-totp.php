<?php
declare(strict_types=1);

/**
 * GEGISS — réinitialiser la double authentification d'un compte (ligne de commande uniquement).
 *   php security/scripts/reset-totp.php --liste               → comptes ayant activé la 2FA (login, rôle, date) SANS aucun secret
 *   php security/scripts/reset-totp.php --login=admin         → désactive la 2FA du compte, supprime ses codes de secours, révoque ses sessions
 * À utiliser quand un compte a perdu son téléphone ET ses codes de secours (notamment le super administrateur, qui ne peut pas se réinitialiser lui-même en ligne).
 * Le compte se reconnecte ensuite avec son mot de passe seul, puis peut réactiver la 2FA (ou y est invité si TOTP_ENFORCE l'impose).
 * Aucun secret n'est affiché ni lu. Opération inscrite au journal d'audit.
 */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require dirname(__DIR__, 2) . '/config/db.php';
$o = getopt('', ['login::', 'liste']);
$pdo = g_db(); $pg = g_is_pg($pdo);
try { $pdo->query('SELECT totp_enabled FROM users WHERE 1 = 0'); }
catch (Throwable $e) { fwrite(STDERR, "La migration 71 (double authentification) n'est pas appliquée à cette base : rien à réinitialiser.\n"); exit(1); }
if (isset($o['liste'])) {
    $n = 0;
    foreach ($pdo->query('SELECT u.login, r.code AS role, u.totp_enrolled_at FROM users u LEFT JOIN roles r ON r.id = u.role_id WHERE u.totp_enabled ' . ($pg ? '= TRUE' : '= 1') . ' ORDER BY u.id') as $u) {
        $n++; echo str_pad((string) $u['login'], 28) . str_pad((string) $u['role'], 14) . 'activée le ' . ($u['totp_enrolled_at'] ?: '?') . "\n";
    }
    echo $n === 0 ? "Aucun compte n'a activé la 2FA.\n" : "$n compte(s).\n"; exit(0);
}
$login = strtolower(trim((string) ($o['login'] ?? '')));
if ($login === '') { fwrite(STDERR, "Usage : php reset-totp.php --login=LOGIN   (ou --liste)\n"); exit(1); }
$st = $pdo->prepare('SELECT id FROM users WHERE lower(login) = ?'); $st->execute([$login]); $id = (int) $st->fetchColumn();
if (!$id) { fwrite(STDERR, "Compte introuvable.\n"); exit(1); }
$F = $pg ? 'false' : '0';
$pdo->prepare("UPDATE users SET totp_enabled = $F, totp_secret_enc = NULL, totp_last_step = 0 WHERE id = ?")->execute([$id]);
$pdo->prepare('DELETE FROM user_recovery_codes WHERE user_id = ?')->execute([$id]);
$pdo->prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')->execute([gmdate('Y-m-d H:i:s'), $id]);
foreach (glob(rtrim(sys_get_temp_dir(), '/\\') . DIRECTORY_SEPARATOR . 'gegiss_rl' . DIRECTORY_SEPARATOR . '*') ?: [] as $f) { if (is_file($f)) { @unlink($f); } }
try { $pdo->prepare('INSERT INTO audit_logs (user_id, actor, church_id, action, entity, entity_id, detail, ip, user_agent) VALUES (NULL,?,NULL,?,?,?,?,?,?)')->execute(['cli', 'totp_reset_cli', 'users', (string) $id, '{"via":"cli"}', 'cli', 'reset-totp.php']); } catch (Throwable $e) { fwrite(STDERR, "Avertissement : inscription au journal d'audit impossible.\n"); }
echo "Compte « $login » : double authentification désactivée, codes de secours supprimés, sessions révoquées.\n";
