<?php
// Usage : php security/scripts/verifier-env.php [chemin/.env]  — vérifie la configuration de production.
$f = $argv[1] ?? __DIR__ . '/../../.env';
if (!is_file($f)) { fwrite(STDERR, "ERREUR: .env introuvable ($f)\n"); exit(2); }
$e = [];
foreach (file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $l) {
    if ($l[0] === '#' || !str_contains($l, '=')) continue;
    [$k, $v] = explode('=', $l, 2); $e[trim($k)] = trim($v, " \t\"'");
}
$bad = 0; $warn = 0;
$must = function (bool $ok, string $m) use (&$bad) { echo ($ok ? "OK    " : "ERREUR ") . $m . "\n"; if (!$ok) $bad++; };
$soft = function (bool $ok, string $m) use (&$warn) { echo ($ok ? "OK    " : "AVERT ") . $m . "\n"; if (!$ok) $warn++; };
$must(($e['APP_ENV'] ?? '') === 'production', 'APP_ENV=production');
$must(!in_array(strtolower($e['APP_DEBUG'] ?? '0'), ['1', 'true', 'on'], true), 'APP_DEBUG désactivé');
foreach (['API_TOKEN', 'FED_TOKEN_SECRET', 'BACKUP_ENC_KEY'] as $k) {
    $v = $e[$k] ?? '';
    $must(strlen($v) >= 32 && !preg_match('/changeme|change_me|exemple|example|xxxx|0000|test/i', $v), "$k présent, ≥ 32 car., non factice");
}
$must(strlen($e['DB_PASS'] ?? $e['DB_PASSWORD'] ?? '') >= 16, 'Mot de passe BDD ≥ 16 car.');
$soft(in_array($e['DB_SSLMODE'] ?? '', ['require', 'verify-ca', 'verify-full'], true), 'DB_SSLMODE = require ou plus (Supabase/hébergé)');
$soft(!preg_match('/sandbox|test|demo/i', $e['MOMO_MODE'] ?? ''), 'MOMO_MODE n\'est pas sandbox');
$soft(empty($e['SUPERADMIN_IPS']) ? false : true, 'SUPERADMIN_IPS défini (liste blanche IP du superadmin, optionnel)');
$perm = fileperms($f) & 0777; $soft(($perm & 0044) === 0, sprintf('.env non lisible par tous (%o)', $perm));
echo "\nRésultat : $bad erreur(s), $warn avertissement(s)\n"; exit($bad ? 1 : 0);
