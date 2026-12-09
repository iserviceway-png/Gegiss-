<?php
declare(strict_types=1);

/**
 * GEGISS — réception des rapports CSP (Content-Security-Policy-Report-Only). OBSERVATION UNIQUEMENT : ne bloque rien.
 *   POST /api/csp-report.php   (public : le navigateur n'envoie ni jeton ni cookie)
 * Réponse toujours 204. Les rapports sont nettoyés (pas de requête/fragment d'URL, pas d'extrait de code),
 * limités en débit, dédoublonnés, puis écrits dans storage/logs/csp-report.log (hors dossier web + .htaccess « Deny »).
 */
require __DIR__ . '/_init.php';

g_boot(['POST']);

if (g_rate_count('csp', 60) > 60) { http_response_code(204); exit; }     // anti-inondation : 60 rapports / min / IP

$len = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
if ($len > 16384) { http_response_code(204); exit; }                    // rapport CSP normal < 2 Ko
$raw = (string) file_get_contents('php://input', false, null, 0, 16385);
if ($raw === '' || strlen($raw) > 16384) { http_response_code(204); exit; }
try { $j = json_decode($raw, true, 8, JSON_THROW_ON_ERROR); } catch (JsonException) { http_response_code(204); exit; }
if (!is_array($j)) { http_response_code(204); exit; }

/* Deux formats : {"csp-report":{…}} (report-uri) ou [{"type":"csp-violation","body":{…}}] (Reporting API) */
$items = [];
if (isset($j['csp-report']) && is_array($j['csp-report'])) { $items[] = $j['csp-report']; }
elseif (array_is_list($j)) { foreach (array_slice($j, 0, 5) as $r) { if (is_array($r) && isset($r['body']) && is_array($r['body'])) { $items[] = $r['body']; } } }

/** URL → origine + chemin seulement (jamais de ?requête ni #fragment : ils peuvent contenir des jetons). */
$clean = static function ($u): string {
    $u = (string) $u;
    if ($u === '' || !preg_match('#^[a-z][a-z0-9+.-]*:#i', $u)) { return preg_replace('/[^\x21-\x7E]/', '?', substr($u, 0, 40)); }   // 'eval', 'inline', 'self'…
    $p = parse_url($u);
    if (!$p || empty($p['scheme'])) { return '?'; }
    if (in_array($p['scheme'], ['data', 'blob', 'about', 'javascript'], true)) { return $p['scheme'] . ':'; }
    return substr($p['scheme'] . '://' . ($p['host'] ?? '') . (isset($p['port']) ? ':' . $p['port'] : '') . ($p['path'] ?? ''), 0, 160);
};
$tok = static fn ($s, int $n = 60): string => preg_replace('/[^\x21-\x7E]/', '?', substr((string) $s, 0, $n));

$dir = g_env('CSP_REPORT_DIR', '');
if ($dir === '') {
    $d = __DIR__;
    for ($i = 0; $i < 5 && $dir === ''; $i++) {
        $d = dirname($d);
        if (is_file($d . '/config/bootstrap.php')) { $dir = $d . '/storage/logs'; }
    }
}
$cache = rtrim(sys_get_temp_dir(), '/\\') . '/gegiss_csp';

foreach ($items as $r) {
    $dirv = $tok($r['effective-directive'] ?? $r['effectiveDirective'] ?? $r['violated-directive'] ?? $r['violatedDirective'] ?? '');
    $blk  = $clean($r['blocked-uri'] ?? $r['blockedURL'] ?? '');
    $src  = $clean($r['source-file'] ?? $r['sourceFile'] ?? '');
    $doc  = $clean($r['document-uri'] ?? $r['documentURL'] ?? '');
    $line = (int) ($r['line-number'] ?? $r['lineNumber'] ?? 0);
    $disp = $tok($r['disposition'] ?? 'report', 10);
    if ($dirv === '') { continue; }

    // dédoublonnage : une même violation (directive + cible + fichier) n'est journalisée qu'une fois par heure et par IP
    $key = sha1(g_client_ip() . "|$dirv|$blk|$src|$doc");
    if (!is_dir($cache)) { @mkdir($cache, 0700, true); }
    $mark = $cache . '/' . $key;
    if (is_file($mark) && filemtime($mark) > time() - 3600) { continue; }
    @touch($mark);

    $rec = ['t' => gmdate('c'), 'ip' => g_client_ip(), 'dir' => $dirv, 'blocked' => $blk, 'doc' => $doc, 'src' => $src, 'line' => $line, 'disp' => $disp,
            'eval' => ($blk === 'eval' || str_contains($dirv, 'script-src') && in_array($blk, ['eval', 'wasm-eval'], true)) ? 1 : 0,
            'ua' => $tok($_SERVER['HTTP_USER_AGENT'] ?? '', 120)];
    $lineOut = json_encode($rec, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n";

    $ok = false;
    if ($dir !== '' && (is_dir($dir) || @mkdir($dir, 0750, true))) {
        $f = $dir . '/csp-report.log';
        if (is_file($f) && filesize($f) > 2097152) { @rename($f, $f . '.1'); }                // rotation simple : 2 Mo
        if (!is_file($dir . '/.htaccess')) { @file_put_contents($dir . '/.htaccess', "Require all denied\nDeny from all\n"); }
        $ok = @file_put_contents($f, $lineOut, FILE_APPEND | LOCK_EX) !== false;
        if ($ok) { @chmod($f, 0640); }
    }
    if (!$ok) { error_log('GEGISS-CSP ' . trim($lineOut)); }                                  // repli : journal PHP du serveur
}
http_response_code(204);
