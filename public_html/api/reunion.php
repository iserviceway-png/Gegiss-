<?php
declare(strict_types=1);

/**
 * GEGISS — Réunions en ligne du comité (codes individuels, salle, demande de parole, micro, compte rendu réservé).
 * Tables créées au premier appel (reunion_sessions, reunion_codes, reunion_signals).
 *
 * Personnel (compte GEGISS) : a=create | list | codes | add_member | regen | status | report_set | report_get | live
 * Participant (code individuel, sans compte) : a=join | poll | hand | mic | signal | mod | report | report_set_mod | leave
 * Un code = un membre du comité (module « Membres du comité »). Le compte rendu n'est servi qu'avec un code valide ou à un compte autorisé.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
$act = (string) ($_GET['a'] ?? '');
const RU_PUBLIC = ['join', 'poll', 'hand', 'mic', 'signal', 'mod', 'report', 'report_set_mod', 'leave', 'status_public'];
const RU_ROLES = ['admin', 'admin_limite', 'secretaire', 'pasteur', 'ancien', 'ancien1', 'ancien_sup', 'tresorier'];
$public = in_array($act, RU_PUBLIC, true);
if (!$public) { g_require_auth(); }
$pdo = g_db();
$pg = g_is_pg($pdo);

const RU_DDL = ['pg' => [<<<'SQL'
CREATE TABLE IF NOT EXISTS "reunion_sessions" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT,
  "titre" VARCHAR(250) NOT NULL,
  "date_at" VARCHAR(40),
  "status" VARCHAR(12) NOT NULL DEFAULT 'ouverte',
  "report" TEXT,
  "communique" TEXT,
  "created_by" VARCHAR(160),
  "created_at" BIGINT NOT NULL DEFAULT 0
);
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS "reunion_codes" (
  "id" BIGSERIAL PRIMARY KEY,
  "session_id" BIGINT NOT NULL,
  "code" VARCHAR(20) NOT NULL UNIQUE,
  "mid" VARCHAR(64),
  "nom" VARCHAR(160) NOT NULL,
  "poste" VARCHAR(160),
  "role" VARCHAR(12) NOT NULL DEFAULT 'membre',
  "token" VARCHAR(64),
  "joined_at" BIGINT NOT NULL DEFAULT 0,
  "last_seen" BIGINT NOT NULL DEFAULT 0,
  "mic" SMALLINT NOT NULL DEFAULT 0,
  "hand" SMALLINT NOT NULL DEFAULT 0,
  "hand_at" BIGINT NOT NULL DEFAULT 0,
  "forced_mute" SMALLINT NOT NULL DEFAULT 0,
  "floor" SMALLINT NOT NULL DEFAULT 0
);
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS "reunion_signals" (
  "id" BIGSERIAL PRIMARY KEY,
  "session_id" BIGINT NOT NULL,
  "from_id" BIGINT NOT NULL,
  "to_id" BIGINT NOT NULL,
  "payload" TEXT NOT NULL,
  "created_at" BIGINT NOT NULL DEFAULT 0
);
SQL], 'my' => [<<<'SQL'
CREATE TABLE IF NOT EXISTS `reunion_sessions` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `church_id` BIGINT NULL,
  `titre` VARCHAR(250) NOT NULL,
  `date_at` VARCHAR(40) NULL,
  `status` VARCHAR(12) NOT NULL DEFAULT 'ouverte',
  `report` MEDIUMTEXT NULL,
  `communique` MEDIUMTEXT NULL,
  `created_by` VARCHAR(160) NULL,
  `created_at` BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS `reunion_codes` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `session_id` BIGINT NOT NULL,
  `code` VARCHAR(20) NOT NULL UNIQUE,
  `mid` VARCHAR(64) NULL,
  `nom` VARCHAR(160) NOT NULL,
  `poste` VARCHAR(160) NULL,
  `role` VARCHAR(12) NOT NULL DEFAULT 'membre',
  `token` VARCHAR(64) NULL,
  `joined_at` BIGINT NOT NULL DEFAULT 0,
  `last_seen` BIGINT NOT NULL DEFAULT 0,
  `mic` SMALLINT NOT NULL DEFAULT 0,
  `hand` SMALLINT NOT NULL DEFAULT 0,
  `hand_at` BIGINT NOT NULL DEFAULT 0,
  `forced_mute` SMALLINT NOT NULL DEFAULT 0,
  `floor` SMALLINT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS `reunion_signals` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `session_id` BIGINT NOT NULL,
  `from_id` BIGINT NOT NULL,
  `to_id` BIGINT NOT NULL,
  `payload` MEDIUMTEXT NOT NULL,
  `created_at` BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SQL]];

function ru_tables(PDO $pdo, bool $pg): void
{
    static $done = false;
    if ($done) { return; }
    $done = true;
    try { $pdo->query('SELECT 1 FROM reunion_codes LIMIT 1')->closeCursor(); $pdo->query('SELECT 1 FROM reunion_signals LIMIT 1')->closeCursor(); $pdo->query('SELECT 1 FROM reunion_sessions LIMIT 1')->closeCursor(); return; } catch (Throwable $e) { /* création */ }
    foreach (RU_DDL[$pg ? 'pg' : 'my'] as $sql) {
        try { $pdo->exec($sql); } catch (Throwable $e) { error_log('[GEGISS] reunion DDL : ' . $e->getMessage()); g_fail(500, 'Création des tables de réunion impossible.'); }
    }
}
ru_tables($pdo, $pg);

function ru_now(): int { return (int) round(microtime(true) * 1000); }
function ru_txt($v, int $max): string { return mb_substr(trim((string) ($v ?? '')), 0, $max); }
function ru_code(PDO $pdo): string
{
    $al = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for ($t = 0; $t < 30; $t++) {
        $c = 'REU-';
        for ($i = 0; $i < 4; $i++) { $c .= $al[random_int(0, 31)]; }
        $c .= '-';
        for ($i = 0; $i < 4; $i++) { $c .= $al[random_int(0, 31)]; }
        if (!g_query($pdo, 'SELECT 1 FROM reunion_codes WHERE code = ?', [$c])->fetchColumn()) { return $c; }
    }
    g_fail(500, 'Génération de code impossible.');
}
function ru_ice(): array
{
    $ice = [['urls' => ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302']]];
    $ini = [];
    $f = dirname(__DIR__, 2) . '/config/turn.ini';
    if (is_file($f)) { $p = @parse_ini_file($f, false, INI_SCANNER_RAW); if (is_array($p)) { foreach ($p as $k => $v) { $ini[$k] = trim((string) $v, " \t\"'"); } } }
    $cfg = static fn (string $k): string => (string) (g_env($k, '') !== '' ? g_env($k, '') : ($ini[$k] ?? ''));
    $urls = array_values(array_filter(array_map('trim', explode(',', $cfg('TURN_URLS'))), static fn ($u) => preg_match('/^turns?:/', $u) === 1));
    if ($urls) {
        $sec = $cfg('TURN_SECRET');
        if ($sec !== '') { $u = (string) (time() + 7200); $ice[] = ['urls' => $urls, 'username' => $u, 'credential' => base64_encode(hash_hmac('sha1', $u, $sec, true))]; }
        elseif ($cfg('TURN_USERNAME') !== '') { $ice[] = ['urls' => $urls, 'username' => $cfg('TURN_USERNAME'), 'credential' => $cfg('TURN_PASSWORD')]; }
    }
    return $ice;
}
function ru_staff(PDO $pdo): array
{
    $U = ua_user($pdo);
    if (!$U['is_super'] && !in_array((string) ($U['role'] ?? ''), RU_ROLES, true)) { g_fail(403, 'Accès refusé.'); }
    return $U;
}
function ru_session_of_staff(PDO $pdo, array $U, $sid): array
{
    $s = g_query($pdo, 'SELECT * FROM reunion_sessions WHERE id = ?', [g_int($sid, 'session')])->fetch();
    if (!$s) { g_fail(404, 'Réunion introuvable.'); }
    if (!$U['is_super'] && (int) ($U['church_id'] ?? 0) !== (int) ($s['church_id'] ?? 0)) { g_fail(403, 'Cette réunion n\'est pas celle de votre église.'); }
    return $s;
}
function ru_by_token(PDO $pdo, string $tok): array
{
    if (!preg_match('/^[a-f0-9]{32}$/', $tok)) { g_fail(401, 'Session de réunion invalide. Entrez à nouveau votre code.', ['replaced' => true]); }
    $r = g_query($pdo, 'SELECT c.*, s.titre, s.date_at, s.status AS sstatus FROM reunion_codes c JOIN reunion_sessions s ON s.id = c.session_id WHERE c.token = ?', [$tok])->fetch();
    if (!$r) { g_fail(401, 'Votre code a été utilisé sur un autre appareil. Entrez-le à nouveau si c\'est bien vous.', ['replaced' => true]); }
    return $r;
}
function ru_people(PDO $pdo, int $sid): array
{
    $rows = g_query($pdo, 'SELECT id, nom, poste, role, last_seen, mic, hand, hand_at, forced_mute, floor, joined_at FROM reunion_codes WHERE session_id = ? ORDER BY (CASE WHEN role = \'moderateur\' THEN 0 WHEN role = \'secretaire\' THEN 1 ELSE 2 END), nom', [$sid])->fetchAll();
    $now = ru_now(); $out = [];
    foreach ($rows as $r) {
        $out[] = ['id' => (int) $r['id'], 'nom' => $r['nom'], 'poste' => (string) $r['poste'], 'role' => $r['role'],
            'online' => (int) $r['last_seen'] > $now - 15000, 'mic' => (int) $r['mic'] === 1, 'hand' => (int) $r['hand'] === 1, 'hand_at' => (int) $r['hand_at'],
            'muted' => (int) $r['forced_mute'] === 1, 'floor' => (int) $r['floor'] === 1, 'joined' => (int) $r['joined_at']];
    }
    return $out;
}
$in = $method === 'POST' ? g_input(300000) : [];
$in = array_merge($_GET, $in);

/* ────────────── Personnel ────────────── */
if (!$public) {
    $U = ru_staff($pdo);
    $church = ua_church_write($pdo, $U, $in['church_id'] ?? null);
    if ($act === 'create' && $method === 'POST') {
        if ($church === null) { g_fail(422, 'Choisissez d\'abord l\'église concernée.'); }
        $titre = ru_txt($in['titre'] ?? '', 240); if ($titre === '') { $titre = 'Réunion du comité'; }
        $mem = is_array($in['members'] ?? null) ? $in['members'] : [];
        if (!$mem) { g_fail(422, 'Aucun membre du comité : ajoutez d\'abord des mandats dans « Membres du comité ».'); }
        $res = g_tx($pdo, function () use ($pdo, $church, $titre, $in, $mem, $U, $pg) {
            g_query($pdo, 'INSERT INTO reunion_sessions (church_id, titre, date_at, status, report, communique, created_by, created_at) VALUES (?,?,?,?,?,?,?,?)',
                [$church, $titre, ru_txt($in['date'] ?? '', 40), 'ouverte', '', '', ru_txt($U['full_name'] ?? $U['login'] ?? '', 160), ru_now()]);
            $sid = g_insert_id($pdo, 'reunion_sessions');
            $seen = []; $n = 0;
            $ins = static function (string $mid, string $nom, string $poste, string $role) use ($pdo, $sid): void {
                g_query($pdo, 'INSERT INTO reunion_codes (session_id, code, mid, nom, poste, role) VALUES (?,?,?,?,?,?)', [$sid, ru_code($pdo), $mid, $nom, $poste, $role]);
            };
            $hasMod = false; $hasSec = false;
            foreach ($mem as $m) {
                if (!is_array($m)) { continue; }
                $mid = ru_txt($m['mid'] ?? '', 64); $nom = ru_txt($m['nom'] ?? '', 160);
                if ($nom === '' || isset($seen[$mid . '|' . $nom])) { continue; }
                $role = (string) ($m['role'] ?? 'membre');
                if ($role === 'moderateur' && !$hasMod) { $hasMod = true; }
                elseif ($role === 'secretaire' && !$hasSec) { $hasSec = true; }
                else { $role = 'membre'; }
                $seen[$mid . '|' . $nom] = 1; $ins($mid, $nom, ru_txt($m['poste'] ?? '', 160), $role); $n++;
                if ($n >= 200) { break; }
            }
            if (!$hasMod) { $ins('', ru_txt($in['moderateur_nom'] ?? '', 160) ?: 'Modérateur', 'Pasteur ou premier ancien (modérateur)', 'moderateur'); }
            if (!$hasSec) { $ins('', ru_txt($in['secretaire_nom'] ?? '', 160) ?: 'Secrétaire de séance', 'Secrétaire de l\'église (secrétaire de circonstance)', 'secretaire'); }
            return $sid;
        });
        g_json(200, ['ok' => true, 'id' => $res, 'codes' => g_query($pdo, 'SELECT id, code, mid, nom, poste, role FROM reunion_codes WHERE session_id = ? ORDER BY id', [$res])->fetchAll()]);
    }
    if ($act === 'list') {
        $rows = $U['is_super'] && $church === null
            ? g_query($pdo, 'SELECT id, church_id, titre, date_at, status, created_by, created_at FROM reunion_sessions ORDER BY id DESC LIMIT 100')->fetchAll()
            : g_query($pdo, 'SELECT id, church_id, titre, date_at, status, created_by, created_at FROM reunion_sessions WHERE church_id = ? ORDER BY id DESC LIMIT 100', [$church])->fetchAll();
        foreach ($rows as &$r) {
            $r['membres'] = (int) g_query($pdo, 'SELECT COUNT(*) FROM reunion_codes WHERE session_id = ? AND role = ?', [(int) $r['id'], 'membre'])->fetchColumn();
            $r['connectes'] = (int) g_query($pdo, 'SELECT COUNT(*) FROM reunion_codes WHERE session_id = ? AND last_seen > ?', [(int) $r['id'], ru_now() - 15000])->fetchColumn();
        }
        g_json(200, ['ok' => true, 'sessions' => $rows]);
    }
    $s = ru_session_of_staff($pdo, $U, $in['id'] ?? null);
    $sid = (int) $s['id'];
    if ($act === 'codes') { g_json(200, ['ok' => true, 'session' => ['id' => $sid, 'titre' => $s['titre'], 'status' => $s['status'], 'date' => $s['date_at']], 'codes' => g_query($pdo, 'SELECT id, code, mid, nom, poste, role FROM reunion_codes WHERE session_id = ? ORDER BY id', [$sid])->fetchAll()]); }
    if ($act === 'live') { g_json(200, ['ok' => true, 'status' => $s['status'], 'people' => ru_people($pdo, $sid)]); }
    if ($act === 'add_member' && $method === 'POST') {
        $nom = ru_txt($in['nom'] ?? '', 160); if ($nom === '') { g_fail(422, 'Nom obligatoire.'); }
        g_query($pdo, 'INSERT INTO reunion_codes (session_id, code, mid, nom, poste, role) VALUES (?,?,?,?,?,?)', [$sid, ru_code($pdo), ru_txt($in['mid'] ?? '', 64), $nom, ru_txt($in['poste'] ?? '', 160), 'membre']);
        g_json(200, ['ok' => true]);
    }
    if ($act === 'regen' && $method === 'POST') {
        $cid = g_int($in['code_id'] ?? null, 'code');
        g_query($pdo, 'UPDATE reunion_codes SET code = ?, token = NULL, last_seen = 0 WHERE id = ? AND session_id = ?', [ru_code($pdo), $cid, $sid]);
        g_json(200, ['ok' => true]);
    }
    if ($act === 'status' && $method === 'POST') {
        $st = ($in['status'] ?? '') === 'close' ? 'close' : 'ouverte';
        g_query($pdo, 'UPDATE reunion_sessions SET status = ? WHERE id = ?', [$st, $sid]);
        if ($st === 'close') { g_query($pdo, 'UPDATE reunion_codes SET mic = 0, hand = 0, last_seen = 0 WHERE session_id = ?', [$sid]); }
        g_json(200, ['ok' => true, 'status' => $st]);
    }
    if ($act === 'report_set' && $method === 'POST') {
        g_query($pdo, 'UPDATE reunion_sessions SET report = ?, communique = ? WHERE id = ?', [mb_substr((string) ($in['report'] ?? ''), 0, 60000), mb_substr((string) ($in['communique'] ?? ''), 0, 20000), $sid]);
        g_json(200, ['ok' => true]);
    }
    if ($act === 'report_get') { g_json(200, ['ok' => true, 'report' => (string) $s['report'], 'communique' => (string) $s['communique']]); }
    g_fail(404, 'Action inconnue.');
}

/* ────────────── Participant (code individuel) ────────────── */
if ($method !== 'POST') { g_fail(405, 'Méthode non autorisée.'); }
if ($act === 'join') {
    if (g_rate_count('reujoin', 600, false) >= 40) { header('Retry-After: 600'); g_fail(429, 'Trop d\'essais. Réessayez dans quelques minutes.'); }
    $code = strtoupper(ru_txt($in['code'] ?? '', 20));
    $r = preg_match('/^REU-[A-Z0-9]{4}-[A-Z0-9]{4}$/', $code) ? g_query($pdo, 'SELECT c.*, s.titre, s.date_at, s.status AS sstatus FROM reunion_codes c JOIN reunion_sessions s ON s.id = c.session_id WHERE c.code = ?', [$code])->fetch() : false;
    if (!$r) { g_rate_count('reujoin', 600, true); usleep(random_int(200000, 450000)); g_fail(404, 'Code Erronée, Contactez Le secrétariat de votre Église.'); }
    if ($r['sstatus'] !== 'ouverte') { g_fail(423, 'Cette réunion est terminée.'); }
    $tok = bin2hex(random_bytes(16));
    g_query($pdo, 'UPDATE reunion_codes SET token = ?, joined_at = ?, last_seen = ?, mic = 0, hand = 0 WHERE id = ?', [$tok, ru_now(), ru_now(), (int) $r['id']]);
    g_json(200, ['ok' => true, 'token' => $tok, 'me' => ['id' => (int) $r['id'], 'nom' => $r['nom'], 'poste' => (string) $r['poste'], 'role' => $r['role']],
        'session' => ['titre' => $r['titre'], 'date' => $r['date_at']], 'ice' => ru_ice()]);
}
$me = ru_by_token($pdo, (string) ($in['token'] ?? ''));
$sid = (int) $me['session_id']; $mid = (int) $me['id'];
$isMod = $me['role'] === 'moderateur'; $isSec = $me['role'] === 'secretaire';
if ($me['sstatus'] !== 'ouverte' && $act !== 'report') { g_json(200, ['ok' => true, 'ended' => true, 'people' => ru_people($pdo, $sid), 'signals' => []]); }

if ($act === 'poll') {
    $upd = ['last_seen' => ru_now()];
    $forced = (int) $me['forced_mute'] === 1;
    if (array_key_exists('mic', $in)) { $want = !empty($in['mic']) ? 1 : 0; if ($want && $forced) { $want = 0; } $upd['mic'] = $want; }
    $set = implode(', ', array_map(static fn ($k) => $k . ' = ?', array_keys($upd)));
    g_query($pdo, 'UPDATE reunion_codes SET ' . $set . ' WHERE id = ?', array_merge(array_values($upd), [$mid]));
    $sig = g_query($pdo, 'SELECT id, from_id, payload FROM reunion_signals WHERE session_id = ? AND to_id = ? ORDER BY id LIMIT 80', [$sid, $mid])->fetchAll();
    if ($sig) { g_query($pdo, 'DELETE FROM reunion_signals WHERE session_id = ? AND to_id = ? AND id <= ?', [$sid, $mid, (int) end($sig)['id']]); }
    if (random_int(1, 20) === 1) { g_query($pdo, 'DELETE FROM reunion_signals WHERE created_at < ?', [ru_now() - 120000]); }
    $people = ru_people($pdo, $sid);
    $mine = null; foreach ($people as $p) { if ($p['id'] === $mid) { $mine = $p; } }
    g_json(200, ['ok' => true, 'people' => $people, 'online' => count(array_filter($people, static fn ($p) => $p['online'])), 'me' => $mine, 'mod' => $isMod, 'sec' => $isSec,
        'signals' => array_map(static fn ($x) => ['from' => (int) $x['from_id'], 'data' => json_decode((string) $x['payload'], true)], $sig), 'now' => ru_now()]);
}
if ($act === 'hand') {
    $on = !empty($in['on']);
    g_query($pdo, 'UPDATE reunion_codes SET hand = ?, hand_at = ?, last_seen = ? WHERE id = ?', [$on ? 1 : 0, $on ? ru_now() : 0, ru_now(), $mid]);
    g_json(200, ['ok' => true, 'hand' => $on]);
}
if ($act === 'mic') {
    $on = !empty($in['on']) && (int) $me['forced_mute'] !== 1;
    g_query($pdo, 'UPDATE reunion_codes SET mic = ?, last_seen = ? WHERE id = ?', [$on ? 1 : 0, ru_now(), $mid]);
    g_json(200, ['ok' => true, 'mic' => $on, 'muted' => (int) $me['forced_mute'] === 1]);
}
if ($act === 'signal') {
    $to = g_int($in['to'] ?? null, 'to');
    $ok = g_query($pdo, 'SELECT 1 FROM reunion_codes WHERE id = ? AND session_id = ?', [$to, $sid])->fetchColumn();
    if (!$ok) { g_fail(404, 'Destinataire inconnu.'); }
    $pl = json_encode($in['data'] ?? null, JSON_UNESCAPED_UNICODE);
    if (!is_string($pl) || strlen($pl) > 60000) { g_fail(413, 'Signal trop volumineux.'); }
    g_query($pdo, 'INSERT INTO reunion_signals (session_id, from_id, to_id, payload, created_at) VALUES (?,?,?,?,?)', [$sid, $mid, $to, $pl, ru_now()]);
    g_json(200, ['ok' => true]);
}
if ($act === 'leave') {
    g_query($pdo, 'UPDATE reunion_codes SET last_seen = 0, mic = 0, hand = 0 WHERE id = ?', [$mid]);
    g_json(200, ['ok' => true]);
}
if ($act === 'mod') {
    if (!$isMod) { g_fail(403, 'Réservé au modérateur.'); }
    $op = (string) ($in['op'] ?? ''); $tid = (int) ($in['target'] ?? 0);
    $own = static fn () => g_query($pdo, 'SELECT 1 FROM reunion_codes WHERE id = ? AND session_id = ?', [$tid, $sid])->fetchColumn();
    if ($op === 'lower' && $own()) { g_query($pdo, 'UPDATE reunion_codes SET hand = 0, hand_at = 0 WHERE id = ?', [$tid]); }
    elseif ($op === 'floor' && $own()) { g_query($pdo, 'UPDATE reunion_codes SET hand = 0, hand_at = 0, forced_mute = 0, floor = 1 WHERE id = ?', [$tid]); g_query($pdo, 'UPDATE reunion_codes SET floor = 0 WHERE session_id = ? AND id <> ?', [$sid, $tid]); }
    elseif ($op === 'mute' && $own()) { g_query($pdo, 'UPDATE reunion_codes SET forced_mute = 1, mic = 0, floor = 0 WHERE id = ?', [$tid]); }
    elseif ($op === 'unmute' && $own()) { g_query($pdo, 'UPDATE reunion_codes SET forced_mute = 0 WHERE id = ?', [$tid]); }
    elseif ($op === 'muteall') { g_query($pdo, 'UPDATE reunion_codes SET forced_mute = 1, mic = 0, floor = 0 WHERE session_id = ? AND role <> ?', [$sid, 'moderateur']); }
    elseif ($op === 'unmuteall') { g_query($pdo, 'UPDATE reunion_codes SET forced_mute = 0 WHERE session_id = ?', [$sid]); }
    elseif ($op === 'end') { g_query($pdo, 'UPDATE reunion_sessions SET status = ? WHERE id = ?', ['close', $sid]); g_query($pdo, 'UPDATE reunion_codes SET mic = 0, hand = 0 WHERE session_id = ?', [$sid]); }
    else { g_fail(422, 'Action invalide.'); }
    g_json(200, ['ok' => true]);
}
if ($act === 'report') {
    $s = g_query($pdo, 'SELECT report, communique, titre FROM reunion_sessions WHERE id = ?', [$sid])->fetch();
    g_json(200, ['ok' => true, 'titre' => $s['titre'], 'report' => (string) $s['report'], 'communique' => (string) $s['communique'], 'editable' => $isSec]);
}
if ($act === 'report_set_mod') {
    if (!$isSec) { g_fail(403, 'Le compte rendu est rédigé par le secrétaire de séance.'); }
    g_query($pdo, 'UPDATE reunion_sessions SET report = ?, communique = ? WHERE id = ?', [mb_substr((string) ($in['report'] ?? ''), 0, 60000), mb_substr((string) ($in['communique'] ?? ''), 0, 20000), $sid]);
    g_json(200, ['ok' => true]);
}
g_fail(404, 'Action inconnue.');
