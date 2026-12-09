<?php
declare(strict_types=1);

/**
 * GEGISS — API « Nos Hymnes » (V1.97) : UN fichier (application APK ou page HTML) par église, stocké sur le serveur.
 * Authentification : Authorization: Bearer <API_TOKEN> (appareil) — sauf a=file (lecture publique par identifiant non devinable).
 *   GET  a=info[&church_id=|&egl=<nom>]   fiche publique (nom, type, taille, date, pid) ; sans fichier : {fichier:null}
 *   GET  a=file&pid=                      lecture (HTML isolé) ou téléchargement (APK)
 *   POST a=upload&name=[&church_id=]      corps = fichier brut (.apk ou .html, 80 Mo max) ; REMPLACE le précédent (l'ancien est conservé dans « _corbeille »)
 *   POST a=delete {church_id?}            retire le fichier (copie conservée dans « _corbeille » + data_trash)
 * Droits : administrateur / superadmin, ou droit « pubcontent » (ajout / suppression) — même règle que l'écran.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
$act = (string) ($_GET['a'] ?? '');
if (!($method === 'GET' && $act === 'file')) { g_require_auth(); }
$pdo = g_db();

const HY_MAX_BYTES = 83886080;   // 80 Mo (limite de l'écran)
const HY_EXT = ['apk' => 'application/vnd.android.package-archive', 'html' => 'text/html; charset=utf-8', 'htm' => 'text/html; charset=utf-8'];

function hy_dir(): string
{
    $d = g_env('HYMNES_STORAGE', dirname(__DIR__, 2) . '/storage/hymnes');
    if (!is_dir($d) && !@mkdir($d, 0750, true) && !is_dir($d)) { g_fail(503, 'Stockage des hymnes indisponible.'); }
    return rtrim($d, '/\\');
}
function hy_need(array $U, string $action): void
{
    if ($U['is_super'] || ua_can($U, 'pubcontent', $action)) { return; }
    g_security_log('right_denied', 'u=' . (int) $U['id'] . ' hymnes.' . $action);
    g_fail(403, 'Accès refusé : droit « pubcontent / ' . $action . ' » non accordé.');
}
function hy_out(array $r): array
{
    return ['pid' => (string) $r['public_id'], 'nom' => (string) $r['file_name'], 'kind' => (string) $r['kind'], 'size' => (int) $r['size_bytes'],
        'date' => substr((string) $r['updated_at'], 0, 10), 'sha256' => (string) $r['sha256']];
}
function hy_trash_file(string $p): void
{
    if (is_file($p)) { $tr = dirname($p) . '/_corbeille'; if (!is_dir($tr)) { @mkdir($tr, 0750, true); } @rename($p, $tr . '/' . basename($p)); }
}

if ($method === 'GET') {
    if ($act === 'info') {
        $cid = null;
        if (isset($_GET['church_id']) && $_GET['church_id'] !== '') { $cid = g_int($_GET['church_id'], 'church_id', 1, PHP_INT_MAX); }
        elseif (trim((string) ($_GET['egl'] ?? '')) !== '') { $cid = (int) g_query($pdo, 'SELECT id FROM churches WHERE legacy_id = ?', ['egl:' . ua_norm(trim((string) $_GET['egl']))])->fetchColumn() ?: null; }
        if ($cid === null) { g_json(200, ['ok' => true, 'fichier' => null]); }
        $r = g_query($pdo, 'SELECT * FROM hymn_packages WHERE church_id = ?', [$cid])->fetch();
        g_json(200, ['ok' => true, 'church_id' => $cid, 'fichier' => $r ? hy_out($r) : null]);
    }
    if ($act === 'file') {
        $pid = (string) ($_GET['pid'] ?? '');
        if (!preg_match('/^[a-f0-9]{32}$/', $pid)) { g_fail(404, 'Fichier introuvable.'); }
        if (g_rate_count('hy_file', 60) > 120) { g_fail(429, 'Trop de requêtes : patientez un instant.'); }
        $f = g_query($pdo, 'SELECT * FROM hymn_packages WHERE public_id = ?', [$pid])->fetch();
        if (!$f || !is_file((string) $f['storage_path'])) { g_fail(404, 'Fichier introuvable.'); }
        $path = (string) $f['storage_path']; $kind = (string) $f['kind']; $size = (int) filesize($path);
        if ($kind === 'apk') { g_query($pdo, 'UPDATE hymn_packages SET downloads = downloads + 1 WHERE id = ?', [(int) $f['id']]); }
        $name = preg_replace('/[^A-Za-z0-9._ -]/', '_', (string) $f['file_name']) ?: 'hymnes';
        header_remove('Content-Security-Policy');
        header('Content-Type: ' . (string) $f['mime']);
        header('X-Content-Type-Options: nosniff');
        header('Content-Disposition: ' . ($kind === 'apk' ? 'attachment' : 'inline') . '; filename="' . $name . '"');
        header("Content-Security-Policy: sandbox; default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data:; media-src data:");
        header('Cache-Control: no-store');
        header('Content-Length: ' . $size);
        $fh = fopen($path, 'rb'); while (!feof($fh)) { $c = fread($fh, 65536); if ($c === false) { break; } echo $c; flush(); } fclose($fh); exit;
    }
    g_fail(404, 'Action inconnue.');
}

/* ───────────────────────────── POST ───────────────────────────── */
$U = ua_user($pdo);
if ($act === 'upload') {
    $church = ua_church_write($pdo, $U, $_GET['church_id'] ?? null);
    if ($church === null) { g_fail(422, 'Choisissez d\'abord l\'église concernée (church_id).'); }
    hy_need($U, 'add');
    $name = basename(str_replace('\\', '/', (string) ($_GET['name'] ?? '')));
    $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    if (!isset(HY_EXT[$ext])) { g_fail(415, 'Type de fichier non accepté (.apk ou .html seulement).'); }
    $kind = $ext === 'apk' ? 'apk' : 'html'; $mime = HY_EXT[$ext];
    $len = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($len < 1) { g_fail(422, 'Fichier vide.'); }
    if ($len > HY_MAX_BYTES) { g_fail(413, 'Fichier trop lourd (80 Mo maximum).'); }
    $dir = hy_dir() . '/' . $church; if (!is_dir($dir) && !@mkdir($dir, 0750, true) && !is_dir($dir)) { g_fail(503, 'Stockage indisponible.'); }
    $pid = bin2hex(random_bytes(16)); $dest = $dir . '/' . $pid . '.' . ($kind === 'apk' ? 'apk' : 'html'); $tmp = $dest . '.part';
    $in = fopen('php://input', 'rb'); $out = fopen($tmp, 'wb'); $got = 0; $head = ''; $hash = hash_init('sha256');
    while (!feof($in)) {
        $chunk = fread($in, 65536); if ($chunk === false || $chunk === '') { break; }
        $got += strlen($chunk);
        if ($got > HY_MAX_BYTES) { fclose($in); fclose($out); @unlink($tmp); g_fail(413, 'Fichier trop lourd (80 Mo maximum).'); }
        if (strlen($head) < 16) { $head .= substr($chunk, 0, 16 - strlen($head)); }
        hash_update($hash, $chunk); fwrite($out, $chunk);
    }
    fclose($in); fclose($out);
    if ($got < 1) { @unlink($tmp); g_fail(422, 'Fichier vide.'); }
    $bad = false;   // contrôle du contenu réel (l'extension seule ne suffit pas)
    if ($kind === 'apk') {
        $bad = substr($head, 0, 4) !== "PK\x03\x04";
        if (!$bad) { $fh = fopen($tmp, 'rb'); fseek($fh, max(0, $got - 262144)); $tail = (string) fread($fh, 262144); fclose($fh); $bad = !str_contains($tail, 'AndroidManifest.xml'); }
    } else {
        $fh = fopen($tmp, 'rb'); $s = (string) fread($fh, 65536); fclose($fh); $bad = str_contains($s, "\0");
    }
    if ($bad) { @unlink($tmp); g_security_log('hymnes_type_refuse', 'u=' . (int) $U['id'] . ' ' . $kind); g_fail(415, 'Le contenu du fichier ne correspond pas à son type (' . $kind . ').'); }
    rename($tmp, $dest); @chmod($dest, 0640);
    $old = g_query($pdo, 'SELECT id, storage_path FROM hymn_packages WHERE church_id = ?', [$church])->fetch();
    $sha = hash_final($hash);
    g_tx($pdo, function () use ($pdo, $old, $church, $kind, $name, $dest, $mime, $got, $sha, $pid, $U) {
        if ($old) { g_query($pdo, 'DELETE FROM hymn_packages WHERE id = ?', [(int) $old['id']]); }
        g_query($pdo, 'INSERT INTO hymn_packages (church_id, kind, file_name, storage_path, mime, size_bytes, sha256, public_id, uploaded_by) VALUES (?,?,?,?,?,?,?,?,?)',
            [$church, $kind, mb_substr($name, 0, 255), $dest, $mime, $got, $sha, $pid, (int) $U['id']]);
    });
    if ($old) { hy_trash_file((string) $old['storage_path']); }
    ua_audit($pdo, $U, $old ? 'hymnes_remplace' : 'hymnes_ajoute', 'hymn_packages', $pid, ['type' => $kind, 'octets' => $got]);
    g_json($old ? 200 : 201, ['ok' => true, 'fichier' => ['pid' => $pid, 'nom' => mb_substr($name, 0, 255), 'kind' => $kind, 'size' => $got, 'date' => gmdate('Y-m-d'), 'sha256' => $sha]]);
}
if ($act === 'delete') {
    $in = g_input(5000);
    $church = ua_church_write($pdo, $U, $in['church_id'] ?? null);
    if ($church === null) { g_fail(422, 'Choisissez d\'abord l\'église concernée (church_id).'); }
    hy_need($U, 'delete');
    $r = g_query($pdo, 'SELECT * FROM hymn_packages WHERE church_id = ?', [$church])->fetch();
    if (!$r) { g_fail(404, 'Aucun fichier « Nos Hymnes » pour cette église.'); }
    g_tx($pdo, function () use ($pdo, $r, $church, $U) {
        g_query($pdo, 'INSERT INTO data_trash (entity, entity_id, church_id, payload, deleted_by) VALUES (?,?,?,?,?)', ['hymnes', (string) $r['public_id'], $church, json_encode(['nom' => $r['file_name'], 'kind' => $r['kind'], 'size' => (int) $r['size_bytes'], 'sha256' => $r['sha256']], JSON_UNESCAPED_UNICODE), $U['id']]);
        g_query($pdo, 'DELETE FROM hymn_packages WHERE id = ?', [(int) $r['id']]);
    });
    hy_trash_file((string) $r['storage_path']);
    ua_audit($pdo, $U, 'hymnes_supprime', 'hymn_packages', (string) $r['public_id'], []);
    g_json(200, ['ok' => true]);
}
g_fail(404, 'Action inconnue.');
