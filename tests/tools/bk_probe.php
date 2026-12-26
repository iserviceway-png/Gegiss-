<?php
// Sonde de test : déchiffre un fichier de sauvegarde avec la clé de l'environnement indiqué (GEGISS_ENV_FILE). Sortie : OK ou ECHEC.
require dirname(__DIR__, 2) . '/public_html/api/_init.php';
require dirname(__DIR__, 2) . '/config/backupcrypt.php';
[, $file, $uid, $church, $kind, $author, $ts] = $argv;
$p = bk_decrypt((string) file_get_contents($file), bk_aad($uid, (int) $church, $kind, (int) $author, (int) $ts));
echo $p === null ? "ECHEC\n" : "OK\n";
