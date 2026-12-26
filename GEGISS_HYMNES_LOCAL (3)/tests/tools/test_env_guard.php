<?php
// Teste le garde-fou local/production sans base de données. Usage : php tests/tools/test_env_guard.php
$ok = 0; $ko = 0;
$cases = [
 ['prod nominale',                         ['APP_ENV'=>'production','DB_NAME'=>'gegiss_prod','DB_HOST'=>'10.0.0.5','API_TOKEN'=>str_repeat('a',40),'FED_TOKEN_SECRET'=>str_repeat('b',48),'RELAY_KEY'=>str_repeat('c',24)], true],
 ['prod avec base de test refusée',        ['APP_ENV'=>'production','DB_NAME'=>'gegiss_test','API_TOKEN'=>str_repeat('a',40),'FED_TOKEN_SECRET'=>str_repeat('b',48),'RELAY_KEY'=>str_repeat('c',24)], false],
 ['prod avec base _local refusée',         ['APP_ENV'=>'production','DB_NAME'=>'gegiss_local','API_TOKEN'=>str_repeat('a',40),'FED_TOKEN_SECRET'=>str_repeat('b',48),'RELAY_KEY'=>str_repeat('c',24)], false],
 ['prod avec jeton de test refusée',       ['APP_ENV'=>'production','DB_NAME'=>'gegiss_prod','API_TOKEN'=>'testtoken1234567890testtoken1234567890','FED_TOKEN_SECRET'=>str_repeat('b',48),'RELAY_KEY'=>str_repeat('c',24)], false],
 ['prod avec courrier « log » refusée',    ['APP_ENV'=>'production','DB_NAME'=>'gegiss_prod','API_TOKEN'=>str_repeat('a',40),'FED_TOKEN_SECRET'=>str_repeat('b',48),'RELAY_KEY'=>str_repeat('c',24),'COURRIER_MAIL_TRANSPORT'=>'log'], false],
 ['local nominale (127.0.0.1)',            ['APP_ENV'=>'local','DB_NAME'=>'gegiss_local','DB_HOST'=>'127.0.0.1'], true],
 ['local nominale (localhost, _dev)',      ['APP_ENV'=>'local','DB_NAME'=>'gegiss_dev','DB_HOST'=>'localhost'], true],
 ['local nominale (socket)',               ['APP_ENV'=>'development','DB_NAME'=>'gegiss_t','DB_HOST'=>'/tmp'], true],
 ['local vers un serveur distant refusé',  ['APP_ENV'=>'local','DB_NAME'=>'gegiss_local','DB_HOST'=>'db.mon-eglise.org'], false],
 ['local vers IP privée distante refusé',  ['APP_ENV'=>'local','DB_NAME'=>'gegiss_local','DB_HOST'=>'192.168.1.20'], false],
 ['local vers la base prod (nom) refusé',  ['APP_ENV'=>'local','DB_NAME'=>'gegiss_prod','DB_HOST'=>'127.0.0.1'], false],
 ['APP_ENV inconnu refusé',                ['APP_ENV'=>'staging','DB_NAME'=>'gegiss_local'], false],
];
foreach ($cases as [$label, $env, $expect]) {
    foreach (['APP_ENV','DB_NAME','DB_HOST','API_TOKEN','FED_TOKEN_SECRET','RELAY_KEY','COURRIER_MAIL_TRANSPORT'] as $k) { putenv($k); }
    putenv('GEGISS_ENV_FILE=/nonexistent');
    foreach ($env as $k => $v) { putenv("$k=$v"); }
    require_once dirname(__DIR__, 2) . '/config/db.php';
    try { g_env_guard(); $passed = true; } catch (RuntimeException $e) { $passed = false; }
    if ($passed === $expect) { $ok++; echo "  ✓ $label\n"; } else { $ko++; echo "  ✗ $label\n"; }
}
echo "\n$ok/" . ($ok + $ko) . " contrôles réussis\n"; exit($ko ? 1 : 0);
