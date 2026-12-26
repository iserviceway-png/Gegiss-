<?php
declare(strict_types=1);

/**
 * GEGISS — API des modules Gouvernance, Procès-verbaux et Patrimoine (tables gov_*, pv_*, pat_*).
 *   GET  a=load&mod=gov|pv|pat   -> {ok, church_id, data:{collection:[objets…]}, settings:{rate,counters}}
 *   POST a=push {mod, church_id?, items:{collection:[objets…]}, settings?}  -> enregistre (création / mise à jour par identifiant)
 * Cloisonnement : église du compte (jamais celle que le navigateur prétend). Droits : super administrateur, droit « module / action »,
 * ou rôle de gestion (admin, secrétaire, pasteur, ancien, trésorier). Les tables sont créées au premier appel si elles manquent.
 * Dernière écriture gagnante PAR ENREGISTREMENT : un objet plus ancien (_u) n'écrase jamais un plus récent.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
$act = (string) ($_GET['a'] ?? '');
$pg = g_is_pg($pdo);

const GS_DDL = ['pg' => [<<<'SQL'
CREATE TABLE IF NOT EXISTS "gov_settings" (
  "church_id" BIGINT NOT NULL PRIMARY KEY REFERENCES "churches"("id") ON DELETE CASCADE,
  "rate" NUMERIC(14,2) NOT NULL DEFAULT 2850,
  "counters" JSONB NOT NULL DEFAULT '{}',
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS "gov_meetings" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches"("id") ON DELETE CASCADE,
  "uid" VARCHAR(64) NOT NULL,
  "mtype" VARCHAR(40),
  "title" VARCHAR(250),
  "meeting_at" VARCHAR(40),
  "place" VARCHAR(250),
  "status" VARCHAR(30),
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("church_id", "uid")
);
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS "gov_ballots" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches"("id") ON DELETE CASCADE,
  "uid" VARCHAR(64) NOT NULL,
  "meeting_uid" VARCHAR(64),
  "title" VARCHAR(250),
  "mode" VARCHAR(30),
  "status" VARCHAR(30),
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("church_id", "uid")
);
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS "pv_records" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches"("id") ON DELETE CASCADE,
  "uid" VARCHAR(64) NOT NULL,
  "title" VARCHAR(250),
  "status" VARCHAR(30),
  "locked" SMALLINT NOT NULL DEFAULT 0,
  "signed_sg" SMALLINT NOT NULL DEFAULT 0,
  "signed_pres" SMALLINT NOT NULL DEFAULT 0,
  "doc_hash" VARCHAR(120),
  "ged_sent" SMALLINT NOT NULL DEFAULT 0,
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("church_id", "uid")
);
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS "pv_admin_meetings" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches"("id") ON DELETE CASCADE,
  "uid" VARCHAR(64) NOT NULL,
  "title" VARCHAR(250),
  "meeting_at" VARCHAR(40),
  "place" VARCHAR(250),
  "status" VARCHAR(30),
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("church_id", "uid")
);
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS "pat_assets" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches"("id") ON DELETE CASCADE,
  "uid" VARCHAR(64) NOT NULL,
  "code" VARCHAR(40),
  "designation" VARCHAR(250),
  "category" VARCHAR(60),
  "asset_type" VARCHAR(60),
  "qty" NUMERIC(14,2) NOT NULL DEFAULT 0,
  "unit_value" NUMERIC(14,2) NOT NULL DEFAULT 0,
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("church_id", "uid")
);
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS "pat_movements" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches"("id") ON DELETE CASCADE,
  "uid" VARCHAR(64) NOT NULL,
  "moved_at" VARCHAR(40),
  "mv_type" VARCHAR(40),
  "asset_code" VARCHAR(40),
  "qty" NUMERIC(14,2) NOT NULL DEFAULT 0,
  "actor" VARCHAR(160),
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("church_id", "uid")
);
SQL], 'my' => [<<<'SQL'
CREATE TABLE IF NOT EXISTS `gov_settings` (
  `church_id` BIGINT NOT NULL PRIMARY KEY,
  `rate` NUMERIC(14,2) NOT NULL DEFAULT 2850,
  `counters` JSON NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS `gov_meetings` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `church_id` BIGINT NOT NULL,
  `uid` VARCHAR(64) NOT NULL,
  `mtype` VARCHAR(40),
  `title` VARCHAR(250),
  `meeting_at` VARCHAR(40),
  `place` VARCHAR(250),
  `status` VARCHAR(30),
  `extra` JSON NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (`church_id`, `uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS `gov_ballots` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `church_id` BIGINT NOT NULL,
  `uid` VARCHAR(64) NOT NULL,
  `meeting_uid` VARCHAR(64),
  `title` VARCHAR(250),
  `mode` VARCHAR(30),
  `status` VARCHAR(30),
  `extra` JSON NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (`church_id`, `uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS `pv_records` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `church_id` BIGINT NOT NULL,
  `uid` VARCHAR(64) NOT NULL,
  `title` VARCHAR(250),
  `status` VARCHAR(30),
  `locked` SMALLINT NOT NULL DEFAULT 0,
  `signed_sg` SMALLINT NOT NULL DEFAULT 0,
  `signed_pres` SMALLINT NOT NULL DEFAULT 0,
  `doc_hash` VARCHAR(120),
  `ged_sent` SMALLINT NOT NULL DEFAULT 0,
  `extra` JSON NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (`church_id`, `uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS `pv_admin_meetings` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `church_id` BIGINT NOT NULL,
  `uid` VARCHAR(64) NOT NULL,
  `title` VARCHAR(250),
  `meeting_at` VARCHAR(40),
  `place` VARCHAR(250),
  `status` VARCHAR(30),
  `extra` JSON NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (`church_id`, `uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS `pat_assets` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `church_id` BIGINT NOT NULL,
  `uid` VARCHAR(64) NOT NULL,
  `code` VARCHAR(40),
  `designation` VARCHAR(250),
  `category` VARCHAR(60),
  `asset_type` VARCHAR(60),
  `qty` NUMERIC(14,2) NOT NULL DEFAULT 0,
  `unit_value` NUMERIC(14,2) NOT NULL DEFAULT 0,
  `extra` JSON NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (`church_id`, `uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS `pat_movements` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `church_id` BIGINT NOT NULL,
  `uid` VARCHAR(64) NOT NULL,
  `moved_at` VARCHAR(40),
  `mv_type` VARCHAR(40),
  `asset_code` VARCHAR(40),
  `qty` NUMERIC(14,2) NOT NULL DEFAULT 0,
  `actor` VARCHAR(160),
  `extra` JSON NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (`church_id`, `uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SQL]];
/* module → [code de droit, tables nécessaires, collections] */
const GS_MODS = [
    'gov' => ['gouvernance', ['gov_settings', 'gov_meetings', 'gov_ballots'], ['meetings', 'ballots', 'pv']],
    'pv'  => ['pvgouv', ['gov_settings', 'gov_meetings', 'pv_records', 'pv_admin_meetings'], ['meetings', 'pv', 'adminMeetings']],
    'pat' => ['patrimoine', ['gov_settings', 'pat_assets', 'pat_movements'], ['assets', 'movements']],
];
/* collection → table, colonnes d'index (colonne => clé de l'objet client) */
const GS_COLL = [
    'meetings'      => ['gov_meetings', ['mtype' => 'type', 'title' => 'title', 'meeting_at' => 'date', 'place' => 'location', 'status' => 'status']],
    'ballots'       => ['gov_ballots', ['meeting_uid' => 'meetingId', 'title' => 'title', 'mode' => 'mode', 'status' => 'status']],
    'pv'            => ['pv_records', ['title' => 'title', 'status' => 'status']],
    'adminMeetings' => ['pv_admin_meetings', ['title' => 'title', 'meeting_at' => 'date', 'place' => 'location', 'status' => 'status']],
    'assets'        => ['pat_assets', ['code' => 'code', 'designation' => 'designation', 'category' => 'category', 'asset_type' => 'type']],
    'movements'     => ['pat_movements', ['moved_at' => 'date', 'mv_type' => 'type', 'asset_code' => 'assetCode', 'actor' => 'actor']],
];
const GS_ROLES = ['admin', 'secretaire', 'pasteur', 'ancien', 'ancien_sup', 'tresorier', 'federation', 'union'];
const GS_MAX_ITEM = 400000;
const GS_MAX_BATCH = 2000;

/** Les droits <module>.view/add/edit/delete existent en base (migration installée) : ils font alors foi, on peut les régler par rôle. */
function gs_rights_defined(string $code): bool
{
    static $c = [];
    if (!isset($c[$code])) {
        try { $c[$code] = (bool) g_query(g_db(), 'SELECT 1 FROM permissions WHERE code = ?', [$code . '.view'])->fetchColumn(); } catch (Throwable $e) { $c[$code] = false; }
    }
    return $c[$code];
}
function gs_need(array $U, string $code, string $action): void
{
    if ($U['is_super'] || (string) ($U['role'] ?? '') === 'admin' || ua_can($U, $code, $action)) { return; }   // l'administrateur d'église garde toujours la main
    if (!gs_rights_defined($code) && in_array((string) ($U['role'] ?? ''), GS_ROLES, true)) { return; }   // droits du module non encore installés : liste de rôles par défaut
    g_security_log('right_denied', 'u=' . (int) $U['id'] . ' ' . $code . '.' . $action);
    g_fail(403, 'Accès refusé : droit « ' . $code . ' / ' . $action . ' » non accordé.');
}
function gs_tables(PDO $pdo, array $tables, bool $pg): void
{
    foreach ($tables as $t) {
        try { $pdo->query('SELECT 1 FROM ' . $t . ' LIMIT 1')->closeCursor(); continue; } catch (Throwable $e) { /* absente : création ci-dessous */ }
        foreach (GS_DDL[$pg ? 'pg' : 'my'] as $sql) {
            if (preg_match('/CREATE TABLE IF NOT EXISTS [`"]?' . preg_quote($t, '/') . '[`"]? /', $sql)) {
                try { $pdo->exec($sql); } catch (Throwable $e) { g_fail(500, 'Création de la table ' . $t . ' impossible.'); }
            }
        }
    }
}
function gs_exists(PDO $pdo, string $t): bool
{
    try { $pdo->query('SELECT 1 FROM ' . $t . ' LIMIT 1')->closeCursor(); return true; } catch (Throwable $e) { return false; }
}
function gs_txt($v, int $max): ?string { $s = trim((string) ($v ?? '')); return $s === '' ? null : mb_substr($s, 0, $max); }
function gs_num($v): float { return is_numeric($v) ? (float) $v : 0.0; }
function gs_ts(string $x): int { $t = strtotime($x . (preg_match('/[zZ+]|-\d\d(:?\d\d)?$/', $x) ? '' : ' UTC')); return $t ? $t * 1000 : 0; }

$mod = (string) ($_GET['mod'] ?? '');
$in = [];
if ($method === 'POST') { $in = g_input(8000000); $mod = (string) ($in['mod'] ?? $mod); }
if (!isset(GS_MODS[$mod])) { g_fail(422, 'Module inconnu.'); }
[$code, $tables, $colls] = GS_MODS[$mod];

if ($method === 'GET') {
    gs_need($U, $code, 'view');
    $church = ua_church_write($pdo, $U, $_GET['church_id'] ?? null);
    if ($church === null) { g_fail(422, 'Choisissez d\'abord l\'église concernée.'); }
    gs_tables($pdo, $tables, $pg);
    if ($act !== 'load') { g_fail(404, 'Action inconnue.'); }
    $data = [];
    foreach ($colls as $c) {
        [$t] = GS_COLL[$c];
        if (!gs_exists($pdo, $t)) { continue; }   // ex. module Procès-verbaux non installé : pas de PV côté Gouvernance
        $rows = g_query($pdo, 'SELECT uid, extra, updated_at FROM ' . $t . ' WHERE church_id = ? ORDER BY id', [$church])->fetchAll();
        $out = [];
        foreach ($rows as $r) {
            $o = is_array($r['extra']) ? $r['extra'] : json_decode((string) $r['extra'], true);
            if (!is_array($o)) { $o = []; }
            $o['id'] = (string) $r['uid']; $o['_u'] = gs_ts((string) $r['updated_at']);
            $out[] = $o;
        }
        $data[$c] = $out;
    }
    $st = ['rate' => null, 'counters' => null];
    $r = g_query($pdo, 'SELECT rate, counters, updated_at FROM gov_settings WHERE church_id = ?', [$church])->fetch();
    if ($r) { $cn = is_array($r['counters']) ? $r['counters'] : json_decode((string) $r['counters'], true); $st = ['rate' => (float) $r['rate'], 'counters' => is_array($cn) ? $cn : null, '_u' => gs_ts((string) $r['updated_at'])]; }
    g_json(200, ['ok' => true, 'church_id' => $church, 'data' => $data, 'settings' => $st]);
}

if ($act !== 'push') { g_fail(404, 'Action inconnue.'); }
gs_need($U, $code, 'edit');
$church = ua_church_write($pdo, $U, $in['church_id'] ?? null);
if ($church === null) { g_fail(422, 'Choisissez d\'abord l\'église concernée.'); }
gs_tables($pdo, $tables, $pg);
$items = is_array($in['items'] ?? null) ? $in['items'] : [];
$saved = 0; $skipped = 0; $total = 0;
g_tx($pdo, function () use ($pdo, $church, $items, $colls, $tables, $pg, &$saved, &$skipped, &$total, $in) {
    foreach ($colls as $c) {
        if (!isset($items[$c]) || !is_array($items[$c])) { continue; }
        [$t, $map] = GS_COLL[$c];
        if (!in_array($t, $tables, true)) { continue; }
        foreach ($items[$c] as $o) {
            if (!is_array($o)) { continue; }
            if (++$total > GS_MAX_BATCH) { g_fail(413, 'Trop d\'enregistrements dans une même requête.'); }
            $uid = (string) ($o['id'] ?? '');
            if (!preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $uid)) { g_fail(422, 'Identifiant invalide dans « ' . $c . ' ».'); }
            $u = (int) ($o['_u'] ?? 0);
            $json = json_encode($o, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
            if ($json === false || strlen($json) > GS_MAX_ITEM) { g_fail(413, 'Enregistrement trop volumineux (' . $c . ').'); }
            $cols = ['uid' => $uid, 'extra' => $json]; $upd = ['extra' => $json];
            foreach ($map as $col => $key) {
                $v = $o[$key] ?? null; $v = is_scalar($v) ? gs_txt($v, in_array($col, ['code', 'asset_code', 'mtype', 'asset_type', 'category', 'mv_type', 'mode', 'status'], true) ? 60 : 250) : null;
                $cols[$col] = $v; $upd[$col] = $v;
            }
            if ($c === 'assets') { $cols['qty'] = $upd['qty'] = gs_num($o['qty'] ?? 0); $cols['unit_value'] = $upd['unit_value'] = gs_num($o['unitValue'] ?? 0); }
            if ($c === 'movements') { $cols['qty'] = $upd['qty'] = gs_num($o['qty'] ?? 0); }
            if ($c === 'pv') { $cols['locked'] = $upd['locked'] = !empty($o['locked']) ? 1 : 0; $cols['signed_sg'] = $upd['signed_sg'] = !empty($o['sg']) ? 1 : 0; $cols['signed_pres'] = $upd['signed_pres'] = !empty($o['pres']) ? 1 : 0; $cols['doc_hash'] = $upd['doc_hash'] = gs_txt($o['hash'] ?? '', 120); $cols['ged_sent'] = $upd['ged_sent'] = !empty($o['ged']) ? 1 : 0; }
            $cur = g_query($pdo, 'SELECT id, updated_at FROM ' . $t . ' WHERE church_id = ? AND uid = ?', [$church, $uid])->fetch();
            if ($cur) {
                if ($u > 0 && gs_ts((string) $cur['updated_at']) > $u + 1500) { $skipped++; continue; }   // la version du serveur est plus récente
                $sets = []; $args = [];
                foreach ($upd as $col => $v) { $sets[] = $col . ' = ?'; $args[] = $v; }
                $sets[] = 'updated_at = CURRENT_TIMESTAMP'; $args[] = (int) $cur['id'];
                g_query($pdo, 'UPDATE ' . $t . ' SET ' . implode(', ', $sets) . ' WHERE id = ?', $args);
            } else {
                $cols['church_id'] = $church;
                g_query($pdo, 'INSERT INTO ' . $t . ' (' . implode(', ', array_keys($cols)) . ') VALUES (' . implode(',', array_fill(0, count($cols), '?')) . ')', array_values($cols));
            }
            $saved++;
        }
    }
    if (is_array($in['settings'] ?? null) && isset($in['settings']['counters']) && is_array($in['settings']['counters'])) {
        $rate = gs_num($in['settings']['rate'] ?? 2850); if ($rate <= 0 || $rate > 1000000) { $rate = 2850; }
        $cn = json_encode($in['settings']['counters']);
        $e = g_query($pdo, 'SELECT church_id, counters FROM gov_settings WHERE church_id = ?', [$church])->fetch();
        if ($e) {
            $old = is_array($e['counters']) ? $e['counters'] : (json_decode((string) $e['counters'], true) ?: []);
            foreach ($in['settings']['counters'] as $k => $v) { $old[$k] = max((int) ($old[$k] ?? 0), (int) $v); }   // les compteurs ne reculent jamais
            g_query($pdo, 'UPDATE gov_settings SET rate = ?, counters = ?, updated_at = CURRENT_TIMESTAMP WHERE church_id = ?', [$rate, json_encode($old), $church]);
        } else { g_query($pdo, 'INSERT INTO gov_settings (church_id, rate, counters) VALUES (?,?,?)', [$church, $rate, $cn]); }
    }
});
if ($saved > 0) { try { ua_audit($pdo, $U, 'module_enregistre', $code, (string) $church, ['module' => $mod, 'enregistres' => $saved, 'ignores' => $skipped]); } catch (Throwable $e) {} }
g_json(200, ['ok' => true, 'church_id' => $church, 'saved' => $saved, 'skipped' => $skipped]);
