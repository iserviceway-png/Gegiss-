<?php
declare(strict_types=1);

/**
 * GEGISS — API Membres (V1.64) : le SERVEUR est la source de vérité, chaque opération est contrôlée.
 * Authentification : Authorization: Bearer <API_TOKEN> + X-User-Token (session utilisateur, voir auth.php).
 * Droits : module « membres » (view / add / edit / delete) ; cloisonnement strict par église de l'utilisateur.
 *   GET  (sans a) [q, limit, offset]       liste paginée (format historique)
 *   GET  a=sync                            tous les membres de l'église : {id (identifiant d'origine), sid, v (version), data (fiche complète)}
 *   GET  a=get&id=…                        une fiche
 *   GET  a=count                           nombre de membres de l'église
 *   GET  a=trash                           corbeille (droit delete)
 *   POST (sans a) {full_name, …}           création (format historique)
 *   POST a=save    {record, base_version?} création / modification ; 409 si la fiche a changé entre-temps
 *   POST a=delete  {id}                    suppression (fiche conservée en corbeille, récupérable)
 *   POST a=restore {id}                    restauration depuis la corbeille
 *   POST a=batch   {ops:[{op:save|delete,…}]}  exécution ordonnée avec résultat par opération
 *   POST a=transfer {id, to_church_id, idem, motif?, date?}   transfert d'un membre : exécuté UNE seule fois (clé idem + unicité en base + verrou de ligne) ; rejeu → 200 sans doublon
 *   POST a=import  {records:[…], dry_run?, accept_duplicates?}   migration des fiches locales : sans perte, sans doublon
 * La fiche complète (tous les champs de l'interface) est conservée dans `extra` ; les colonnes dérivées servent aux recherches et rapports.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
$mbPrev = set_exception_handler(static function (Throwable $e) use (&$mbPrev): void { if ($e instanceof MbError) { g_fail($e->getCode() ?: 422, $e->getMessage()); } if (is_callable($mbPrev)) { $mbPrev($e); } else { throw $e; } });
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
$act = (string) ($_GET['a'] ?? '');

const MB_MAX_RECORD = 700000;   // octets par fiche (photo comprise)

/** Erreur d'une opération : permet un résultat par opération dans les lots (batch) au lieu d'arrêter toute la requête. */
final class MbError extends RuntimeException {}
function mb_fail(int $code, string $msg): never { throw new MbError($msg, $code); }
function mb_need(array $U, string $action): void
{
    if (!ua_can($U, 'membres', $action)) { g_security_log('right_denied', 'u=' . (int) $U['id'] . ' membres.' . $action); mb_fail(403, 'Accès refusé : droit « membres / ' . $action . ' » non accordé.'); }
}

function mb_json($v): array
{
    if (is_array($v)) { return $v; }
    $d = is_string($v) ? json_decode($v, true) : null;
    return is_array($d) ? $d : [];
}

function mb_date($v): ?string
{
    $v = is_string($v) ? trim($v) : '';
    return preg_match('/^\d{4}-\d{2}-\d{2}/', $v) && strtotime(substr($v, 0, 10)) !== false ? substr($v, 0, 10) : null;
}

/** Valide et prépare une fiche venant du navigateur : jamais de confiance dans l'identité, l'église ni les droits. */
function mb_prepare(array $rec): array
{
    // V1.66 : le code personnel d'un membre n'est JAMAIS conservé dans la fiche (il vit, haché, dans member_access).
    unset($rec['pinh'], $rec['pin'], $rec['pwd'], $rec['pw']);
    $id = isset($rec['id']) ? (string) $rec['id'] : '';
    if (!preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $id)) { mb_fail(422, 'Identifiant de fiche invalide.'); }
    $nom = trim((string) ($rec['nom'] ?? ''));
    if (mb_strlen($nom) < 2 || mb_strlen($nom) > 150) { mb_fail(422, 'Nom invalide (2 à 150 caractères).'); }
    $sexe = strtoupper(trim((string) ($rec['sexe'] ?? '')));
    if ($sexe !== '' && !in_array($sexe, ['M', 'F'], true)) { mb_fail(422, 'Sexe invalide (M ou F).'); }
    $json = json_encode($rec, JSON_UNESCAPED_UNICODE);
    if ($json === false || strlen($json) > MB_MAX_RECORD) { mb_fail(413, 'Fiche trop volumineuse.'); }
    $tel = mb_substr(trim((string) ($rec['tel'] ?? '')), 0, 40);
    $bapt = mb_date($rec['bapt'] ?? '');
    $age = isset($rec['age']) && is_numeric($rec['age']) && (int) $rec['age'] >= 0 && (int) $rec['age'] < 150 ? (int) $rec['age'] : null;
    return ['legacy' => $id, 'nom' => $nom, 'sexe' => $sexe !== '' ? $sexe : null, 'statut' => mb_substr(trim((string) ($rec['statut'] ?? '')), 0, 30) ?: null,
        'categorie' => mb_substr(trim((string) ($rec['categorie'] ?? '')), 0, 40) ?: null, 'tel' => $tel !== '' ? $tel : null, 'email' => (filter_var(strtolower(trim((string) ($rec['email'] ?? ''))), FILTER_VALIDATE_EMAIL) ? mb_substr(strtolower(trim((string) $rec['email'])), 0, 150) : null), 'adr' => mb_substr(trim((string) ($rec['adr'] ?? '')), 0, 255) ?: null,
        'bapt' => $bapt, 'baptise' => $bapt !== null, 'joined' => mb_date($rec['date'] ?? ''), 'age' => $age, 'num' => mb_substr(trim((string) ($rec['numero'] ?? $rec['num'] ?? '')), 0, 40) ?: null, 'json' => $json];
}

function mb_out(array $r): array
{
    $d = mb_json($r['extra']);
    unset($d['pinh'], $d['pin'], $d['pwd'], $d['pw']);
    $lid = (string) ($r['legacy_id'] ?? '');
    if ($lid === '') { $lid = 'srv' . $r['id']; }
    $d['id'] = $lid;
    return ['id' => $lid, 'sid' => (int) $r['id'], 'v' => (string) $r['updated_at'], 'data' => $d];
}

function mb_find(PDO $pdo, int $church, string $legacy): ?array
{
    // L'identifiant d'origine n'est unique qu'au sein d'une église (migration 10) : une fiche d'une autre église n'existe pas pour cet utilisateur.
    $r = g_query($pdo, 'SELECT id, church_id, legacy_id, full_name, extra, updated_at FROM members WHERE church_id = ? AND legacy_id = ?', [$church, $legacy])->fetch();
    if (!$r && preg_match('/^srv(\d{1,12})$/', $legacy, $x)) { $r = g_query($pdo, 'SELECT id, church_id, legacy_id, full_name, extra, updated_at FROM members WHERE church_id = ? AND id = ?', [$church, (int) $x[1]])->fetch(); }
    return $r ?: null;
}

/* ───── MAJ 08/12-L : anti-doublon de membres côté serveur (même nom, mêmes mots dans n'importe quel ordre, téléphone compatible) ───── */
function mb_name_key(string $s): string
{
    $t = function_exists('iconv') ? (string) @iconv('UTF-8', 'ASCII//TRANSLIT', $s) : $s;
    $w = preg_split('/[^a-z0-9]+/', strtolower($t !== '' ? $t : $s), -1, PREG_SPLIT_NO_EMPTY) ?: [];
    sort($w);
    return implode(' ', $w);
}
function mb_dup_find(PDO $pdo, int $church, array $p): ?array
{
    static $cache = [];
    if (!isset($cache[$church])) {
        $cache[$church] = [];
        foreach (g_query($pdo, 'SELECT legacy_id, full_name, phone, status FROM members WHERE church_id = ?', [$church])->fetchAll() as $r) {
            $st = strtolower((string) @iconv('UTF-8', 'ASCII//TRANSLIT', (string) $r['status']));
            if (preg_match('/transf|dece|radi/', $st)) { continue; }
            $cache[$church][] = ['k' => mb_name_key((string) $r['full_name']), 'nom' => (string) $r['full_name'], 'tel' => substr(preg_replace('/\D+/', '', (string) $r['phone']), -9), 'id' => (string) $r['legacy_id']];
        }
    }
    $k = mb_name_key($p['nom']); $t = substr(preg_replace('/\D+/', '', (string) $p['tel']), -9);
    if ($k === '') { return null; }
    foreach ($cache[$church] as $c) {
        if ($c['k'] !== $k || $c['id'] === $p['legacy']) { continue; }
        if (strlen($t) >= 8 && strlen($c['tel']) >= 8 && $t !== $c['tel']) { continue; }   // homonymes avec deux numéros différents : pas un doublon
        return $c;
    }
    $cache[$church][] = ['k' => $k, 'nom' => $p['nom'], 'tel' => $t, 'id' => $p['legacy']];
    return null;
}

function mb_save(PDO $pdo, array $U, int $church, array $rec, ?string $baseV): array
{
    $p = mb_prepare($rec);
    $cur = mb_find($pdo, $church, $p['legacy']);
    if ($cur) {
        mb_need($U, 'edit');
        if ($baseV !== null && $baseV !== '' && $baseV !== (string) $cur['updated_at']) { return ['status' => 409, 'error' => 'La fiche a été modifiée par quelqu\'un d\'autre.', 'current' => mb_out($cur)]; }
        g_tx($pdo, function () use ($pdo, $p, $cur) {
            g_query($pdo, 'UPDATE members SET full_name=?, gender=?, status=?, category=?, member_no=?, age=?, phone=?, address=?, email=?, is_baptised=?, baptised_at=?, joined_at=?, extra=? WHERE id=?',
                [$p['nom'], $p['sexe'], $p['statut'], $p['categorie'], $p['num'], $p['age'], $p['tel'], $p['adr'], $p['email'], $p['baptise'], $p['bapt'], $p['joined'], $p['json'], (int) $cur['id']]);
        });
        $row = mb_find($pdo, $church, $p['legacy']);
        return ['status' => 200, 'created' => false] + mb_out($row);
    }
    mb_need($U, 'add');
    if (($dup = mb_dup_find($pdo, $church, $p))) { return ['status' => 409, 'dup' => true, 'existing' => $dup['id'], 'error' => 'Doublon : « ' . $dup['nom'] . ' » existe déjà dans cette église. Enregistrement bloqué.']; }
    try {
        g_tx($pdo, function () use ($pdo, $p, $church, $U) {
            g_query($pdo, 'DELETE FROM data_trash WHERE entity = ? AND entity_id = ? AND church_id = ?', ['membres', $p['legacy'], $church]);   // la fiche est de nouveau vivante : plus de copie en corbeille
            g_query($pdo, 'INSERT INTO members (church_id, full_name, gender, status, category, member_no, age, phone, address, is_baptised, baptised_at, joined_at, created_by, extra, legacy_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                [$church, $p['nom'], $p['sexe'], $p['statut'], $p['categorie'], $p['num'], $p['age'], $p['tel'], $p['adr'], $p['baptise'], $p['bapt'], $p['joined'], mb_substr($U['full_name'], 0, 150), $p['json'], $p['legacy']]);
        });
    } catch (PDOException $e) {
        if (str_starts_with((string) $e->getCode(), '23')) { g_security_log('member_id_conflict', 'u=' . (int) $U['id']); mb_fail(409, 'Identifiant de fiche déjà utilisé.'); }
        throw $e;
    }
    return ['status' => 201, 'created' => true] + mb_out(mb_find($pdo, $church, $p['legacy']));
}

function mb_delete(PDO $pdo, array $U, int $church, string $legacy): array
{
    if (!empty($U['is_super'])) { mb_need($U, 'delete'); }
    ua_delete_gate($pdo, $U, 'membres', $legacy);   // MAJ 08/12-SEC : suppression = superadmin, ou admin sur ORDRE du superadmin
    $cur = mb_find($pdo, $church, $legacy);
    if (!$cur) { return ['status' => 404, 'error' => 'Fiche introuvable.']; }
    try {
        g_tx($pdo, function () use ($pdo, $U, $church, $cur) {
            g_query($pdo, 'INSERT INTO data_trash (entity, entity_id, church_id, payload, deleted_by) VALUES (?,?,?,?,?)', ['membres', (string) $cur['legacy_id'], $church, json_encode(mb_json($cur['extra']), JSON_UNESCAPED_UNICODE), $U['id']]);
            g_query($pdo, 'DELETE FROM members WHERE id = ?', [(int) $cur['id']]);
            ua_audit($pdo, $U, 'member_deleted', 'members', (string) $cur['legacy_id'], ['nom' => $cur['full_name']]);
        });
    } catch (PDOException $e) {
        g_security_log('member_delete_blocked');
        return ['status' => 409, 'error' => 'Suppression impossible : la fiche est encore liée à d\'autres données.'];
    }
    return ['status' => 200, 'ok' => true];
}

/** Même personne probable : même église, même nom normalisé et même téléphone (ou aucun téléphone des deux côtés). */
function mb_dup_key(string $nom, ?string $tel): string { return ua_norm($nom) . '|' . preg_replace('/\D+/', '', (string) $tel); }


/** Fusion des doublons (même église, même nom normalisé ET même téléphone ≥ 8 chiffres). Garde la fiche la plus complète ; liens et données rattachés au doublon sont reportés ; la copie va en corbeille (restaurable). */
function mb_dedupe_church(PDO $pdo, array $U, int $church, bool $apply): array
{
    $rows = g_query($pdo, 'SELECT id, legacy_id, full_name, phone, status, birth_date, address, department_id, member_no, joined_at FROM members WHERE church_id = ? ORDER BY id', [$church])->fetchAll();
    $groups = [];
    foreach ($rows as $r) {
        if (preg_match('/transf|dece|radi/', strtolower((string) @iconv('UTF-8', 'ASCII//TRANSLIT', (string) $r['status'])))) { continue; }
        $k = mb_name_key((string) $r['full_name']); if ($k === '') { continue; }
        $tel = substr(preg_replace('/\D+/', '', (string) $r['phone']), -9);
        if (strlen($tel) < 8) { continue; }
        $groups[$k . '|' . $tel][] = $r;
    }
    $fks = [];
    try {
        $q = g_is_pg($pdo)
            ? "SELECT k.conrelid::regclass::text AS t, a.attname AS c FROM pg_constraint k JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = ANY(k.conkey) WHERE k.contype = 'f' AND k.confrelid = 'members'::regclass"
            : "SELECT TABLE_NAME AS t, COLUMN_NAME AS c FROM information_schema.KEY_COLUMN_USAGE WHERE REFERENCED_TABLE_NAME = 'members' AND TABLE_SCHEMA = DATABASE()";
        $fks = $pdo->query($q)->fetchAll();
    } catch (Throwable $e) { $fks = []; }
    $rep = ['eglise' => $church, 'groupes' => 0, 'supprimes' => 0, 'details' => []];
    foreach ($groups as $g) {
        if (count($g) < 2) { continue; }
        usort($g, static function ($a, $b) {
            $sc = static fn ($r) => (int) !empty($r['birth_date']) + (int) !empty($r['address']) + (int) !empty($r['department_id']) + (int) !empty($r['member_no']) + (int) !empty($r['joined_at']);
            return ($sc($b) <=> $sc($a)) ?: ((int) $a['id'] <=> (int) $b['id']);
        });
        $keep = array_shift($g); $rep['groupes']++;
        foreach ($g as $d) {
            $rep['details'][] = ['garde' => $keep['full_name'], 'doublon_id' => (string) $d['legacy_id']];
            if (!$apply) { continue; }
            foreach ($fks as $f) {
                if (!preg_match('/^[A-Za-z0-9_."]+$/', (string) $f['t']) || !preg_match('/^[A-Za-z0-9_]+$/', (string) $f['c'])) { continue; }
                try { g_query($pdo, 'UPDATE ' . $f['t'] . ' SET ' . $f['c'] . ' = ? WHERE ' . $f['c'] . ' = ?', [(int) $keep['id'], (int) $d['id']]); } catch (Throwable $e) { /* conflit d'unicité : la ligne du doublon est supprimée avec lui */ }
            }
            $r = mb_delete($pdo, $U, $church, (string) $d['legacy_id']);
            if (($r['status'] ?? 500) < 300) { $rep['supprimes']++; }
        }
    }
    return $rep;
}

/* ───────────────────────────── GET ───────────────────────────── */
if ($method === 'GET') {
    ua_require($U, 'membres', $act === 'trash' ? 'delete' : 'view');
    $church = ua_church_scope($U, $_GET['church_id'] ?? null);
    $w = $church === null ? '' : ' WHERE m.church_id = ?';
    $a = $church === null ? [] : [$church];
    $multi = ua_multi_filter($U, 'm.church_id', $_GET['church_id'] ?? null);
    if ($multi && $act !== 'get' && $act !== 'trash') { $w = ' WHERE ' . $multi[0]; $a = $multi[1]; }
    if ($act === 'count') { g_json(200, ['ok' => true, 'count' => (int) g_query($pdo, 'SELECT COUNT(*) FROM members m' . $w, $a)->fetchColumn()]); }
    if ($act === 'sync') {
        $rows = g_query($pdo, 'SELECT m.id, m.legacy_id, m.extra, m.updated_at FROM members m' . $w . ' ORDER BY m.id', $a)->fetchAll();
        g_json(200, ['ok' => true, 'church_id' => $church, 'count' => count($rows), 'members' => array_map('mb_out', $rows)]);
    }
    if ($act === 'get') {
        if ($church === null) { g_fail(422, 'church_id requis (compte global).'); }
        $r = mb_find($pdo, $church, (string) ($_GET['id'] ?? ''));
        if (!$r) { g_fail(404, 'Fiche introuvable.'); }
        g_json(200, ['ok' => true] + mb_out($r));
    }
    if ($act === 'trash') {
        ua_require($U, 'membres', 'view');
        $rows = g_query($pdo, "SELECT id, entity_id, payload, created_at FROM data_trash WHERE entity = 'membres'" . ($church === null ? '' : ' AND church_id = ?') . ' ORDER BY id DESC LIMIT 200', $a)->fetchAll();
        g_json(200, ['ok' => true, 'trash' => array_map(fn ($r) => ['id' => (int) $r['id'], 'member_id' => $r['entity_id'], 'nom' => mb_json($r['payload'])['nom'] ?? '', 'data' => mb_json($r['payload']), 'supprime_le' => $r['created_at']], $rows)]);
    }
    if ($act !== '') { g_fail(404, 'Action inconnue.'); }
    [$limit, $offset] = g_page();
    $where = []; $args = [];
    if ($multi) { $where[] = $multi[0]; $args = array_merge($args, $multi[1]); }
    elseif ($church !== null) { $where[] = 'm.church_id = ?'; $args[] = $church; }
    if (isset($_GET['q']) && $_GET['q'] !== '') { $where[] = 'm.full_name ' . (g_is_pg($pdo) ? 'ILIKE' : 'LIKE') . " ? ESCAPE '|'"; $args[] = '%' . g_like(g_str($_GET['q'], 'q', 1, 100)) . '%'; }
    $ww = $where ? ' WHERE ' . implode(' AND ', $where) : '';
    $from = ' FROM members m JOIN churches c ON c.id = m.church_id JOIN districts d ON d.id = c.district_id' . $ww;
    $total = (int) g_query($pdo, 'SELECT COUNT(*)' . $from, $args)->fetchColumn();
    $rows = g_query($pdo, 'SELECT m.id, m.church_id, m.full_name, m.gender, m.is_baptised, m.baptised_at, m.created_at, c.nom AS eglise, d.nom AS district' . $from . ' ORDER BY m.id DESC LIMIT ? OFFSET ?', array_merge($args, [$limit, $offset]))->fetchAll();
    foreach ($rows as &$r) { $r['is_baptised'] = (bool) $r['is_baptised']; }
    unset($r);
    g_json(200, ['ok' => true, 'data' => $rows, 'meta' => ['total' => $total, 'limit' => $limit, 'offset' => $offset]]);
}

/* ───────────────────────────── POST ───────────────────────────── */
$in = g_input(3145728);
$church = ua_church_scope($U, $in['church_id'] ?? null);
if ($church === null && $U['is_super'] && $act === 'import' && trim((string) ($in['church_name'] ?? '')) !== '') { $church = ua_church($pdo, (string) $in['church_name']); }
// V1.82 : compte global sans église choisie → s'il n'existe qu'UNE église sur le serveur, c'est elle ; sinon refus explicite (aucune église devinée)
if ($church === null && $U['is_super'] && !empty($U['church_id'])) { $church = (int) $U['church_id']; }   // super rattaché à une église : c'est l'église par défaut
if ($church === null && $U['is_super']) {
    $all = g_query($pdo, 'SELECT id FROM churches ORDER BY id LIMIT 2')->fetchAll();
    if (count($all) === 1) { $church = (int) $all[0]['id']; }
}
if ($act === 'dedupe') {   // fusion des doublons : super administrateur seulement ; apply=1 pour appliquer (sinon simple rapport)
    if (empty($U['is_super'])) { g_fail(403, 'Réservé au super administrateur.'); }
    $ids = $church !== null ? [$church] : array_map('intval', array_column(g_query($pdo, 'SELECT id FROM churches ORDER BY id')->fetchAll(), 'id'));
    $out = []; $tot = 0;
    foreach ($ids as $cid) { $r = mb_dedupe_church($pdo, $U, (int) $cid, !empty($in['apply'])); if ($r['groupes']) { $out[] = $r; } $tot += $r['supprimes']; }
    g_json(200, ['ok' => true, 'applique' => !empty($in['apply']), 'supprimes' => $tot, 'eglises' => $out]);
}
if ($church === null) { g_fail(422, 'Choisissez d\'abord l\'église concernée : un compte global doit indiquer l\'église de la fiche (church_id).'); }

if ($act === '') {   // format historique : création simple
    ua_require($U, 'membres', 'add');
    $rec = ['id' => 'srv' . bin2hex(random_bytes(6)), 'nom' => $in['full_name'] ?? '', 'sexe' => $in['gender'] ?? '', 'statut' => 'Membre'];
    if (!empty($in['baptised_at'])) { $rec['bapt'] = g_date($in['baptised_at'], 'baptised_at'); }
    $r = mb_save($pdo, $U, $church, $rec, null);
    g_json(201, ['ok' => true, 'id' => $r['sid']]);
}
if ($act === 'save') {
    $r = mb_save($pdo, $U, $church, (array) ($in['record'] ?? []), isset($in['base_version']) ? (string) $in['base_version'] : null);
    $st = $r['status']; unset($r['status']);
    g_json($st, ['ok' => $st < 300] + $r);
}
if ($act === 'delete') {
    $r = mb_delete($pdo, $U, $church, (string) ($in['id'] ?? ''));
    $st = $r['status']; unset($r['status']);
    g_json($st, ['ok' => $st < 300] + $r);
}
if ($act === 'restore') {
    ua_require($U, 'membres', 'delete');
    $t = g_query($pdo, "SELECT id, entity_id, payload FROM data_trash WHERE id = ? AND entity = 'membres' AND church_id = ?", [g_int($in['id'] ?? null, 'id'), $church])->fetch();
    if (!$t) { g_fail(404, 'Élément introuvable dans la corbeille.'); }
    if (mb_find($pdo, $church, (string) $t['entity_id'])) { g_fail(409, 'Cette fiche existe déjà.'); }
    $rec = mb_json($t['payload']); $rec['id'] = (string) $t['entity_id'];
    g_tx($pdo, function () use ($pdo, $U, $church, $rec, $t) {
        $sv = mb_save($pdo, $U, $church, $rec, null);
        if (is_array($sv) && isset($sv['status']) && (int) $sv['status'] >= 300) { throw new MbError((string) ($sv['error'] ?? 'Restauration impossible : une fiche de même identité existe déjà.'), (int) $sv['status']); }
        g_query($pdo, 'DELETE FROM data_trash WHERE id = ?', [(int) $t['id']]);
        ua_audit($pdo, $U, 'member_restored', 'members', (string) $t['entity_id']);
    });
    g_json(200, ['ok' => true]);
}
if ($act === 'transfer') {   // V1.75 — transfert de membre : UNE SEULE exécution (idempotence serveur + unicité en base)
    mb_need($U, 'edit');
    $idem = trim((string) ($in['idem'] ?? ''));
    if ($idem === '') { g_fail(422, 'Clé d\'opération « idem » obligatoire.'); }
    if (strlen($idem) > 80 || !preg_match('/^[A-Za-z0-9._:-]+$/', $idem)) { g_fail(422, 'Clé « idem » invalide.'); }
    $legacy = (string) ($in['id'] ?? '');
    if (!preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $legacy)) { g_fail(422, 'Identifiant de fiche invalide.'); }
    if (empty($in['to_church_id']) && trim((string) ($in['to_church_name'] ?? '')) !== '') {   // église de destination désignée par son nom (jamais créée ici)
        $in['to_church_id'] = (int) g_query($pdo, 'SELECT id FROM churches WHERE legacy_id = ?', ['egl:' . ua_norm(trim((string) $in['to_church_name']))])->fetchColumn() ?: null;
    }
    $to = g_int($in['to_church_id'] ?? null, 'to_church_id', 1);
    $motif = mb_substr(trim((string) ($in['motif'] ?? '')), 0, 500);
    $date = mb_date($in['date'] ?? '') ?? gmdate('Y-m-d');
    $look = static function (string $where, array $args) use ($pdo): ?array {
        $r = g_query($pdo, 'SELECT id, church_id, member_id, ref, status, to_church_id, full_name FROM member_transfers WHERE ' . $where, $args)->fetch();
        return $r ?: null;
    };
    $replay = static function (array $t, bool $same) {
        if (!$same) { return [409, ['ok' => false, 'error' => 'Ce membre a déjà été transféré (opération ' . $t['ref'] . ') : aucun second transfert n\'est possible.', 'transfer_ref' => $t['ref']]]; }
        return [200, ['ok' => true, 'replay' => true, 'transfer_id' => (int) $t['id'], 'ref' => $t['ref'], 'status' => $t['status'], 'message' => 'Transfert déjà exécuté : aucun doublon créé.']];
    };
    $run = static function () use ($pdo, $U, $church, $idem, $legacy, $to, $motif, $date, $look, $replay): array {
        if ($t = $look('idem_key = ?', [$idem])) {
            if ((int) $t['church_id'] !== $church) { return [409, ['ok' => false, 'error' => 'Clé d\'opération déjà utilisée.']]; }
            return $replay($t, true);
        }
        $m = g_query($pdo, 'SELECT id, full_name, status, extra FROM members WHERE church_id = ? AND legacy_id = ? FOR UPDATE', [$church, $legacy])->fetch();
        if (!$m) { return [404, ['ok' => false, 'error' => 'Fiche introuvable.']]; }
        // Une autre transaction a pu terminer entre-temps (verrou levé) : on relit la clé puis l'état du membre.
        if ($t = $look('idem_key = ?', [$idem])) { return $replay($t, (int) $t['church_id'] === $church); }
        if ($t = $look('open_key = ?', [(int) $m['id']])) { return $replay($t, false); }
        if (in_array((string) $m['status'], ['Transféré', 'Radié'], true)) { return [409, ['ok' => false, 'error' => 'Ce membre est déjà « ' . $m['status'] . ' » : aucun transfert possible.']]; }
        if ($to === $church) { return [422, ['ok' => false, 'error' => 'L\'église de destination doit être différente de l\'église d\'origine.']]; }
        if (!g_query($pdo, 'SELECT 1 FROM churches WHERE id = ?', [$to])->fetch()) { return [422, ['ok' => false, 'error' => 'Église de destination introuvable.']]; }
        $ref = 'TRM-' . gmdate('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));
        g_query($pdo, 'INSERT INTO member_transfers (church_id, to_church_id, member_id, full_name, direction, status, ref, reason, transfer_date, created_by, legacy_id, idem_key, open_key, executed_by, executed_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
            [$church, $to, (int) $m['id'], $m['full_name'], 'OUT', 'EXECUTE', $ref, $motif !== '' ? $motif : null, $date, mb_substr($U['full_name'], 0, 150), 'srv' . bin2hex(random_bytes(8)), $idem, (int) $m['id'], (int) $U['id'], gmdate('Y-m-d H:i:s')]);
        $dn = (string) g_query($pdo, 'SELECT nom FROM churches WHERE id = ?', [$to])->fetchColumn();
        $x = mb_json($m['extra']); $x['statut'] = 'Transféré'; $x['lockStatut'] = false; $x['active'] = false; $x['transferredAt'] = $date; $x['transferVers'] = $dn; $x['transfertRef'] = $ref; $x['transfertDate'] = $date;
        g_query($pdo, 'UPDATE members SET status = ?, extra = ? WHERE id = ?', ['Transféré', json_encode($x, JSON_UNESCAPED_UNICODE), (int) $m['id']]);
        require_once dirname(__DIR__, 2) . '/config/transferlock.php'; tl_deactivate($pdo, (int) $m['id']);   // MAJ 06/12 : accès membre coupé dans l'église d'origine
        ua_audit($pdo, $U, 'member_transferred', 'members', $legacy, ['ref' => $ref, 'to' => $to]);
        $id = (int) g_query($pdo, 'SELECT id FROM member_transfers WHERE idem_key = ?', [$idem])->fetchColumn();
        return [201, ['ok' => true, 'replay' => false, 'transfer_id' => $id, 'ref' => $ref, 'status' => 'EXECUTE', 'message' => 'Transfert exécuté.']];
    };
    try {
        [$st, $body] = g_tx($pdo, $run);
    } catch (PDOException $e) {
        if (!str_starts_with((string) $e->getCode(), '23')) { throw $e; }
        // Course perdue contre la contrainte d'unicité de la base : la transaction est annulée, on renvoie l'opération gagnante.
        $t = $look('idem_key = ?', [$idem]);
        if ($t) { [$st, $body] = $replay($t, (int) $t['church_id'] === $church); }
        else { $mem = g_query($pdo, 'SELECT id FROM members WHERE church_id = ? AND legacy_id = ?', [$church, $legacy])->fetch(); $t = $mem ? $look('open_key = ?', [(int) $mem['id']]) : null; [$st, $body] = $t ? $replay($t, false) : [409, ['ok' => false, 'error' => 'Opération en conflit : réessayez.']]; }
    }
    if ($st >= 400) { g_security_log('member_transfer_refused', 'u=' . (int) $U['id'] . ' st=' . $st); }
    g_json($st, $body);
}
if ($act === 'batch') {
    $ops = $in['ops'] ?? null;
    if (!is_array($ops) || count($ops) > 200) { g_fail(422, 'ops : liste (200 maximum) requise.'); }
    $res = [];
    foreach ($ops as $o) {
        $o = is_array($o) ? $o : [];
        try {
            if (($o['op'] ?? '') === 'save') { $r = mb_save($pdo, $U, $church, (array) ($o['record'] ?? []), isset($o['base_version']) ? (string) $o['base_version'] : null); }
            elseif (($o['op'] ?? '') === 'delete') { $r = mb_delete($pdo, $U, $church, (string) ($o['id'] ?? '')); }
            else { $r = ['status' => 422, 'error' => 'Opération inconnue.']; }
        } catch (MbError $e) { $r = ['status' => $e->getCode() ?: 422, 'error' => $e->getMessage()]; } catch (Throwable $e) { $r = ['status' => 500, 'error' => 'Erreur serveur.']; }
        $res[] = ['op' => $o['op'] ?? null, 'id' => $o['id'] ?? ($o['record']['id'] ?? null)] + $r;
    }
    g_json(200, ['ok' => true, 'results' => $res]);
}
if ($act === 'import') {
    ua_require($U, 'membres', 'add');
    $recs = $in['records'] ?? null;
    if (!is_array($recs) || count($recs) > 2000) { g_fail(422, 'records : liste (2000 maximum) requise.'); }
    $dry = !empty($in['dry_run']); $acceptDup = !empty($in['accept_duplicates']);
    $existing = [];
    foreach (g_query($pdo, 'SELECT legacy_id, full_name, phone FROM members WHERE church_id = ?', [$church])->fetchAll() as $r) { $existing[mb_dup_key((string) $r['full_name'], $r['phone'])] = (string) $r['legacy_id']; }
    $seenLegacy = [];
    foreach (g_query($pdo, 'SELECT legacy_id FROM members WHERE church_id = ?', [$church])->fetchAll(PDO::FETCH_COLUMN) as $l) { $seenLegacy[(string) $l] = true; }
    $rep = ['recus' => count($recs), 'crees' => 0, 'deja_presents' => 0, 'doublons_probables' => [], 'erreurs' => []];
    $toInsert = [];
    foreach ($recs as $i => $rec) {
        try {
            if (!is_array($rec)) { throw new RuntimeException('fiche invalide'); }
            $p = mb_prepare($rec);
            if (isset($seenLegacy[$p['legacy']])) { $rep['deja_presents']++; continue; }
            $k = mb_dup_key($p['nom'], $p['tel']);
            if (isset($existing[$k]) && !$acceptDup) { $rep['doublons_probables'][] = ['id' => $p['legacy'], 'nom' => $p['nom'], 'ressemble_a' => $existing[$k]]; continue; }
            $seenLegacy[$p['legacy']] = true; $existing[$k] = $p['legacy'];
            $toInsert[] = $p;
        } catch (Throwable $e) { $rep['erreurs'][] = ['rang' => $i, 'id' => is_array($rec) ? ($rec['id'] ?? null) : null, 'raison' => 'fiche refusée']; }
    }
    $rep['a_creer'] = count($toInsert);
    if (!$dry && $toInsert) {
        ua_require($U, 'membres', 'add');
        g_tx($pdo, function () use ($pdo, $U, $church, $toInsert) {
            foreach ($toInsert as $p) {
                g_query($pdo, 'INSERT INTO members (church_id, full_name, gender, status, category, member_no, age, phone, address, is_baptised, baptised_at, joined_at, created_by, extra, legacy_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                    [$church, $p['nom'], $p['sexe'], $p['statut'], $p['categorie'], $p['num'], $p['age'], $p['tel'], $p['adr'], $p['baptise'], $p['bapt'], $p['joined'], mb_substr($U['full_name'], 0, 150), $p['json'], $p['legacy']]);
            }
            ua_audit($pdo, $U, 'members_import', 'members', null, ['crees' => count($toInsert)]);
        });
        $rep['crees'] = count($toInsert);
    }
    $rep['total_serveur'] = (int) g_query($pdo, 'SELECT COUNT(*) FROM members WHERE church_id = ?', [$church])->fetchColumn();
    g_json(200, ['ok' => true, 'dry_run' => $dry] + $rep);
}
g_fail(404, 'Action inconnue.');
