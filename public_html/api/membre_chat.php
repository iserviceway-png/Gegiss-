<?php
declare(strict_types=1);

/**
 * GEGISS — Messagerie de l'Espace Membre (nouveau fichier, n'altère aucun module existant).
 * Fils de discussion :
 *   s|<église>|<canal>|<membre>   canal = pasteur | secretariat | finance   (membre ↔ personnel de SON église)
 *   d|<a>|<b>                     discussion directe entre deux membres (même église ou églises différentes)
 *   g|<église>                    groupe de l'église
 * MEMBRE (en-tête X-Member-Token) :
 *   GET  a=threads                       → mes fils + dernier message + non lus
 *   GET  a=msgs&thread=&after=           → messages d'un fil (après un identifiant)
 *   POST a=send {thread, type, text, payload}  type = text | sticker | voice | image
 *   GET  a=search&q=                     → membres (nom + église SEULEMENT) du serveur central, 3 lettres minimum
 *   POST a=open {member}                 → ouvre (ou crée) la discussion directe
 *   GET  a=call_status                   → appels disponibles ? (CALLS_ENABLED=1 + relais TURN configuré)
 * PERSONNEL (en-tête X-User-Token, droit « membres » ou « finance » de SON église) :
 *   GET  a=staff_threads · GET a=staff_msgs&thread= · POST a=staff_send {thread, text}
 * Tables créées au besoin (gm_chat, gm_chat_read) ; aucune table existante n'est modifiée.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/memberauth.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$act = (string) ($_GET['a'] ?? '');
const GC_CHANNELS = ['pasteur' => 'Pasteur', 'secretariat' => 'Secrétariat', 'finance' => 'Finance (Trésorerie)'];
const GC_TYPES = ['text', 'sticker', 'voice', 'image'];
const GC_MAX_PAYLOAD = 450000;   // ~330 Ko de média

function gc_now(): string { return gmdate('Y-m-d H:i:s'); }

function gc_schema(PDO $pdo): void
{
    static $done = false;
    if ($done) { return; }
    $done = true;
    $pg = g_is_pg($pdo); $id = $pg ? 'BIGSERIAL PRIMARY KEY' : 'BIGINT AUTO_INCREMENT PRIMARY KEY'; $ts = $pg ? 'TIMESTAMPTZ' : 'TIMESTAMP';
    try {
        $pdo->exec("CREATE TABLE IF NOT EXISTS gm_chat (id $id, thread VARCHAR(90) NOT NULL, church_id BIGINT NOT NULL, sender_kind VARCHAR(1) NOT NULL, sender_id BIGINT NOT NULL, sender_name VARCHAR(150) NOT NULL, mtype VARCHAR(10) NOT NULL, body TEXT, payload TEXT, created_at $ts NOT NULL DEFAULT CURRENT_TIMESTAMP)");
        $pdo->exec("CREATE INDEX IF NOT EXISTS idx_gm_chat_thread ON gm_chat (thread, id)");
        $pdo->exec("CREATE TABLE IF NOT EXISTS gm_chat_read (thread VARCHAR(90) NOT NULL, reader_kind VARCHAR(1) NOT NULL, reader_id BIGINT NOT NULL, last_id BIGINT NOT NULL DEFAULT 0, PRIMARY KEY (thread, reader_kind, reader_id))");
    } catch (Throwable $e) { error_log('[GEGISS] gc_schema: ' . $e->getMessage()); }
}

/** Lecture temporaire hors cloisonnement d'église (recherche centrale, nom du correspondant) : le cloisonnement du membre est rétabli juste après. */
function gc_all(PDO $pdo, int $church, callable $fn)
{
    if (!g_is_pg($pdo)) { return $fn(); }
    g_query($pdo, "SELECT set_config('app.scope', 'all', false)");
    try { return $fn(); } finally { ma_scope($pdo, $church); }
}

function gc_fmt(array $r): array
{
    return ['id' => (int) $r['id'], 'de' => $r['sender_kind'] . ':' . (int) $r['sender_id'], 'nom' => $r['sender_name'], 'type' => $r['mtype'], 'texte' => (string) $r['body'], 'media' => $r['payload'] !== null && $r['payload'] !== '' ? (string) $r['payload'] : null, 'date' => (string) $r['created_at']];
}

/** Le membre a-t-il le droit d'accéder à ce fil ? */
function gc_member_thread_ok(string $t, array $M): bool
{
    $p = explode('|', $t);
    $ch = (int) $M['church_id']; $id = (int) $M['id'];
    if ($p[0] === 's' && count($p) === 4) { return (int) $p[1] === $ch && isset(GC_CHANNELS[$p[2]]) && (int) $p[3] === $id; }
    if ($p[0] === 'd' && count($p) === 3) { return ((int) $p[1] === $id || (int) $p[2] === $id) && (int) $p[1] < (int) $p[2]; }
    if ($p[0] === 'g' && count($p) === 2) { return (int) $p[1] === $ch; }
    return false;
}

function gc_insert(PDO $pdo, string $thread, int $church, string $kind, int $sid, string $name, string $type, string $body, ?string $payload): int
{
    $sql = 'INSERT INTO gm_chat (thread, church_id, sender_kind, sender_id, sender_name, mtype, body, payload, created_at) VALUES (?,?,?,?,?,?,?,?,?)';
    $args = [$thread, $church, $kind, $sid, mb_substr($name, 0, 150), $type, $body, $payload, gc_now()];
    if (g_is_pg($pdo)) { return (int) g_query($pdo, $sql . ' RETURNING id', $args)->fetchColumn(); }
    g_query($pdo, $sql, $args);
    return (int) $pdo->lastInsertId();
}

function gc_clean(array $in): array
{
    $type = (string) ($in['type'] ?? 'text');
    if (!in_array($type, GC_TYPES, true)) { g_fail(422, 'Type de message invalide.'); }
    $text = mb_substr(trim((string) ($in['text'] ?? '')), 0, 4000);
    $payload = null;
    if ($type === 'text' && $text === '') { g_fail(422, 'Message vide.'); }
    if ($type === 'sticker') {
        $e = mb_substr((string) ($in['text'] ?? ''), 0, 200);
        $j = json_decode($e, true);
        if (!is_array($j) || !isset($j[0], $j[1], $j[2]) || !preg_match('/^#[0-9a-fA-F]{6},#[0-9a-fA-F]{6}$/', (string) $j[2])) { g_fail(422, 'Sticker invalide.'); }
        $text = json_encode([mb_substr((string) $j[0], 0, 12), mb_substr((string) $j[1], 0, 40), (string) $j[2]], JSON_UNESCAPED_UNICODE);
    }
    if ($type === 'voice' || $type === 'image') {
        $payload = (string) ($in['payload'] ?? '');
        $okp = $type === 'voice' ? '#^data:audio/[a-z0-9.+-]+(;codecs=[a-z0-9.,-]+)?;base64,[A-Za-z0-9+/=]+$#i' : '#^data:image/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$#i';
        if ($payload === '' || strlen($payload) > GC_MAX_PAYLOAD || !preg_match($okp, $payload)) { g_fail(422, $type === 'voice' ? 'Note vocale trop longue ou invalide.' : 'Image trop lourde ou invalide.'); }
        $text = $type === 'voice' ? (string) max(1, min(600, (int) ($in['text'] ?? 1))) : '';
    }
    return [$type, $text, $payload];
}

gc_schema($pdo);

/* ───────────── Côté PERSONNEL ───────────── */
if (str_starts_with($act, 'staff_')) {
    $U = ua_user($pdo);
    $cid = ua_church_scope($U, $_GET['church_id'] ?? null);
    if ($cid === null) { g_fail(422, 'church_id requis.'); }
    $canFin = ua_can($U, 'finance', 'view'); $canMem = ua_can($U, 'membres', 'view');
    if (!$canFin && !$canMem) { g_fail(403, 'Accès refusé.'); }
    $okChan = static fn (string $c): bool => $c === 'finance' ? $canFin : $canMem;
    if ($act === 'staff_threads' && $method === 'GET') {
        $rows = g_query($pdo, "SELECT thread, MAX(id) AS last_id, COUNT(*) AS n FROM gm_chat WHERE church_id = ? AND thread LIKE 's|%' GROUP BY thread ORDER BY MAX(id) DESC LIMIT 200", [$cid])->fetchAll();
        $out = [];
        foreach ($rows as $r) {
            $p = explode('|', (string) $r['thread']);
            if (count($p) !== 4 || !$okChan($p[2])) { continue; }
            $l = g_query($pdo, 'SELECT * FROM gm_chat WHERE id = ?', [(int) $r['last_id']])->fetch();
            $nm = g_query($pdo, 'SELECT full_name FROM members WHERE id = ? AND church_id = ?', [(int) $p[3], $cid])->fetchColumn();
            $out[] = ['thread' => $r['thread'], 'canal' => $p[2], 'canal_nom' => GC_CHANNELS[$p[2]] ?? $p[2], 'membre' => (string) $nm, 'dernier' => $l ? gc_fmt($l) : null, 'attend_reponse' => $l && $l['sender_kind'] === 'm'];
        }
        g_json(200, ['ok' => true, 'fils' => $out]);
    }
    $t = (string) ($_GET['thread'] ?? ($method === 'POST' ? (g_input()['thread'] ?? '') : ''));
    $p = explode('|', $t);
    if (count($p) !== 4 || $p[0] !== 's' || (int) $p[1] !== $cid || !isset(GC_CHANNELS[$p[2]]) || !$okChan($p[2])) { g_fail(403, 'Fil non autorisé.'); }
    if ($act === 'staff_msgs' && $method === 'GET') {
        $after = max(0, (int) ($_GET['after'] ?? 0));
        $rows = g_query($pdo, 'SELECT * FROM gm_chat WHERE thread = ? AND id > ? ORDER BY id LIMIT 200', [$t, $after])->fetchAll();
        g_json(200, ['ok' => true, 'messages' => array_map('gc_fmt', $rows)]);
    }
    if ($act === 'staff_send' && $method === 'POST') {
        $in = g_input();
        $text = mb_substr(trim((string) ($in['text'] ?? '')), 0, 4000);
        if ($text === '') { g_fail(422, 'Message vide.'); }
        if (g_rate_count('gcstaff', 60, false) >= 60) { g_fail(429, 'Trop de messages.'); }
        g_rate_count('gcstaff', 60, true);
        $id = gc_insert($pdo, $t, $cid, 'u', (int) $U['id'], (string) ($U['full_name'] ?? $U['login'] ?? GC_CHANNELS[$p[2]]), 'text', $text, null);
        try { g_query($pdo, 'INSERT INTO member_notifications (member_id, church_id, source, type, title, message, is_read) VALUES (?,?,?,?,?,?,?)', [(int) $p[3], $cid, 'chat', 'message', 'Réponse : ' . GC_CHANNELS[$p[2]], mb_substr($text, 0, 140), false]); } catch (Throwable $e) { /* notification facultative */ }
        g_json(201, ['ok' => true, 'id' => $id]);
    }
    g_fail(404, 'Action inconnue.');
}

/* ───────────── Côté MEMBRE ───────────── */
$M = ma_member($pdo);
$ch = (int) $M['church_id']; $me = (int) $M['id'];
require_once dirname(__DIR__, 2) . '/config/transferlock.php'; tl_guard($pdo, $me);

if ($act === 'call_status' && $method === 'GET') {
    $on = g_env('CALLS_ENABLED', '0') === '1';
    $turn = g_env('TURN_URLS', '') !== '' || is_file(dirname(__DIR__, 2) . '/config/turn.ini');
    g_json(200, ['ok' => true, 'actif' => $on && $turn, 'calls' => $on, 'turn' => $turn]);
}

if ($act === 'threads' && $method === 'GET') {
    $out = [];
    $lastOf = static function (string $t) use ($pdo): ?array { $l = g_query($pdo, 'SELECT * FROM gm_chat WHERE thread = ? ORDER BY id DESC LIMIT 1', [$t])->fetch(); return $l ?: null; };
    $unread = static function (string $t) use ($pdo, $me): int {
        $r = g_query($pdo, "SELECT last_id FROM gm_chat_read WHERE thread = ? AND reader_kind = 'm' AND reader_id = ?", [$t, $me])->fetchColumn();
        return (int) g_query($pdo, "SELECT COUNT(*) FROM gm_chat WHERE thread = ? AND id > ? AND NOT (sender_kind = 'm' AND sender_id = ?)", [$t, (int) $r, $me])->fetchColumn();
    };
    foreach (GC_CHANNELS as $c => $label) {
        $t = "s|$ch|$c|$me"; $l = $lastOf($t);
        $out[] = ['thread' => $t, 'type' => 'staff', 'canal' => $c, 'nom' => $label, 'dernier' => $l ? gc_fmt($l) : null, 'non_lus' => $unread($t)];
    }
    $t = "g|$ch"; $l = $lastOf($t);
    $out[] = ['thread' => $t, 'type' => 'group', 'nom' => 'Membres de mon église', 'dernier' => $l ? gc_fmt($l) : null, 'non_lus' => $unread($t)];
    $ds = g_query($pdo, "SELECT thread, MAX(id) AS lid FROM gm_chat WHERE thread LIKE 'd|%' AND (thread LIKE ? OR thread LIKE ?) GROUP BY thread ORDER BY MAX(id) DESC LIMIT 100", ['d|' . $me . '|%', 'd|%|' . $me])->fetchAll();
    foreach ($ds as $r) {
        $p = explode('|', (string) $r['thread']);
        if (!gc_member_thread_ok((string) $r['thread'], $M)) { continue; }
        $peer = (int) $p[1] === $me ? (int) $p[2] : (int) $p[1];
        $info = gc_all($pdo, $ch, static function () use ($pdo, $peer) { return g_query($pdo, 'SELECT m.full_name, c.nom FROM members m LEFT JOIN churches c ON c.id = m.church_id WHERE m.id = ?', [$peer])->fetch(); });
        $l = g_query($pdo, 'SELECT * FROM gm_chat WHERE id = ?', [(int) $r['lid']])->fetch();
        $out[] = ['thread' => (string) $r['thread'], 'type' => 'member', 'nom' => $info ? (string) $info['full_name'] : 'Membre', 'eglise' => $info ? (string) ($info['nom'] ?? '') : '', 'dernier' => $l ? gc_fmt($l) : null, 'non_lus' => $unread((string) $r['thread'])];
    }
    g_json(200, ['ok' => true, 'fils' => $out]);
}

/* MAJ 19/12 : liste des membres de MON église (nom seulement), pour écrire à un membre sans chercher. */
if ($act === 'members' && $method === 'GET') {
    $rows = gc_all($pdo, $ch, static function () use ($pdo, $ch, $me) {
        return g_query($pdo, "SELECT id, full_name FROM members WHERE church_id = ? AND id <> ? AND COALESCE(status, '') NOT IN ('Transféré', 'Décédé', 'Radié', 'Exclu') ORDER BY full_name LIMIT 2000", [$ch, $me])->fetchAll();
    });
    $out = [];
    foreach ($rows as $r) { $n = trim((string) $r['full_name']); if ($n !== '') { $out[] = ['id' => (int) $r['id'], 'nom' => $n]; } }
    g_json(200, ['ok' => true, 'membres' => $out]);
}

if ($act === 'search' && $method === 'GET') {
    $q = trim((string) ($_GET['q'] ?? ''));
    if (mb_strlen($q) < 3 || mb_strlen($q) > 60) { g_fail(422, 'Tapez au moins 3 lettres.'); }
    if (g_rate_count('gcsearch', 300, false) >= 40) { g_fail(429, 'Trop de recherches : patientez quelques minutes.'); }
    g_rate_count('gcsearch', 300, true);
    $rows = gc_all($pdo, $ch, static function () use ($pdo, $q, $me) {
        return g_query($pdo, 'SELECT m.id, m.full_name, m.church_id, c.nom FROM members m LEFT JOIN churches c ON c.id = m.church_id WHERE lower(m.full_name) LIKE lower(?) AND m.id <> ? ORDER BY (m.church_id IS NULL), m.full_name LIMIT 30', ['%' . g_like($q) . '%', $me])->fetchAll();
    });
    $out = [];
    foreach ($rows as $r) {
        if (!ma_active($pdo, (int) $r['id'])) { continue; }
        $out[] = ['id' => (int) $r['id'], 'nom' => (string) $r['full_name'], 'eglise' => (string) ($r['nom'] ?? ''), 'meme_eglise' => (int) $r['church_id'] === $ch];
        if (count($out) >= 15) { break; }
    }
    g_json(200, ['ok' => true, 'membres' => $out]);   // jamais de téléphone, adresse ni autre donnée
}

if ($act === 'open' && $method === 'POST') {
    $in = g_input();
    $peer = g_int($in['member'] ?? null, 'member');
    if ($peer === $me) { g_fail(422, 'Choisissez un autre membre.'); }
    $ok = gc_all($pdo, $ch, static function () use ($pdo, $peer) { return g_query($pdo, 'SELECT 1 FROM members WHERE id = ?', [$peer])->fetchColumn(); });
    if (!$ok) { g_fail(404, 'Membre introuvable.'); }
    g_json(200, ['ok' => true, 'thread' => 'd|' . min($me, $peer) . '|' . max($me, $peer)]);
}

if ($act === 'msgs' && $method === 'GET') {
    $t = (string) ($_GET['thread'] ?? '');
    if (!gc_member_thread_ok($t, $M)) { g_fail(403, 'Fil non autorisé.'); }
    $after = max(0, (int) ($_GET['after'] ?? 0));
    $rows = g_query($pdo, 'SELECT * FROM gm_chat WHERE thread = ? AND id > ? ORDER BY id LIMIT 200', [$t, $after])->fetchAll();
    if ($rows) {
        $last = (int) end($rows)['id'];
        if (g_query($pdo, "SELECT 1 FROM gm_chat_read WHERE thread = ? AND reader_kind = 'm' AND reader_id = ?", [$t, $me])->fetchColumn()) { g_query($pdo, "UPDATE gm_chat_read SET last_id = ? WHERE thread = ? AND reader_kind = 'm' AND reader_id = ? AND last_id < ?", [$last, $t, $me, $last]); }
        else { g_query($pdo, "INSERT INTO gm_chat_read (thread, reader_kind, reader_id, last_id) VALUES (?,?,?,?)", [$t, 'm', $me, $last]); }
    }
    g_json(200, ['ok' => true, 'moi' => 'm:' . $me, 'messages' => array_map('gc_fmt', $rows)]);
}

if ($act === 'send' && $method === 'POST') {
    $in = g_input(600000);
    $t = (string) ($in['thread'] ?? '');
    if (!gc_member_thread_ok($t, $M)) { g_fail(403, 'Fil non autorisé.'); }
    if (g_rate_count('gcsend', 60, false) >= 40) { g_fail(429, 'Trop de messages : patientez une minute.'); }
    g_rate_count('gcsend', 60, true);
    [$type, $text, $payload] = gc_clean($in);
    $id = gc_insert($pdo, $t, $ch, 'm', $me, (string) $M['full_name'], $type, $text, $payload);
    g_json(201, ['ok' => true, 'id' => $id]);
}

/* ───────────── MAJ 18/12 : appels vocaux entre membres (signalisation ; actifs seulement si CALLS_ENABLED=1) ───────────── */
if (in_array($act, ['call_ice', 'call_sig', 'call_poll', 'call_incoming'], true)) {
    if (g_env('CALLS_ENABLED', '0') !== '1') { g_fail(503, 'Ce service n\'est pas encore configuré, merci d\'entrer en contact avec l\'administrateur système.'); }
    $pg = g_is_pg($pdo); $idc = $pg ? 'BIGSERIAL PRIMARY KEY' : 'BIGINT AUTO_INCREMENT PRIMARY KEY'; $tsc = $pg ? 'TIMESTAMPTZ' : 'TIMESTAMP';
    try { $pdo->exec("CREATE TABLE IF NOT EXISTS gm_call_sig (id $idc, thread VARCHAR(90) NOT NULL, from_id BIGINT NOT NULL, kind VARCHAR(10) NOT NULL, data TEXT, created_at $tsc NOT NULL DEFAULT CURRENT_TIMESTAMP)"); } catch (Throwable $e) { error_log('[GEGISS] gm_call_sig: ' . $e->getMessage()); }
    $cut = gmdate('Y-m-d H:i:s', time() - 600);
    if ($act === 'call_ice' && $method === 'GET') {
        $cfg = static function (string $k, string $d = ''): string {
            $v = g_env($k, ''); if ($v !== '') { return $v; }
            static $ini = null;
            if ($ini === null) { $ini = []; $f = dirname(__DIR__, 2) . '/config/turn.ini'; if (is_file($f)) { $a = @parse_ini_file($f, false, INI_SCANNER_RAW); if (is_array($a)) { $ini = $a; } } }
            $x = isset($ini[$k]) ? trim((string) $ini[$k], " \t\"'") : ''; return $x !== '' ? $x : $d;
        };
        $urls = static function (string $raw, array $sc): array {
            $o = []; foreach (explode(',', $raw) as $u) { $u = trim($u); if ($u !== '' && preg_match('/^(' . implode('|', $sc) . '):[A-Za-z0-9.\-\[\]:]+(\?transport=(udp|tcp))?$/i', $u) === 1) { $o[] = $u; } }
            return array_values(array_unique($o));
        };
        $stun = $urls($cfg('CALL_STUN_URLS', 'stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302'), ['stun', 'stuns']);
        $turn = $urls($cfg('TURN_URLS'), ['turn', 'turns']); $secret = $cfg('TURN_SECRET'); $ttl = max(300, min(86400, (int) $cfg('TURN_TTL', '3600')));
        $srv = []; if ($stun) { $srv[] = ['urls' => $stun]; }
        if ($turn && $secret !== '') { $u = (string) (time() + $ttl) . ':m' . $me; $srv[] = ['urls' => $turn, 'username' => $u, 'credential' => base64_encode(hash_hmac('sha1', $u, $secret, true))]; }
        elseif ($turn && $cfg('TURN_USERNAME') !== '' && $cfg('TURN_PASSWORD') !== '') { $srv[] = ['urls' => $turn, 'username' => $cfg('TURN_USERNAME'), 'credential' => $cfg('TURN_PASSWORD')]; }
        header('Cache-Control: no-store');
        g_json(200, ['ok' => true, 'iceServers' => $srv, 'turn' => (bool) $turn]);
    }
    if ($act === 'call_sig' && $method === 'POST') {
        $in = g_input(40000); $t = (string) ($in['thread'] ?? ''); $k = (string) ($in['kind'] ?? '');
        if (!str_starts_with($t, 'd|') || !gc_member_thread_ok($t, $M)) { g_fail(403, 'Appel non autorisé.'); }
        if (!in_array($k, ['offer', 'answer', 'ice', 'hangup'], true)) { g_fail(422, 'Signal invalide.'); }
        if (g_rate_count('gccall', 60, false) >= 240) { g_fail(429, 'Trop de signaux : patientez.'); }
        g_rate_count('gccall', 60, true);
        $d = mb_substr((string) ($in['data'] ?? ''), 0, 20000);
        try { g_query($pdo, 'DELETE FROM gm_call_sig WHERE created_at < ?', [$cut]); } catch (Throwable $e) {}
        g_query($pdo, 'INSERT INTO gm_call_sig (thread, from_id, kind, data, created_at) VALUES (?,?,?,?,?)', [$t, $me, $k, $d, gc_now()]);
        g_json(201, ['ok' => true]);
    }
    if ($act === 'call_poll' && $method === 'GET') {
        $t = (string) ($_GET['thread'] ?? ''); if (!str_starts_with($t, 'd|') || !gc_member_thread_ok($t, $M)) { g_fail(403, 'Appel non autorisé.'); }
        $rows = g_query($pdo, 'SELECT id, kind, data FROM gm_call_sig WHERE thread = ? AND id > ? AND from_id <> ? AND created_at > ? ORDER BY id LIMIT 100', [$t, max(0, (int) ($_GET['after'] ?? 0)), $me, $cut])->fetchAll();
        g_json(200, ['ok' => true, 'signaux' => array_map(static fn ($r) => ['id' => (int) $r['id'], 'kind' => $r['kind'], 'data' => (string) $r['data']], $rows)]);
    }
    if ($act === 'call_incoming' && $method === 'GET') {
        $since = gmdate('Y-m-d H:i:s', time() - 40);
        $o = g_query($pdo, "SELECT id, thread, from_id FROM gm_call_sig WHERE kind = 'offer' AND from_id <> ? AND created_at > ? AND (thread LIKE ? OR thread LIKE ?) ORDER BY id DESC LIMIT 5", [$me, $since, 'd|' . $me . '|%', 'd|%|' . $me])->fetchAll();
        foreach ($o as $r) {
            if (!gc_member_thread_ok((string) $r['thread'], $M)) { continue; }
            $fin = g_query($pdo, "SELECT 1 FROM gm_call_sig WHERE thread = ? AND id > ? AND kind IN ('answer','hangup')", [(string) $r['thread'], (int) $r['id']])->fetchColumn();
            if ($fin) { continue; }
            $nm = gc_all($pdo, $ch, static function () use ($pdo, $r) { return g_query($pdo, 'SELECT full_name FROM members WHERE id = ?', [(int) $r['from_id']])->fetchColumn(); });
            g_json(200, ['ok' => true, 'appel' => ['thread' => (string) $r['thread'], 'offre' => (int) $r['id'], 'de' => (string) ($nm ?: 'Membre')]]);
        }
        g_json(200, ['ok' => true, 'appel' => null]);
    }
    g_fail(405, 'Méthode non autorisée.');
}

g_fail(404, 'Action inconnue.');
