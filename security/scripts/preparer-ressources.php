<?php
/**
 * GEGISS — prépare les ressources externes vérifiées (à lancer UNE fois, sur une machine connectée à Internet : le serveur ou votre PC XAMPP).
 *   php security/scripts/preparer-ressources.php            → tout
 *   php security/scripts/preparer-ressources.php --face     → empreintes SHA-384 de face-api (écrit public_html/assets/js/face-sri.js)
 *   php security/scripts/preparer-ressources.php --font     → police Plus Jakarta Sans en local (public_html/assets/fonts/)
 *   option : --pub=/chemin/vers/public_html
 * Sécurité : chaque fichier face-api est téléchargé depuis DEUX miroirs indépendants (jsDelivr + unpkg) ; si les empreintes
 * ne sont pas identiques, rien n'est écrit. Si vous êtes hors ligne, rien n'est modifié et l'application reste fonctionnelle
 * (mode facial local, police système).
 */
$args = array_slice($argv, 1);
$pub = null; $flags = [];
foreach ($args as $a) { if (str_starts_with($a, '--pub=')) { $pub = substr($a, 6); } else { $flags[$a] = 1; } }
$root = dirname(__DIR__, 2);
if ($pub === null) { $pub = is_dir($root . '/public_html') ? $root . '/public_html' : $root; }
if (!is_file($pub . '/index.html')) { fwrite(STDERR, "ERREUR : index.html introuvable dans $pub (utilisez --pub=...)\n"); exit(2); }
$doFace = isset($flags['--face']) || !isset($flags['--font']);
$doFont = isset($flags['--font']) || !isset($flags['--face']);

function http_get(string $url, string $ua = 'GEGISS-prepare/1.0'): string
{
    if (function_exists('curl_init')) {
        $c = curl_init($url);
        curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 3, CURLOPT_CONNECTTIMEOUT => 15, CURLOPT_TIMEOUT => 120, CURLOPT_USERAGENT => $ua, CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS | CURLPROTO_HTTP]);
        $b = curl_exec($c); $code = (int) curl_getinfo($c, CURLINFO_HTTP_CODE); $err = curl_error($c); curl_close($c);
        if ($b === false || $code !== 200) { throw new RuntimeException("Téléchargement impossible ($url) : " . ($err ?: "HTTP $code")); }
        return (string) $b;
    }
    $ctx = stream_context_create(['http' => ['timeout' => 120, 'user_agent' => $ua, 'follow_location' => 1], 'ssl' => ['verify_peer' => true, 'verify_peer_name' => true]]);
    $b = @file_get_contents($url, false, $ctx);
    if ($b === false) { throw new RuntimeException("Téléchargement impossible ($url) : activez l'extension curl ou allow_url_fopen"); }
    return $b;
}
function sri384(string $bytes): string { return 'sha384-' . base64_encode(hash('sha384', $bytes, true)); }
$status = 0;

/* ───────── 1. face-api : empreintes ───────── */
if ($doFace) {
    try {
        $ver = '1.7.13';
        $A = rtrim(getenv('GEGISS_FACE_A') ?: "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@$ver", '/') . '/';
        $B = rtrim(getenv('GEGISS_FACE_B') ?: "https://unpkg.com/@vladmandic/face-api@$ver", '/') . '/';
        $files = ['dist/face-api.js', 'model/tiny_face_detector_model-weights_manifest.json', 'model/face_landmark_68_model-weights_manifest.json', 'model/face_recognition_model-weights_manifest.json'];
        $hash = [];
        $todo = $files;
        for ($i = 0; $i < count($todo); $i++) {
            $f = $todo[$i];
            $a = http_get($A . $f); $b = http_get($B . $f);
            if (!hash_equals(sri384($a), sri384($b))) { throw new RuntimeException("Les deux miroirs donnent des fichiers DIFFÉRENTS pour $f : abandon (rien n'est écrit)."); }
            $hash[$f] = sri384($a);
            if (str_ends_with($f, '-weights_manifest.json')) {
                $m = json_decode($a, true);
                foreach ((array) $m as $grp) { foreach ((array) ($grp['paths'] ?? []) as $p) { $q = 'model/' . basename((string) $p); if (!in_array($q, $todo, true)) { $todo[] = $q; } } }
            }
            echo "  face-api  OK  $f\n";
        }
        ksort($hash);
        $js = "/* GEGISS — empreintes SHA-384 de face-api (script + modèles). NE PAS MODIFIER À LA MAIN.\n   Généré le " . gmdate('Y-m-d H:i') . " UTC par security/scripts/preparer-ressources.php (2 miroirs concordants). */\n"
            . 'window.GEGISS_FACE_SRI=' . json_encode(['version' => $ver, 'algo' => 'SHA-384', 'files' => $hash], JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) . ";\n";
        @mkdir($pub . '/assets/js', 0755, true);
        if (file_put_contents($pub . '/assets/js/face-sri.js', $js) === false) { throw new RuntimeException('Écriture impossible : ' . $pub . '/assets/js/face-sri.js'); }
        echo "=> face-sri.js écrit (" . count($hash) . " empreintes). Rechargez l'application (Ctrl+F5).\n";
    } catch (Throwable $e) { fwrite(STDERR, 'FACE-API : ' . $e->getMessage() . "\n  (rien n'a été modifié : l'application utilise le mode facial local)\n"); $status = 1; }
}

/* ───────── 2. police Plus Jakarta Sans en local ───────── */
if ($doFont) {
    try {
        $cssUrl = getenv('GEGISS_FONT_CSS') ?: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap';
        $css = http_get($cssUrl, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
        if (!preg_match_all('/(\/\*[^*]*\*\/\s*)?@font-face\s*\{[^}]*\}/s', $css, $blocks)) { throw new RuntimeException('CSS de police inattendu.'); }
        $dir = $pub . '/assets/fonts'; @mkdir($dir, 0755, true);
        $out = "/* Police « Plus Jakarta Sans » hébergée en local (licence SIL OFL) — générée le " . gmdate('Y-m-d') . " par preparer-ressources.php */\n";
        $n = 0;
        foreach ($blocks[0] as $blk) {
            if (!preg_match('/url\((https?:\/\/[^)]+\.woff2)\)/', $blk, $u)) { continue; }
            $bin = http_get($u[1]);
            if (strlen($bin) < 1000 || substr($bin, 0, 4) !== 'wOF2') { throw new RuntimeException('Fichier de police invalide : ' . $u[1]); }
            $name = 'plus-jakarta-sans-' . substr(sha1($bin), 0, 10) . '.woff2';
            file_put_contents($dir . '/' . $name, $bin);
            $out .= str_replace($u[1], $name, $blk) . "\n"; $n++;
            echo "  police    OK  $name\n";
        }
        if ($n === 0) { throw new RuntimeException('Aucune police trouvée.'); }
        file_put_contents($dir . '/plus-jakarta-sans.css', $out);
        echo "=> $n fichier(s) de police installé(s) dans assets/fonts/.\n";
    } catch (Throwable $e) { fwrite(STDERR, 'POLICE : ' . $e->getMessage() . "\n  (rien n'a été modifié : police système utilisée)\n"); $status = 1; }
}
exit($status);
