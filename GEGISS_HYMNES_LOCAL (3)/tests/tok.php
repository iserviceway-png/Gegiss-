<?php
// Émet des jetons de session fédérale de TEST pour les ids de comptes donnés (usage : php tok.php 1 2 3)
putenv('GEGISS_ENV_FILE=' . (getenv('GEGISS_ENV_FILE') ?: __DIR__ . '/env.test'));
require dirname(__DIR__) . '/config/bootstrap.php';
require dirname(__DIR__) . '/config/fedauth.php';
$o = [];
foreach (array_slice($argv, 1) as $id) { $o[$id] = fed_issue_token((int) $id); }
echo json_encode($o);
