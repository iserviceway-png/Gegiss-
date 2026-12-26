<?php
declare(strict_types=1);

/**
 * GEGISS — API « Affectation Pasteur » : répertoire des pasteurs (table pastors) et mouvements d'affectation (table pastor_movements).
 *   GET  a=load                     -> {ok, scope, pastors:[…], movements:[…]}
 *   POST a=push {pastors:[…], movements:[…], church_id?}   -> création / mise à jour par identifiant (aucune suppression : un pasteur se « classe » par son statut)
 * Cloisonnement : par fédération de l'église du compte (à défaut par église). Super administrateur : tout, ou l'église indiquée.
 * Droits : super administrateur, droit pasteurs/view|edit, ou rôle de gestion. Dernière écriture gagnante PAR ENREGISTREMENT (_u). Tables créées au 1er appel si absentes.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
$act = (string) ($_GET['a'] ?? '');
$pg = g_is_pg($pdo);
const PA_DDL = ['pg' => [<<<'SQL'
CREATE TABLE IF NOT EXISTS "pastors" (
  "id" BIGSERIAL PRIMARY KEY,
  "scope_key" VARCHAR(30) NOT NULL,
  "uid" VARCHAR(64) NOT NULL,
  "full_name" VARCHAR(160) NOT NULL,
  "sex" VARCHAR(1),
  "birth_date" DATE,
  "phone" VARCHAR(40),
  "email" VARCHAR(160),
  "ordination_date" DATE,
  "rank_label" VARCHAR(60),
  "status" VARCHAR(20) NOT NULL DEFAULT 'actif',
  "current_church" VARCHAR(200),
  "current_church_id" BIGINT,
  "notes" TEXT,
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_by" VARCHAR(150),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("scope_key", "uid")
);
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS "pastor_movements" (
  "id" BIGSERIAL PRIMARY KEY,
  "scope_key" VARCHAR(30) NOT NULL,
  "uid" VARCHAR(64) NOT NULL,
  "pastor_uid" VARCHAR(64) NOT NULL,
  "pastor_name" VARCHAR(160),
  "direction" VARCHAR(10) NOT NULL,
  "kind" VARCHAR(30),
  "from_place" VARCHAR(200),
  "to_place" VARCHAR(200),
  "church_id" BIGINT,
  "decided_by" VARCHAR(160),
  "decision_ref" VARCHAR(120),
  "decision_on" DATE,
  "effective_on" DATE,
  "status" VARCHAR(15) NOT NULL DEFAULT 'prevu',
  "link_uid" VARCHAR(64),
  "note" TEXT,
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_by" VARCHAR(150),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("scope_key", "uid")
);
SQL], 'my' => [<<<'SQL'
CREATE TABLE IF NOT EXISTS `pastors` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `scope_key` VARCHAR(30) NOT NULL,
  `uid` VARCHAR(64) NOT NULL,
  `full_name` VARCHAR(160) NOT NULL,
  `sex` VARCHAR(1),
  `birth_date` DATE,
  `phone` VARCHAR(40),
  `email` VARCHAR(160),
  `ordination_date` DATE,
  `rank_label` VARCHAR(60),
  `status` VARCHAR(20) NOT NULL DEFAULT 'actif',
  `current_church` VARCHAR(200),
  `current_church_id` BIGINT,
  `notes` TEXT,
  `extra` JSON NULL,
  `created_by` VARCHAR(150),
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (`scope_key`, `uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS `pastor_movements` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `scope_key` VARCHAR(30) NOT NULL,
  `uid` VARCHAR(64) NOT NULL,
  `pastor_uid` VARCHAR(64) NOT NULL,
  `pastor_name` VARCHAR(160),
  `direction` VARCHAR(10) NOT NULL,
  `kind` VARCHAR(30),
  `from_place` VARCHAR(200),
  `to_place` VARCHAR(200),
  `church_id` BIGINT,
  `decided_by` VARCHAR(160),
  `decision_ref` VARCHAR(120),
  `decision_on` DATE,
  `effective_on` DATE,
  `status` VARCHAR(15) NOT NULL DEFAULT 'prevu',
  `link_uid` VARCHAR(64),
  `note` TEXT,
  `extra` JSON NULL,
  `created_by` VARCHAR(150),
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (`scope_key`, `uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SQL]];
const PA_ROLES = ['admin', 'secretaire', 'pasteur', 'federation', 'union'];
const PA_STATUS = ['actif', 'disponible', 'mission', 'retraite', 'suspendu', 'decede', 'archive'];
const PA_MVST = ['prevu', 'effectif', 'annule'];

function pa_need(array $U, string $action): void
{
    if ($U['is_super'] || (string) ($U['role'] ?? '') === 'admin' || ua_can($U, 'pasteurs', $action)) { return; }
    $def = false; try { $def = (bool) g_query(g_db(), 'SELECT 1 FROM permissions WHERE code = ?', ['pasteurs.view'])->fetchColumn(); } catch (Throwable $e) {}
    if (!$def && in_array((string) ($U['role'] ?? ''), PA_ROLES, true)) { return; }
    g_security_log('right_denied', 'u=' . (int) $U['id'] . ' pasteurs.' . $action);
    g_fail(403, 'Accès refusé : droit « pasteurs / ' . $action . ' » non accordé.');
}
function pa_tables(PDO $pdo, bool $pg): void
{
    foreach (['pastors', 'pastor_movements'] as $t) {
        try { $pdo->query('SELECT 1 FROM ' . $t . ' LIMIT 1')->closeCursor(); continue; } catch (Throwable $e) { /* création */ }
        foreach (PA_DDL[$pg ? 'pg' : 'my'] as $sql) {
            if (preg_match('/CREATE TABLE IF NOT EXISTS [`"]?' . $t . '[`"]? /', $sql)) {
                try { $pdo->exec($sql); } catch (Throwable $e) { g_fail(500, 'Création de la table ' . $t . ' impossible.'); }
            }
        }
    }
}
function pa_txt($v, int $max): ?string { $s = trim((string) ($v ?? '')); return $s === '' ? null : mb_substr($s, 0, $max); }
function pa_date($v): ?string
{
    $v = is_string($v) ? trim($v) : '';
    if ($v === '') { return null; }
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})/', $v, $m) || !checkdate((int) $m[2], (int) $m[3], (int) $m[1]) || (int) $m[1] < 1900 || (int) $m[1] > 2200) { g_fail(422, 'Date invalide : ' . mb_substr($v, 0, 20)); }
    return substr($v, 0, 10);
}
function pa_ts(string $x): int { $t = strtotime($x . (preg_match('/[zZ+]|-\d\d(:?\d\d)?$/', $x) ? '' : ' UTC')); return $t ? $t * 1000 : 0; }
function pa_scope(PDO $pdo, array $U, ?int $church): string
{
    if ($church === null) { return 'G'; }
    try { $f = g_query($pdo, 'SELECT d.federation_id FROM churches c JOIN districts d ON d.id = c.district_id WHERE c.id = ?', [$church])->fetchColumn(); } catch (Throwable $e) { $f = null; }
    return $f ? 'F' . (int) $f : 'C' . $church;
}
function pa_obj(array $r): array
{
    $o = is_array($r['extra']) ? $r['extra'] : (json_decode((string) $r['extra'], true) ?: []);
    $o['id'] = (string) $r['uid']; $o['_u'] = pa_ts((string) $r['updated_at']);
    return $o;
}

$in = $method === 'POST' ? g_input(4000000) : [];
$church = ua_church_write($pdo, $U, $method === 'POST' ? ($in['church_id'] ?? null) : ($_GET['church_id'] ?? null));
pa_tables($pdo, $pg);
$scope = pa_scope($pdo, $U, $church);

if ($method === 'GET') {
    pa_need($U, 'view');
    if ($act !== 'load') { g_fail(404, 'Action inconnue.'); }
    $w = ($U['is_super'] && $church === null) ? '' : ' WHERE scope_key = ?'; $a = ($U['is_super'] && $church === null) ? [] : [$scope];
    $P = array_map('pa_obj', g_query($pdo, 'SELECT uid, extra, updated_at FROM pastors' . $w . ' ORDER BY full_name', $a)->fetchAll());
    $M = array_map('pa_obj', g_query($pdo, 'SELECT uid, extra, updated_at FROM pastor_movements' . $w . ' ORDER BY id', $a)->fetchAll());
    g_json(200, ['ok' => true, 'scope' => $scope, 'pastors' => $P, 'movements' => $M]);
}

if ($act !== 'push') { g_fail(404, 'Action inconnue.'); }
pa_need($U, 'edit');
$saved = 0; $skipped = 0;
$P = is_array($in['pastors'] ?? null) ? $in['pastors'] : []; $M = is_array($in['movements'] ?? null) ? $in['movements'] : [];
if (count($P) + count($M) > 2000) { g_fail(413, 'Trop d\'enregistrements dans une même requête.'); }
$by = mb_substr((string) ($U['full_name'] ?? $U['login'] ?? ''), 0, 150);
g_tx($pdo, function () use ($pdo, $scope, $P, $M, $by, &$saved, &$skipped) {
    $upsert = function (string $t, string $uid, array $cols, string $json, int $u) use ($pdo, $scope, $by, &$saved, &$skipped): void {
        $cur = g_query($pdo, 'SELECT id, updated_at FROM ' . $t . ' WHERE scope_key = ? AND uid = ?', [$scope, $uid])->fetch();
        $cols['extra'] = $json;
        if ($cur) {
            if ($u > 0 && pa_ts((string) $cur['updated_at']) > $u + 1500) { $skipped++; return; }
            $sets = []; $args = [];
            foreach ($cols as $c => $v) { $sets[] = $c . ' = ?'; $args[] = $v; }
            $sets[] = 'updated_at = CURRENT_TIMESTAMP'; $args[] = (int) $cur['id'];
            g_query($pdo, 'UPDATE ' . $t . ' SET ' . implode(', ', $sets) . ' WHERE id = ?', $args);
        } else {
            $cols['scope_key'] = $scope; $cols['uid'] = $uid; $cols['created_by'] = $by;
            g_query($pdo, 'INSERT INTO ' . $t . ' (' . implode(', ', array_keys($cols)) . ') VALUES (' . implode(',', array_fill(0, count($cols), '?')) . ')', array_values($cols));
        }
        $saved++;
    };
    $uidOk = static function ($o): string {
        $uid = is_array($o) ? (string) ($o['id'] ?? '') : '';
        if (!preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $uid)) { g_fail(422, 'Identifiant invalide.'); }
        return $uid;
    };
    foreach ($P as $o) {
        $uid = $uidOk($o);
        $name = trim((string) ($o['name'] ?? ''));
        if (mb_strlen($name) < 2 || mb_strlen($name) > 160) { g_fail(422, 'Nom du pasteur invalide (2 à 160 caractères).'); }
        $st = (string) ($o['status'] ?? 'actif'); if (!in_array($st, PA_STATUS, true)) { g_fail(422, 'Statut de pasteur invalide.'); }
        $sx = strtoupper(trim((string) ($o['sex'] ?? ''))); if ($sx !== '' && !in_array($sx, ['M', 'F'], true)) { g_fail(422, 'Sexe invalide.'); }
        $json = json_encode($o, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
        if ($json === false || strlen($json) > 60000) { g_fail(413, 'Fiche trop volumineuse.'); }
        $upsert('pastors', $uid, ['full_name' => $name, 'sex' => $sx !== '' ? $sx : null, 'birth_date' => pa_date($o['birth'] ?? ''), 'phone' => pa_txt($o['phone'] ?? '', 40), 'email' => pa_txt($o['email'] ?? '', 160),
            'ordination_date' => pa_date($o['ordination'] ?? ''), 'rank_label' => pa_txt($o['rank'] ?? '', 60), 'status' => $st, 'current_church' => pa_txt($o['church'] ?? '', 200), 'notes' => pa_txt($o['notes'] ?? '', 4000)], $json, (int) ($o['_u'] ?? 0));
    }
    foreach ($M as $o) {
        $uid = $uidOk($o);
        $dir = (string) ($o['dir'] ?? ''); if (!in_array($dir, ['entrant', 'sortant'], true)) { g_fail(422, 'Sens du mouvement invalide (entrant ou sortant).'); }
        $st = (string) ($o['status'] ?? 'prevu'); if (!in_array($st, PA_MVST, true)) { g_fail(422, 'Statut du mouvement invalide.'); }
        $pu = (string) ($o['pastorId'] ?? ''); if (!preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $pu)) { g_fail(422, 'Pasteur du mouvement invalide.'); }
        $json = json_encode($o, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
        if ($json === false || strlen($json) > 60000) { g_fail(413, 'Mouvement trop volumineux.'); }
        $upsert('pastor_movements', $uid, ['pastor_uid' => $pu, 'pastor_name' => pa_txt($o['pastorName'] ?? '', 160), 'direction' => $dir, 'kind' => pa_txt($o['kind'] ?? '', 30),
            'from_place' => pa_txt($o['from'] ?? '', 200), 'to_place' => pa_txt($o['to'] ?? '', 200), 'decided_by' => pa_txt($o['decidedBy'] ?? '', 160), 'decision_ref' => pa_txt($o['ref'] ?? '', 120),
            'decision_on' => pa_date($o['decisionOn'] ?? ''), 'effective_on' => pa_date($o['effective'] ?? ''), 'status' => $st, 'link_uid' => pa_txt($o['link'] ?? '', 64), 'note' => pa_txt($o['note'] ?? '', 4000)], $json, (int) ($o['_u'] ?? 0));
    }
});
if ($saved > 0) { try { ua_audit($pdo, $U, 'pasteurs_enregistre', 'pasteurs', (string) $scope, ['enregistres' => $saved, 'ignores' => $skipped]); } catch (Throwable $e) {} }
g_json(200, ['ok' => true, 'scope' => $scope, 'saved' => $saved, 'skipped' => $skipped]);
