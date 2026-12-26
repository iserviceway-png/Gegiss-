<?php
// GEGISS - test d'envoi de messagerie : php outils/test-messagerie.php adresse@exemple.com
$root = dirname(__DIR__);
require $root . '/config/bootstrap.php';
require $root . '/config/courrier.php';
$to = $argv[1] ?? '';
if (!filter_var($to, FILTER_VALIDATE_EMAIL)) { fwrite(STDERR, "Usage : php outils/test-messagerie.php adresse@exemple.com\n"); exit(2); }
$c = cr_mail_conf();
echo "Serveur : {$c['host']}:{$c['port']} ({$c['secure']}) - utilisateur : " . ($c['user'] !== '' ? $c['user'] : '(aucun)') . "\n";
if (function_exists('openssl_get_cert_locations')) { $o = cr_ssl_opts($c['host']); echo 'Certificats racine : ' . ($o['cafile'] ?? '(magasin par defaut)') . "\n"; }
try {
    cr_smtp_send($to, 'GEGISS : test de messagerie', "Si vous lisez ce message, la messagerie de GEGISS fonctionne.\n", $c, '<test-' . bin2hex(random_bytes(4)) . '@gegiss>');
    echo "OK : message envoye a $to\n";
} catch (Throwable $e) { echo 'ECHEC : ' . $e->getMessage() . "\n"; exit(1); }
