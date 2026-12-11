<?php
declare(strict_types=1);

/**
 * GEGISS — Appels (V1.104) : configuration ICE fournie par le serveur.
 * La signalisation (offre/réponse) passe déjà par le relais serveur (db.calls). Ce fichier ajoute le relais média :
 *   GET a=ice    → {iceServers:[{urls,username?,credential?}], ttl, turn}   (compte connecté exigé)
 *   GET a=status → {turn, mode, stun, hotes}                                 (aucun secret)
 * .env :
 *   CALL_STUN_URLS = stun:hote:3478,stun:autre:3478        (défaut : STUN publics Google)
 *   TURN_URLS      = turn:hote:3478?transport=udp,turns:hote:5349?transport=tcp
 *   TURN_SECRET    = secret partagé coturn (static-auth-secret) → identifiants TEMPORAIRES signés (HMAC-SHA1), jamais le secret
 *   TURN_TTL       = durée de validité en secondes (défaut 3600, 300–86400)
 *   ou TURN_USERNAME / TURN_PASSWORD = identifiants fixes (moins sûr : visibles du navigateur)
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET']);
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
$act = (string) ($_GET['a'] ?? 'ice');
if (g_env('CALLS_ENABLED', '0') !== '1') { g_fail(503, 'Ce service n\'est pas encore configuré, merci d\'entrer en contact avec l\'administrateur système.'); }   // appels Gegiss DÉSACTIVÉS (CALLS_ENABLED=1 pour réactiver) ; la messagerie n'est pas concernée

/** @return string[] URL valides (stun:/stuns:/turn:/turns:) */
function ap_urls(string $raw, array $schemes): array
{
    $out = [];
    foreach (explode(',', $raw) as $u) {
        $u = trim($u);
        if ($u !== '' && preg_match('/^(' . implode('|', $schemes) . '):[A-Za-z0-9.\-\[\]:]+(\?transport=(udp|tcp))?$/i', $u) === 1) { $out[] = $u; }
    }
    return array_values(array_unique($out));
}

/** Réglage d'appel : variable d'environnement, sinon fichier config/turn.ini (créé par CONFIGURER_TURN.bat). */
function ap_cfg(string $k, string $d = ''): string
{
    $v = g_env($k, '');
    if ($v !== '') { return $v; }
    static $ini = null;
    if ($ini === null) {
        $ini = [];
        $f = dirname(__DIR__, 2) . '/config/turn.ini';
        if (is_file($f)) { $a = @parse_ini_file($f, false, INI_SCANNER_RAW); if (is_array($a)) { $ini = $a; } }
    }
    $x = isset($ini[$k]) ? trim((string) $ini[$k], " \t\"'") : '';
    return $x !== '' ? $x : $d;
}

$stun = ap_urls(ap_cfg('CALL_STUN_URLS', 'stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302'), ['stun', 'stuns']);
$turn = ap_urls(ap_cfg('TURN_URLS'), ['turn', 'turns']);
$secret = ap_cfg('TURN_SECRET');
$ttl = max(300, min(86400, (int) ap_cfg('TURN_TTL', '3600')));
$fixedU = ap_cfg('TURN_USERNAME');
$fixedP = ap_cfg('TURN_PASSWORD');
$mode = !$turn ? 'none' : ($secret !== '' ? 'ephemeral' : ($fixedU !== '' && $fixedP !== '' ? 'static' : 'none'));

if ($act === 'status') {
    $hosts = [];
    foreach ($turn as $u) { $hosts[] = (string) preg_replace('/^[a-z]+:|\?.*$/i', '', $u); }
    g_json(200, ['ok' => true, 'turn' => $mode !== 'none', 'mode' => $mode, 'stun' => count($stun), 'hotes' => array_values(array_unique($hosts))]);
}
if ($act !== 'ice') { g_fail(404, 'Action inconnue.'); }

$servers = [];
if ($stun) { $servers[] = ['urls' => $stun]; }
if ($mode === 'ephemeral') {
    $user = (string) (time() + $ttl) . ':' . (int) $U['id'];
    $servers[] = ['urls' => $turn, 'username' => $user, 'credential' => base64_encode(hash_hmac('sha1', $user, $secret, true))];
} elseif ($mode === 'static') {
    $servers[] = ['urls' => $turn, 'username' => $fixedU, 'credential' => $fixedP];
}
header('Cache-Control: no-store');
g_json(200, ['ok' => true, 'iceServers' => $servers, 'ttl' => $mode === 'ephemeral' ? $ttl : 3600, 'turn' => $mode !== 'none']);
