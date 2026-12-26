<?php
declare(strict_types=1);

/**
 * GEGISS — API « Écouter les enseignements » (V1.87) : audios, PDF, pages HTML et APK publiés pour tous.
 * Authentification : Authorization: Bearer <API_TOKEN> (appareil) — sauf a=file (lecture publique par identifiant non devinable). La PUBLICATION exige en plus une session (X-User-Token) d'un administrateur ou du superadmin.
 *   GET  a=list[&church_id=][&voter=]      liste publique (sans connexion utilisateur)
 *   GET  a=file&pid=[&dl=1]                lecture en ligne (audio, PDF, HTML isolé) ou téléchargement (seulement si autorisé par l'administrateur) ; identifiant public non devinable
 *   POST a=save {record, church_id?}       crée / modifie un enseignement (administrateur)
 *   POST a=upload&tid=&name=[&church_id=]  corps = fichier brut (audio, pdf, html, apk ; 100 Mo max) (administrateur)
 *   POST a=delete {id, church_id?}         supprime l'enseignement (fichiers mis en corbeille, non détruits) (administrateur)
 *   POST a=delfile {pid}                   retire un fichier (mis en corbeille) (administrateur)
 *   POST a=vote {sid, voter, name, kind, comment}  impression / avis du public (limité par IP)
 *   POST a=delvote {id}                    modération d'un avis (administrateur)
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
final class EnError extends RuntimeException {}
$enPrev = set_exception_handler(static function (Throwable $e) use (&$enPrev): void { if ($e instanceof EnError) { g_fail($e->getCode() ?: 422, $e->getMessage()); } if (is_callable($enPrev)) { $enPrev($e); } else { throw $e; } });
$act = (string) ($_GET['a'] ?? '');
if (!($method === 'GET' && $act === 'file')) { g_require_auth(); }   // lecture d'un fichier : publique (la balise audio ne peut pas envoyer d'en-tête) ; l'identifiant public n'est pas devinable et le débit est limité
$pdo = g_db();

const EN_MAX_BYTES = 104857600;          // 100 Mo
const EN_VIDEO_MAX_MB = 500;             // vidéos : 500 Mo par défaut (variable ENSEIGNEMENTS_VIDEO_MAX_MB)
const EN_KINDS = ['AUDIO' => 'audio', 'PDF' => 'pdf', 'HTML' => 'html', 'APK' => 'apk'];
const EN_EXT = [
    'audio' => ['mp3' => 'audio/mpeg', 'm4a' => 'audio/mp4', 'm4b' => 'audio/mp4', 'mp4' => 'audio/mp4', 'aac' => 'audio/aac', 'wav' => 'audio/wav', 'ogg' => 'audio/ogg', 'oga' => 'audio/ogg', 'opus' => 'audio/ogg',
        'webm' => 'audio/webm', 'weba' => 'audio/webm', 'flac' => 'audio/flac', 'amr' => 'audio/amr', '3gp' => 'audio/3gpp', 'wma' => 'audio/x-ms-wma', 'aif' => 'audio/aiff', 'aiff' => 'audio/aiff'],
    'pdf' => ['pdf' => 'application/pdf'],
    'html' => ['html' => 'text/html; charset=utf-8', 'htm' => 'text/html; charset=utf-8'],
    'apk' => ['apk' => 'application/vnd.android.package-archive'],
    'video' => ['mp4' => 'video/mp4', 'm4v' => 'video/mp4', 'mov' => 'video/quicktime', 'webm' => 'video/webm', 'ogv' => 'video/ogg', '3gp' => 'video/3gpp'],
];
const EN_VOTES = ['joie' => 1, 'emotion' => 2, 'bon' => 3, 'mauvais' => 4];

function en_fail(int $code, string $msg): never { throw new EnError($msg, $code); }
function en_dir(): string
{
    $d = g_env('ENSEIGNEMENTS_STORAGE', dirname(__DIR__, 2) . '/storage/enseignements');
    if (!is_dir($d) && !@mkdir($d, 0750, true) && !is_dir($d)) { en_fail(503, 'Stockage des enseignements indisponible.'); }
    return rtrim($d, '/\\');
}
function en_publisher(PDO $pdo): array
{
    $U = ua_user($pdo);
    if (!$U['is_super'] && !($U['role'] === 'admin' && ua_can($U, 'enseign', 'add'))) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' enseignements.publish'); en_fail(403, 'Seuls l\'administrateur et le superadmin peuvent publier des enseignements.'); }
    return $U;
}
function en_need(array $U, string $action): void
{
    if (!ua_can($U, 'enseign', $action)) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' enseign.' . $action); en_fail(403, 'Accès refusé : droit « enseign / ' . $action . ' » non accordé.'); }
}
function en_txt($v, int $max): ?string { $s = trim((string) ($v ?? '')); return $s === '' ? null : mb_substr($s, 0, $max); }
function en_date($v): ?string
{
    $v = is_string($v) ? trim($v) : '';
    if ($v === '') { return null; }
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})/', $v, $m) || !checkdate((int) $m[2], (int) $m[3], (int) $m[1])) { en_fail(422, 'Date invalide.'); }
    return substr($v, 0, 10);
}
function en_url($v): ?string { $s = trim((string) ($v ?? '')); if ($s === '') { return null; } if (!preg_match('~^https?://\S{1,480}$~i', $s)) { en_fail(422, 'Lien invalide (http ou https).'); } return $s; }
function en_json($v): array { if (is_array($v)) { return $v; } $d = is_string($v) ? json_decode($v, true) : null; return is_array($d) ? $d : []; }
function en_find(PDO $pdo, int $church, string $legacy): ?array
{
    $r = g_query($pdo, 'SELECT * FROM teachings WHERE church_id = ? AND legacy_id = ?', [$church, $legacy])->fetch();
    return $r ?: null;
}
function en_prepare(array $rec): array
{
    $id = isset($rec['id']) ? (string) $rec['id'] : '';
    if (!preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $id)) { en_fail(422, 'Identifiant d\'enseignement invalide.'); }
    $titre = trim((string) ($rec['titre'] ?? ''));
    if (mb_strlen($titre) < 1 || mb_strlen($titre) > 200) { en_fail(422, 'Thème requis (200 caractères maximum).'); }
    $extra = ['nom' => en_txt($rec['nom'] ?? '', 255), 'url' => en_url($rec['url'] ?? ''), 'par' => en_txt($rec['par'] ?? '', 150)];
    return ['legacy' => $id, 'title' => $titre, 'speaker' => en_txt($rec['anim'] ?? '', 150), 'cat' => en_txt($rec['cat'] ?? '', 40), 'date' => en_date($rec['date'] ?? ''),
        'yt' => en_url($rec['yt'] ?? ''), 'dl' => !array_key_exists('dlOk', $rec) || $rec['dlOk'] !== false, 'by' => en_txt($rec['par'] ?? '', 150), 'extra' => json_encode($extra, JSON_UNESCAPED_UNICODE)];
}
function en_row_out(PDO $pdo, array $t, string $voter): array
{
    $files = g_query($pdo, 'SELECT legacy_id, kind, file_name, size_bytes, downloads, mime FROM teaching_documents WHERE teaching_id = ? ORDER BY id', [(int) $t['id']])->fetchAll();
    $cnt = ['joie' => 0, 'emotion' => 0, 'bon' => 0, 'mauvais' => 0]; $mine = null;
    $avis = [];
    foreach (g_query($pdo, 'SELECT id, voter, voter_name, kind, comment, created_at FROM teaching_votes WHERE teaching_id = ? ORDER BY id', [(int) $t['id']])->fetchAll() as $v) {
        $k = (string) $v['kind'];
        if (isset($cnt[$k])) { $cnt[$k]++; }
        if ($voter !== '' && $v['voter'] === $voter) { $mine = ['k' => $k, 'txt' => (string) $v['comment']]; }
        if (trim((string) $v['comment']) !== '') { $avis[] = ['id' => (int) $v['id'], 'nom' => (string) ($v['voter_name'] ?: 'Visiteur'), 'k' => $k, 'txt' => (string) $v['comment'], 'ts' => (string) $v['created_at']]; }
    }
    $ex = en_json($t['extra']);
    return ['sid' => (int) $t['id'], 'id' => (string) $t['legacy_id'], 'church_id' => (int) $t['church_id'], 'cat' => (string) $t['category'], 'titre' => (string) $t['title'], 'anim' => (string) $t['speaker'],
        'date' => (string) $t['teaching_date'], 'yt' => (string) $t['youtube_url'], 'url' => (string) ($ex['url'] ?? ''), 'nom' => (string) ($ex['nom'] ?? ''), 'par' => (string) ($t['created_by'] ?? ''),
        'dlOk' => filter_var($t['download_allowed'], FILTER_VALIDATE_BOOLEAN),
        'files' => array_map(static fn ($f) => ['pid' => (string) $f['legacy_id'], 'kind' => (string) $f['kind'], 'name' => (string) $f['file_name'], 'size' => (int) $f['size_bytes'], 'dl' => (int) $f['downloads']], $files),
        'votes' => $cnt, 'mine' => $mine, 'avis' => array_slice($avis, -50)];
}

/* ───────────────────────────── GET ───────────────────────────── */
if ($method === 'GET') {
    if ($act === 'list') {
        $voter = preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', (string) ($_GET['voter'] ?? '')) ? (string) $_GET['voter'] : '';
        $w = ''; $a = [];
        if (isset($_GET['church_id']) && $_GET['church_id'] !== '') { $w = ' WHERE t.church_id = ?'; $a[] = g_int($_GET['church_id'], 'church_id', 1, PHP_INT_MAX); }
        $rows = g_query($pdo, 'SELECT t.*, c.nom AS church_name FROM teachings t JOIN churches c ON c.id = t.church_id' . $w . ' ORDER BY t.teaching_date DESC NULLS LAST, t.id DESC LIMIT 500', $a)->fetchAll();
        $out = [];
        foreach ($rows as $t) { $o = en_row_out($pdo, $t, $voter); $o['egl'] = (string) $t['church_name']; $out[] = $o; }
        g_json(200, ['ok' => true, 'count' => count($out), 'enseignements' => $out]);
    }
    if ($act === 'file') {
        $pid = (string) ($_GET['pid'] ?? '');
        if (!preg_match('/^[a-f0-9]{32}$/', $pid)) { g_fail(404, 'Fichier introuvable.'); }
        if (g_rate_count('ens_file', 60) > 240) { g_fail(429, 'Trop de requêtes : patientez un instant.'); }
        $f = g_query($pdo, 'SELECT d.*, t.download_allowed, t.church_id FROM teaching_documents d JOIN teachings t ON t.id = d.teaching_id WHERE d.legacy_id = ?', [$pid])->fetch();
        if (!$f || !is_file((string) $f['storage_path'])) { g_fail(404, 'Fichier introuvable.'); }
        $path = (string) $f['storage_path']; $kind = (string) $f['kind'];
        $dl = !empty($_GET['dl']); $allowed = filter_var($f['download_allowed'], FILTER_VALIDATE_BOOLEAN);
        if (($dl || $kind === 'apk') && !$allowed) { g_fail(403, 'Le téléchargement de ce fichier n\'est pas autorisé par l\'administrateur.'); }
        $disp = ($dl || $kind === 'apk') ? 'attachment' : 'inline';
        $size = (int) filesize($path); $start = 0; $end = $size - 1; $code = 200;
        if ($size > 0 && isset($_SERVER['HTTP_RANGE']) && preg_match('/^bytes=(\d*)-(\d*)$/', (string) $_SERVER['HTTP_RANGE'], $m) && ($m[1] !== '' || $m[2] !== '')) {
            if ($m[1] === '') { $start = max(0, $size - (int) $m[2]); } else { $start = (int) $m[1]; if ($m[2] !== '') { $end = min($end, (int) $m[2]); } }
            if ($start > $end || $start >= $size) { header('Content-Range: bytes */' . $size); http_response_code(416); exit; }
            $code = 206;
        }
        if ($dl && $start === 0) { g_query($pdo, 'UPDATE teaching_documents SET downloads = downloads + 1 WHERE id = ?', [(int) $f['id']]); }
        $name = preg_replace('/[^A-Za-z0-9._ -]/', '_', (string) $f['file_name']) ?: 'enseignement';
        header_remove('Content-Security-Policy');
        header('Content-Type: ' . ((string) $f['mime'] ?: 'application/octet-stream'));
        header('X-Content-Type-Options: nosniff');
        header('Content-Disposition: ' . $disp . '; filename="' . $name . '"');
        header($kind === 'html' ? "Content-Security-Policy: sandbox; default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:" : "Content-Security-Policy: default-src 'none'; media-src 'self'; style-src 'unsafe-inline'; sandbox");
        header($dl || $kind === 'apk' ? 'Cache-Control: no-store' : 'Cache-Control: public, max-age=3600');
        header('Accept-Ranges: bytes');
        http_response_code($code);
        if ($code === 206) { header('Content-Range: bytes ' . $start . '-' . $end . '/' . $size); }
        header('Content-Length: ' . ($size > 0 ? $end - $start + 1 : 0));
        $fh = fopen($path, 'rb'); fseek($fh, $start); $left = $end - $start + 1;
        while ($left > 0 && !feof($fh)) { $chunk = fread($fh, min(65536, $left)); if ($chunk === false) { break; } echo $chunk; $left -= strlen($chunk); flush(); }
        fclose($fh); exit;
    }
    g_fail(404, 'Action inconnue.');
}

/* ───────────────────────────── POST ───────────────────────────── */
if ($act === 'vote') {
    $in = g_input(20000);
    if (g_rate_count('ens_vote', 600) > 60) { g_fail(429, 'Trop d\'impressions envoyées : patientez quelques minutes.'); }
    $sid = (int) ($in['sid'] ?? 0); $voter = (string) ($in['voter'] ?? '');
    if ($sid < 1 || !preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $voter)) { g_fail(422, 'Vote invalide.'); }
    $kind = (string) ($in['kind'] ?? ''); if ($kind !== '' && !isset(EN_VOTES[$kind])) { g_fail(422, 'Impression inconnue.'); }
    $comment = en_txt(strip_tags((string) ($in['comment'] ?? '')), 500); $name = en_txt(strip_tags((string) ($in['name'] ?? '')), 60);
    if (!g_query($pdo, 'SELECT 1 FROM teachings WHERE id = ?', [$sid])->fetchColumn()) { g_fail(404, 'Enseignement introuvable.'); }
    if ($kind === '' && $comment === null) { g_query($pdo, 'DELETE FROM teaching_votes WHERE teaching_id = ? AND voter = ?', [$sid, $voter]); g_json(200, ['ok' => true, 'removed' => true]); }
    $vv = [$kind !== '' ? EN_VOTES[$kind] : 0, $kind !== '' ? $kind : null, $comment, $name];
    $ex = g_query($pdo, 'SELECT id FROM teaching_votes WHERE teaching_id = ? AND voter = ?', [$sid, $voter])->fetchColumn();
    if ($ex) { g_query($pdo, 'UPDATE teaching_votes SET vote = ?, kind = ?, comment = ?, voter_name = ?, voted_at = CURRENT_TIMESTAMP WHERE id = ?', array_merge($vv, [(int) $ex])); }
    else { g_query($pdo, 'INSERT INTO teaching_votes (teaching_id, voter, vote, kind, comment, voter_name, voted_at) VALUES (?,?,?,?,?,?, CURRENT_TIMESTAMP)', array_merge([$sid, $voter], $vv)); }
    g_json(200, ['ok' => true]);
}

$U = en_publisher($pdo);
if ($act === 'delvote') {
    en_need($U, 'delete');
    $in = g_input(2000);
    $r = g_query($pdo, 'SELECT v.id, t.church_id FROM teaching_votes v JOIN teachings t ON t.id = v.teaching_id WHERE v.id = ?', [(int) ($in['id'] ?? 0)])->fetch();
    if (!$r) { g_fail(404, 'Avis introuvable.'); }
    if (ua_church_scope($U, (int) $r['church_id']) !== (int) $r['church_id']) { g_fail(403, 'Accès refusé.'); }
    g_query($pdo, 'DELETE FROM teaching_votes WHERE id = ?', [(int) $r['id']]);
    ua_audit($pdo, $U, 'enseignement_avis_supprime', 'teaching_votes', (string) $r['id'], []);
    g_json(200, ['ok' => true]);
}
if ($act === 'upload') {
    $church = ua_church_write($pdo, $U, $_GET['church_id'] ?? null);
    if ($church === null) { g_fail(422, 'Choisissez d\'abord l\'église concernée (church_id).'); }
    en_need($U, 'add');
    $t = en_find($pdo, $church, (string) ($_GET['tid'] ?? ''));
    if (!$t) { g_fail(404, 'Enseignement introuvable : enregistrez-le d\'abord (a=save).'); }
    $name = basename(str_replace('\\', '/', (string) ($_GET['name'] ?? '')));
    $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION)); $kind = null; $mime = null;
    $wantVideo = (string) ($_GET['kind'] ?? '') === 'video';
    foreach (EN_EXT as $k => $map) { if ($wantVideo !== ($k === 'video')) { continue; } if (isset($map[$ext])) { $kind = $k; $mime = $map[$ext]; break; } }
    if ($kind === null) { g_fail(415, $wantVideo ? 'Format vidéo non accepté (MP4, M4V, MOV, WebM, OGV ou 3GP).' : 'Type de fichier non accepté (audio, PDF, HTML ou APK seulement).'); }
    $maxB = $kind === 'video' ? (int) g_env('ENSEIGNEMENTS_VIDEO_MAX_MB', (string) EN_VIDEO_MAX_MB) * 1048576 : EN_MAX_BYTES;
    $maxL = $kind === 'video' ? (int) round($maxB / 1048576) . ' Mo' : '100 Mo';
    $len = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($len < 1) { g_fail(422, 'Fichier vide.'); }
    if ($len > $maxB) { g_fail(413, 'Fichier trop lourd (' . $maxL . ' maximum).'); }
    $pmS = trim((string) ini_get('post_max_size')); $pm = (int) $pmS * (['g' => 1073741824, 'm' => 1048576, 'k' => 1024][strtolower(substr($pmS, -1))] ?? 1);
    if ($kind === 'video' && $pm > 0 && $len > $pm) { g_fail(413, 'Le serveur limite les envois à ' . (int) round($pm / 1048576) . ' Mo (réglage PHP post_max_size) : demandez à l\'hébergeur de l\'augmenter ou compressez la vidéo.'); }
    $quota = (int) g_env('ENSEIGNEMENTS_QUOTA_MB', '2000') * 1048576;
    $used = (int) g_query($pdo, 'SELECT COALESCE(SUM(d.size_bytes),0) FROM teaching_documents d JOIN teachings t ON t.id = d.teaching_id WHERE t.church_id = ?', [$church])->fetchColumn();
    if ($used + $len > $quota) { g_fail(507, 'Espace de stockage de cette église plein.'); }
    $dir = en_dir() . '/' . $church; if (!is_dir($dir) && !@mkdir($dir, 0750, true) && !is_dir($dir)) { en_fail(503, 'Stockage indisponible.'); }
    $pid = bin2hex(random_bytes(16)); $dest = $dir . '/' . $pid . '.' . $ext; $tmp = $dest . '.part';
    $in = fopen('php://input', 'rb'); $out = fopen($tmp, 'wb'); $got = 0; $head = ''; $hash = hash_init('sha256');
    while (!feof($in)) {
        $chunk = fread($in, 65536); if ($chunk === false || $chunk === '') { break; }
        $got += strlen($chunk);
        if ($got > $maxB) { fclose($in); fclose($out); @unlink($tmp); g_fail(413, 'Fichier trop lourd (' . $maxL . ' maximum).'); }
        if (strlen($head) < 16) { $head .= substr($chunk, 0, 16 - strlen($head)); }
        hash_update($hash, $chunk); fwrite($out, $chunk);
    }
    fclose($in); fclose($out);
    if ($got < 1) { @unlink($tmp); g_fail(422, 'Fichier vide.'); }
    // contrôle du contenu réel (l'extension seule ne suffit pas)
    $bad = false; $h4 = substr($head, 0, 4);
    if ($kind === 'pdf') { $bad = substr($head, 0, 5) !== '%PDF-'; }
    elseif ($kind === 'apk') {
        $bad = $h4 !== "PK\x03\x04";
        if (!$bad) { $fh = fopen($tmp, 'rb'); fseek($fh, max(0, $got - 262144)); $tail = (string) fread($fh, 262144); fclose($fh); $bad = !str_contains($tail, 'AndroidManifest.xml'); }
    } elseif ($kind === 'video') {
        $bad = !(substr($head, 4, 4) === 'ftyp' || $h4 === "\x1A\x45\xDF\xA3" || $h4 === 'OggS');
    } elseif ($kind === 'html') {
        $fh = fopen($tmp, 'rb'); $s = (string) fread($fh, 65536); fclose($fh); $bad = str_contains($s, "\0");
    } else {
        $bad = in_array($h4, ["PK\x03\x04", '%PDF', "\x7fELF"], true) || str_starts_with($head, 'MZ') || stripos(ltrim($head), '<?ph') === 0 || stripos(ltrim($head), '<htm') === 0 || stripos(ltrim($head), '<!do') === 0;
    }
    if ($bad) { @unlink($tmp); g_security_log('enseignement_type_refuse', 'u=' . (int) $U['id'] . ' ' . $kind); g_fail(415, 'Le contenu du fichier ne correspond pas à son type (' . $kind . ').'); }
    rename($tmp, $dest); @chmod($dest, 0640);
    g_query($pdo, 'INSERT INTO teaching_documents (teaching_id, title, file_name, storage_path, mime, legacy_id, kind, size_bytes, sha256) VALUES (?,?,?,?,?,?,?,?,?)',
        [(int) $t['id'], $kind, mb_substr($name, 0, 255), $dest, $mime, $pid, $kind, $got, hash_final($hash)]);
    ua_audit($pdo, $U, 'enseignement_fichier_ajoute', 'teaching_documents', $pid, ['type' => $kind, 'octets' => $got]);
    g_json(201, ['ok' => true, 'pid' => $pid, 'kind' => $kind, 'size' => $got]);
}
if ($act === 'save') {
    $in = g_input(100000);
    $church = ua_church_write($pdo, $U, $in['church_id'] ?? null);
    if ($church === null) { g_fail(422, 'Choisissez d\'abord l\'église concernée : un compte global doit indiquer l\'église de l\'enseignement (church_id).'); }
    $rec = $in['record'] ?? null; if (!is_array($rec)) { g_fail(422, 'record requis.'); }
    $p = en_prepare($rec);
    $cur = en_find($pdo, $church, $p['legacy']);
    en_need($U, $cur ? 'edit' : 'add');
    if ($cur) {
        g_query($pdo, 'UPDATE teachings SET title=?, speaker=?, category=?, teaching_date=?, youtube_url=?, download_allowed=?, extra=? WHERE id=?', [$p['title'], $p['speaker'], $p['cat'], $p['date'], $p['yt'], $p['dl'] ? 'true' : 'false', $p['extra'], (int) $cur['id']]);
        ua_audit($pdo, $U, 'enseignement_modifie', 'teachings', $p['legacy'], []);
        g_json(200, ['ok' => true, 'created' => false, 'sid' => (int) $cur['id']]);
    }
    g_query($pdo, 'INSERT INTO teachings (church_id, title, speaker, category, teaching_date, youtube_url, download_allowed, created_by, extra, legacy_id) VALUES (?,?,?,?,?,?,?,?,?,?)',
        [$church, $p['title'], $p['speaker'], $p['cat'], $p['date'], $p['yt'], $p['dl'] ? 'true' : 'false', $p['by'] ?? $U['full_name'], $p['extra'], $p['legacy']]);
    $new = en_find($pdo, $church, $p['legacy']);
    ua_audit($pdo, $U, 'enseignement_publie', 'teachings', $p['legacy'], []);
    g_json(201, ['ok' => true, 'created' => true, 'sid' => (int) $new['id']]);
}
if ($act === 'delete' || $act === 'delfile') {
    en_need($U, 'delete');
    $in = g_input(5000);
    if ($act === 'delfile') {
        $f = g_query($pdo, 'SELECT d.id, d.storage_path, t.church_id FROM teaching_documents d JOIN teachings t ON t.id = d.teaching_id WHERE d.legacy_id = ?', [(string) ($in['pid'] ?? '')])->fetch();
        if (!$f) { g_fail(404, 'Fichier introuvable.'); }
        if (ua_church_scope($U, (int) $f['church_id']) !== (int) $f['church_id']) { g_fail(403, 'Accès refusé.'); }
        $files = [(string) $f['storage_path']]; g_query($pdo, 'DELETE FROM teaching_documents WHERE id = ?', [(int) $f['id']]);
    } else {
        $church = ua_church_write($pdo, $U, $in['church_id'] ?? null);
        if ($church === null) { g_fail(422, 'Choisissez d\'abord l\'église concernée (church_id).'); }
        $t = en_find($pdo, $church, (string) ($in['id'] ?? ''));
        if (!$t) { g_fail(404, 'Enseignement introuvable.'); }
        $files = array_column(g_query($pdo, 'SELECT storage_path FROM teaching_documents WHERE teaching_id = ?', [(int) $t['id']])->fetchAll(), 'storage_path');
        g_tx($pdo, function () use ($pdo, $U, $church, $t) {
            g_query($pdo, 'INSERT INTO data_trash (entity, entity_id, church_id, payload, deleted_by) VALUES (?,?,?,?,?)', ['enseignement', (string) $t['legacy_id'], $church, json_encode(['titre' => $t['title'], 'anim' => $t['speaker'], 'date' => $t['teaching_date']], JSON_UNESCAPED_UNICODE), (int) $U['id']]);
            g_query($pdo, 'DELETE FROM teachings WHERE id = ?', [(int) $t['id']]);
        });
        ua_audit($pdo, $U, 'enseignement_supprime', 'teachings', (string) $t['legacy_id'], []);
    }
    // les fichiers ne sont PAS détruits : déplacés dans « _corbeille » (récupérables)
    foreach ($files as $p) { if (is_file($p)) { $tr = dirname($p) . '/_corbeille'; if (!is_dir($tr)) { @mkdir($tr, 0750, true); } @rename($p, $tr . '/' . basename($p)); } }
    g_json(200, ['ok' => true]);
}
g_fail(404, 'Action inconnue.');
