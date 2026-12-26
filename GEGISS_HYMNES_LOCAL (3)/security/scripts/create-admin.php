<?php
declare(strict_types=1);

/**
 * GEGISS — création d'un compte dans la table `users` (ligne de commande uniquement).
 *   php create-admin.php --login=admin --name="Nom Complet" [--role=admin] [--church=ID]
 * Le mot de passe est saisi sans écho (ou variable d'environnement GEGISS_ADMIN_PW, pour l'automatisation).
 * Stockage : Argon2id (ou bcrypt si indisponible). Le compte devra changer son mot de passe à la première connexion.
 * Utilise le compte DB du .env : il doit avoir le droit INSERT sur `users` (gegiss_app l'a).
 */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require dirname(__DIR__, 2) . '/config/db.php';

$o = getopt('', ['login:', 'name:', 'role::', 'church::', 'church-name::', 'super']);
$isSuper = array_key_exists('super', $o);
$login = strtolower(trim((string) ($o['login'] ?? '')));
$name  = trim((string) ($o['name'] ?? ''));
$role  = (string) ($o['role'] ?? 'admin');
$church = isset($o['church']) && $o['church'] !== false ? (int) $o['church'] : null;
if (!preg_match('/^[a-z0-9._-]{3,80}$/', $login) || mb_strlen($name) < 2) {
    fwrite(STDERR, "Usage : php create-admin.php --login=admin --name=\"Nom\" [--role=admin] [--church=ID | --church-name=\"Nom de l'église\" | --super]\n");
    exit(1);
}
$pw = getenv('GEGISS_ADMIN_PW') ?: '';
if ($pw === '') {
    fwrite(STDOUT, 'Mot de passe (12 caractères min.) : ');
    if (stripos(PHP_OS, 'WIN') !== 0) { system('stty -echo'); }
    $pw = rtrim((string) fgets(STDIN), "\r\n");
    if (stripos(PHP_OS, 'WIN') !== 0) { system('stty echo'); }
    fwrite(STDOUT, "\n");
}
if (mb_strlen($pw) < 12 || !preg_match('/[a-z]/', $pw) || !preg_match('/[A-Z]/', $pw) || !preg_match('/\d/', $pw)) {
    fwrite(STDERR, "Mot de passe trop faible : 12 caractères minimum, avec minuscule, majuscule et chiffre.\n");
    exit(1);
}
$hash = password_hash($pw, defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT);
$pdo = g_db();
$st = $pdo->prepare('SELECT id FROM roles WHERE code = ?'); $st->execute([$role]);
$roleId = $st->fetchColumn();
if (!$roleId) { fwrite(STDERR, "Rôle inconnu : $role (importez 02_seed)\n"); exit(1); }
$st = $pdo->prepare('SELECT 1 FROM users WHERE lower(login) = ?'); $st->execute([$login]);
if ($st->fetchColumn()) { fwrite(STDERR, "Ce login existe déjà.\n"); exit(1); }
if (!empty($o['church-name'])) { require_once dirname(__DIR__, 2) . '/config/bootstrap.php'; require_once dirname(__DIR__, 2) . '/config/userauth.php'; $church = ua_church($pdo, (string) $o['church-name']); }
$pdo->prepare('INSERT INTO users (login, password_hash, full_name, role_id, church_id, is_super, must_change_pw, password_changed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    ->execute([$login, $hash, $name, (int) $roleId, $isSuper ? null : $church, g_is_pg($pdo) ? ($isSuper ? 'true' : 'false') : ($isSuper ? 1 : 0), g_is_pg($pdo) ? 'true' : 1, gmdate('Y-m-d H:i:s')]);
fwrite(STDOUT, "Compte « $login » créé (rôle $role). Changement de mot de passe exigé à la première connexion.\n");
