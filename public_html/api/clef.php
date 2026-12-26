<?php
declare(strict_types=1);

/**
 * GEGISS - « Clé d'application » automatique (OPTIONNELLE, désactivée par défaut).
 * Quand la variable d'environnement CLEF_AUTO=1 est définie, le site remet lui-même sa clé d'application (API_TOKEN) au navigateur
 * qui l'ouvre : plus aucun jeton à saisir sur un nouvel appareil. La sécurité repose alors sur les comptes (identifiant + mot de passe,
 * jeton de session, droits) et sur les limites d'essais. Pour revenir au mode « jeton saisi à la main » : supprimer CLEF_AUTO.
 *   GET -> {ok:true, base:"…/api/", token:"…"}   (même origine seulement, 40 appels / heure / adresse)
 */
require __DIR__ . '/_init.php';
g_boot(['GET']);
if (g_env('CLEF_AUTO') !== '1') {
    g_fail(404, 'Non activé.');
}
$tok = g_env('API_TOKEN');
if (strlen($tok) < 32) {
    g_fail(503, 'API non configurée.');
}
$host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
$origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
$site = (string) ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '');
$okOrigin = $origin === '' ? true : (strtolower((string) parse_url($origin, PHP_URL_HOST)) === preg_replace('/:\d+$/', '', $host));
if (($site !== '' && $site !== 'same-origin') || !$okOrigin) {
    g_security_log('clef_refusee');
    g_fail(403, 'Accès refusé.');
}
if (g_rate_count('clefauto', 3600, false) >= 40) {
    g_fail(429, 'Trop de demandes. Réessayez plus tard.');
}
g_rate_count('clefauto', 3600, true);
header('Cache-Control: no-store');
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
g_json(200, ['ok' => true, 'base' => ($https ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? '') . '/api/', 'token' => $tok]);
