<?php
declare(strict_types=1);

/**
 * GEGISS — reprendre l'accès à un compte existant (ligne de commande uniquement).
 *   php security/scripts/reset-password.php --login=admin            → demande le nouveau mot de passe (sans écho) et reprend le compte
 *   php security/scripts/reset-password.php --liste                  → liste les comptes (login, rôle, actif, verrouillé) SANS aucun mot de passe
 * Effet : nouveau mot de passe (12 caractères min., majuscule, minuscule, chiffre), compte réactivé et déverrouillé (verrou du compte ET limite par adresse levés), changement exigé à la première connexion.
 * Rien d'autre n'est modifié ; l'ancien mot de passe n'est pas récupérable (il n'est stocké que sous forme d'empreinte).
 * Mot de passe saisi sans écho, ou variable d'environnement GEGISS_ADMIN_PW. Jamais écrit dans un fichier.
 */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require dirname(__DIR__, 2) . '/config/db.php';
$o = getopt('', ['login::', 'liste', 'verifier', 'eglises']);
$pdo = g_db(); $pg = g_is_pg($pdo);
if (isset($o['eglises'])) {   /* lecture seule : églises connues du serveur (id, nom) et nombre de fiches membres de chacune */
    $n = 0;
    foreach ($pdo->query('SELECT c.id, c.nom, (SELECT COUNT(*) FROM members m WHERE m.church_id = c.id) AS fiches FROM churches c ORDER BY c.nom') as $c) { $n++; echo str_pad((string) $c['id'], 6) . str_pad((string) $c['nom'], 45) . $c['fiches'] . " fiche(s)\n"; }
    echo $n === 0 ? "AUCUNE église enregistrée sur le serveur.\n" : "$n église(s) sur le serveur.\n";
    exit(0);
}
if (isset($o['liste'])) {
    foreach ($pdo->query('SELECT u.login, r.code AS role, u.is_active, u.is_super, u.failed_attempts, u.locked_until FROM users u LEFT JOIN roles r ON r.id = u.role_id ORDER BY u.id') as $u) {
        echo str_pad((string) $u['login'], 28) . str_pad((string) $u['role'], 14) . ($u['is_super'] ? 'GLOBAL ' : '       ') . (($u['is_active'] ? true : false) ? 'actif   ' : 'INACTIF ') . ($u['locked_until'] ? 'verrouillé jusqu\'à ' . $u['locked_until'] : '') . "\n";
    }
    exit(0);
}
$login = strtolower(trim((string) ($o['login'] ?? '')));
if (isset($o['verifier'])) {   /* contrôle sans rien modifier : la base utilisée, et si GEGISS_ADMIN_PW est bien le mot de passe enregistré */
    $st = $pdo->prepare('SELECT password_hash, is_active, locked_until, failed_attempts FROM users WHERE lower(login) = ?'); $st->execute([$login]); $r = $st->fetch();
    echo 'Base utilisée par ce script : ' . g_env('DB_NAME', '?') . ' sur ' . g_env('DB_HOST', '?') . ' (' . g_env('DB_DRIVER', '?') . ")\n";
    if (!$r) { echo "Compte « $login » : INTROUVABLE dans cette base.\n"; exit(1); }
    $t = getenv('GEGISS_ADMIN_PW') ?: '';
    echo "Compte « $login » : " . ($r['is_active'] ? 'actif' : 'INACTIF') . ', essais ratés ' . (int) $r['failed_attempts'] . ($r['locked_until'] ? ', verrouillé jusqu\'à ' . $r['locked_until'] : ', non verrouillé') . "\n";
    echo $t === '' ? "Définissez d'abord GEGISS_ADMIN_PW pour tester un mot de passe.\n" : ('Le mot de passe testé ' . (password_verify($t, (string) $r['password_hash']) ? 'CORRESPOND' : 'NE CORRESPOND PAS') . " à celui enregistré.\n");
    exit(0);
}
if ($login === '') { fwrite(STDERR, "Usage : php reset-password.php --login=VOTRE_LOGIN   (ou --liste pour voir les comptes)\n"); exit(1); }
$st = $pdo->prepare('SELECT id FROM users WHERE lower(login) = ?'); $st->execute([$login]);
$id = $st->fetchColumn();
if (!$id) { fwrite(STDERR, "Compte introuvable. Voir la liste : php security/scripts/reset-password.php --liste\n"); exit(1); }
$pw = getenv('GEGISS_ADMIN_PW') ?: '';
if ($pw === '') {
    fwrite(STDOUT, 'Nouveau mot de passe (12 caractères min.) : ');
    if (stripos(PHP_OS, 'WIN') !== 0) { system('stty -echo'); }
    $pw = rtrim((string) fgets(STDIN), "\r\n");
    if (stripos(PHP_OS, 'WIN') !== 0) { system('stty echo'); }
    fwrite(STDOUT, "\n");
    fwrite(STDOUT, 'Retapez-le pour confirmer : ');
    if (stripos(PHP_OS, 'WIN') !== 0) { system('stty -echo'); }
    $pw2 = rtrim((string) fgets(STDIN), "\r\n");
    if (stripos(PHP_OS, 'WIN') !== 0) { system('stty echo'); }
    fwrite(STDOUT, "\n");
    if ($pw !== $pw2) { fwrite(STDERR, "Les deux saisies diffèrent : rien n'a été modifié. Recommencez.\n"); exit(1); }
}
if (mb_strlen($pw) < 12 || !preg_match('/[a-z]/', $pw) || !preg_match('/[A-Z]/', $pw) || !preg_match('/\d/', $pw)) {
    fwrite(STDERR, "Mot de passe trop faible : 12 caractères minimum, avec minuscule, majuscule et chiffre.\n"); exit(1);
}
$hash = password_hash($pw, defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT);
$T = $pg ? 'true' : '1'; $F = $pg ? 'false' : '0';
$pdo->prepare("UPDATE users SET password_hash = ?, is_active = $T, must_change_pw = $T, failed_attempts = 0, locked_until = NULL, password_changed_at = ? WHERE id = ?")
    ->execute([$hash, gmdate('Y-m-d H:i:s'), (int) $id]);
$pdo->prepare('DELETE FROM login_attempts WHERE lower(login) = ?')->execute([$login]);
/* Limite par adresse (30 essais / 15 min) : fichiers du dossier temporaire de PHP — on les efface aussi */
foreach (glob(rtrim(sys_get_temp_dir(), '/\\') . DIRECTORY_SEPARATOR . 'gegiss_rl' . DIRECTORY_SEPARATOR . '*') ?: [] as $f) { if (is_file($f)) { @unlink($f); } }
try { $pdo->prepare("DELETE FROM blocked_ips WHERE ip IN ('127.0.0.1','::1')")->execute(); } catch (Throwable $e) {}
fwrite(STDOUT, "Compte « $login » : nouveau mot de passe enregistré, compte actif et déverrouillé. Connectez-vous, puis choisissez votre mot de passe définitif (exigé).\n");
