<?php
declare(strict_types=1);

/**
 * GEGISS — relais de synchronisation de la messagerie / du courrier entre appareils (V1.67 : AUTHENTIFIÉ PAR COMPTE).
 *
 *   POST /api/relay.php?a=push   {items:[{k,id,u,a,b,body|del}]}   → {ok:true, n, rejected, errors}
 *   POST /api/relay.php?a=pull   {since, kinds?:[…]}               → {ok:true, items:[…], srv, more}
 *   GET  /api/relay.php?a=held                                     → éléments « en attente » (Super Administrateur seul)
 *   POST /api/relay.php?a=adopt  {k,id,church_id}                  → rattache explicitement un élément en attente (Super seul)
 *
 * Authentification OBLIGATOIRE : jeton d'application (porte d'appareil) + session de compte (X-User-Token) ou session fédérale (X-Fed-Token).
 * L'ancienne clé partagée RELAY_KEY n'est PLUS acceptée, nulle part : elle ne donne plus aucun accès.
 * L'église (ou la fédération) est déterminée CÔTÉ SERVEUR à partir du compte, jamais à partir de la requête :
 *  - lecture : seulement les éléments dont l'église propriétaire ou destinataire est la mienne ;
 *  - écriture / remplacement / suppression : seulement sur MES éléments (propriétaire = mon église), jamais sur ceux d'un autre ;
 *  - une ligne sans propriétaire établi de façon fiable est « en attente » : conservée, invisible et intouchable pour les comptes d'église.
 *  - les sauvegardes (type « bk ») ne transitent plus par le relais (voir sauvegardes.php).
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';
require_once dirname(__DIR__, 2) . '/config/fedauth.php';

const RELAY_MAX_BODY   = 6291456;   // 6 Mo par requête
const RELAY_MAX_ITEM   = 2097152;   // 2 Mo par élément
const RELAY_MAX_ITEMS  = 100;       // éléments par push
const RELAY_PULL_LIMIT = 200;       // éléments par pull
const RELAY_MAX_EGLS   = 60;

/** Réponse d'erreur au format attendu par l'application : {ok:false, err:"…"}. */
function relay_fail(int $status, string $msg): never
{
    g_json($status, ['ok' => false, 'err' => $msg]);
}

$method = g_boot(['GET', 'POST']);

if (g_rate_count('relay', 600, true) > 15000) {            // garde-fou global par IP
    g_security_log('relay_flood');
    header('Retry-After: 60');
    relay_fail(429, 'Trop de requêtes.');
}

g_require_auth();                                         // porte d'appareil (jeton d'application)
$pdo = g_db();

/** Clé d'église identique à celle de l'application : sans accents, minuscules, sans espaces en bordure. */
function rl_key(string $s): string
{
    $t = class_exists('Normalizer') ? (string) Normalizer::normalize($s, Normalizer::FORM_D) : $s;
    return trim(mb_strtolower((string) preg_replace('/\p{Mn}/u', '', $t), 'UTF-8'));
}

/** Identité de l'appelant : ['type'=>church|super|fed, …]. Toujours relue en base (droits, blocage, session révoquée). */
function rl_identity(PDO $pdo): array
{
    if (trim((string) ($_SERVER['HTTP_X_USER_TOKEN'] ?? '')) !== '') {
        $u = ua_user($pdo);
        if ($u['is_super']) { return ['type' => 'super', 'user' => $u, 'church' => null, 'key' => null, 'fed' => null]; }
        if ($u['church_id'] === null) { g_security_log('relay_no_church', 'u=' . $u['id']); relay_fail(403, 'Votre compte n\'est rattaché à aucune église.'); }
        $c = g_query($pdo, 'SELECT c.id, c.nom, f.code AS fed_code FROM churches c LEFT JOIN districts d ON d.id = c.district_id LEFT JOIN federations f ON f.id = d.federation_id WHERE c.id = ?', [$u['church_id']])->fetch();
        if (!$c) { relay_fail(403, 'Église introuvable.'); }
        $keys = [rl_key((string) $c['nom']) => (int) $c['id']];       // eglise active, puis les autres eglises confiees
        foreach (($u['churches'] ?? []) as $o) { $n = g_query($pdo, 'SELECT nom FROM churches WHERE id = ?', [(int) $o])->fetchColumn(); if ($n) { $keys += [rl_key((string) $n) => (int) $o]; } }
        return ['type' => 'church', 'keys' => $keys, 'user' => $u, 'church' => (int) $c['id'], 'key' => rl_key((string) $c['nom']), 'fed' => $c['fed_code'] !== null ? strtolower((string) $c['fed_code']) : null];
    }
    if (trim((string) ($_SERVER['HTTP_X_FED_TOKEN'] ?? '')) !== '') {
        $a = fed_account($pdo);
        $ids = fed_scope_federations($pdo, $a);
        $codes = [];
        if ($ids) { $codes = array_map('strtolower', g_query($pdo, 'SELECT code FROM federations WHERE id IN (' . implode(',', array_map('intval', $ids)) . ')')->fetchAll(PDO::FETCH_COLUMN)); }
        if (strtoupper((string) $a['fed_code']) === 'UCO') { $codes[] = 'uco'; }
        return ['type' => 'fed', 'acct' => $a, 'federation' => $a['federation_id'] ? (int) $a['federation_id'] : null, 'fedcodes' => array_values(array_unique($codes))];
    }
    g_security_log('relay_no_session');
    relay_fail(401, 'Session de compte requise : connectez-vous (la clé partagée n\'est plus acceptée).');
}

$ID = rl_identity($pdo);
$action = (string) ($_GET['a'] ?? '');

/** Texte court sûr (type, id, église) ; retourne null si invalide. */
$clean = static function (mixed $v, int $max, string $pattern = ''): ?string {
    if (!is_string($v)) { return null; }
    $v = trim($v);
    if ($v === '' || strlen($v) > $max * 4 || mb_strlen($v, 'UTF-8') > $max || preg_match('/[\x00-\x1F]/', $v)) { return null; }
    return ($pattern === '' || preg_match($pattern, $v)) ? $v : null;
};

/** Église désignée sans ambiguïté par son nom : id, sinon null (jamais de devinette). */
function rl_unique_church(PDO $pdo, string $key): ?int
{
    static $map = null;
    if ($map === null) {
        $map = [];
        foreach (g_query($pdo, 'SELECT id, nom FROM churches')->fetchAll() as $r) { $map[rl_key((string) $r['nom'])][] = (int) $r['id']; }
    }
    return isset($map[$key]) && count($map[$key]) === 1 ? $map[$key][0] : null;
}

const RL_BROADCAST_KINDS = ['annfed', 'fedann', 'fedresp'];   // V1.93 : « fedann » = annonces de la fédération avec pièces jointes (db.fedAnn, jusque-là non relayées)
/** V1.93 — messages PRIVÉS : seuls l'expéditeur, le destinataire (ou les membres du groupe) et l'administrateur les reçoivent du serveur (avant : toute l'église les recevait, le tri se faisait à l'écran). */
const RL_PRIVATE_KINDS = ['chat', 'pchat', 'pgchat', 'pgroups'];

/** Formes d'identifiant du compte dans les messages : « u:<id local> », « u:srv<id serveur> » et ces identifiants seuls. */
function rl_self_ids(array $ID): array
{
    $l = (string) ($ID['user']['legacy_id'] ?? '');
    $sid = 'srv' . (int) ($ID['user']['id'] ?? 0);           // identifiant que le navigateur donne à un compte créé côté serveur
    $r = ['u:' . $sid, $sid];
    if ($l !== '') { $r[] = 'u:' . $l; $r[] = $l; if (str_starts_with($l, 'local:')) { $r[] = 'u:' . substr($l, 6); $r[] = substr($l, 6); } }
    return $r;
}

/** L'élément privé est-il destiné à ce compte ? (administrateur et Super : oui ; identité inconnue → refus) */
function rl_private_visible(PDO $pdo, array $ID, string $k, array $row): bool
{
    if ($ID['type'] === 'super' || (($ID['user']['role'] ?? '') === 'admin')) { return true; }
    $me = rl_self_ids($ID);
    if (!$me) { return false; }
    $b = json_decode((string) $row['body'], true);
    if (!is_array($b)) { return false; }
    $in = static fn ($v): bool => is_string($v) && in_array($v, $me, true);
    if ($k === 'chat' || $k === 'pchat') { return $in($b['from'] ?? null) || $in($b['to'] ?? null); }
    if ($k === 'pgroups') { foreach ((array) ($b['members'] ?? []) as $m) { if ($in($m)) { return true; } } return $in($b['createdBy'] ?? null); }
    if ($k === 'pgchat') {
        static $cache = [];
        $gid = (string) ($b['gid'] ?? '');
        if ($gid === '') { return $in($b['from'] ?? null); }
        if (!array_key_exists($gid, $cache)) {
            $g = g_query($pdo, "SELECT body FROM relay_items WHERE k = 'pgroups' AND id = ? AND del = 0", [$gid])->fetchColumn();
            $gb = $g ? json_decode((string) $g, true) : null;
            $cache[$gid] = is_array($gb) ? array_merge((array) ($gb['members'] ?? []), [(string) ($gb['createdBy'] ?? '')]) : [];
        }
        foreach ($cache[$gid] as $m) { if ($in($m)) { return true; } }
        return $in($b['from'] ?? null);
    }
    return true;
}

/** L'appelant est-il partie prenante (expéditeur ou destinataire) d'un élément existant ? */
function rl_participant(array $ID, array $row): bool
{
    $a = rl_key((string) $row['a']); $b = rl_key((string) $row['b']);
    if ($ID['type'] === 'church') { return isset($ID['keys'][$a]) || isset($ID['keys'][$b]) || ($row['recipient_church_id'] !== null && in_array((int) $row['recipient_church_id'], $ID['keys'], true)); }
    if ($ID['type'] === 'fed') { foreach ([$a, $b] as $x) { if (str_starts_with($x, 'fed:') && in_array(substr($x, 4), $ID['fedcodes'], true)) { return true; } } }
    return false;
}

/** Accusés seuls : renvoie le corps enregistré complété des accusés reçus, ou null si le contenu lui-même diffère. */
function rl_receipts(string $k, string $old, string $new): ?string
{
    $keys = ['chat' => ['r', 'd'], 'fchat' => ['r', 'd'], 'corr' => ['dlv', 'rd', 'st', 'trPar', 'trDate', 'trTs'], 'contact' => ['readBy'], 'pchat' => ['readBy'], 'pgchat' => ['readBy']][$k] ?? null;
    $o = json_decode($old, true); $n = json_decode($new, true);
    if ($keys === null || !is_array($o) || !is_array($n)) { return null; }
    $strip = static function (array $x) use ($keys): array { foreach (array_merge($keys, ['u']) as $f) { unset($x[$f]); } ksort($x); return $x; };
    if ($strip($o) != $strip($n)) { return null; }
    $m = $o;
    foreach ($keys as $f) {
        if (!isset($n[$f])) { continue; }
        if ($f === 'readBy') { $l = array_values(array_unique(array_merge((array) ($o[$f] ?? []), (array) $n[$f]), SORT_REGULAR)); if ($l !== ($o[$f] ?? [])) { $m[$f] = $l; } }
        elseif (in_array($f, ['r', 'd', 'dlv', 'rd'], true)) { if (empty($o[$f]) && !empty($n[$f])) { $m[$f] = $n[$f]; } }
        elseif (($n['st'] ?? '') === 'Traité' && ($o['st'] ?? '') !== 'Traité') { $m[$f] = $n[$f]; }
    }
    return $m === $o ? $old : (string) json_encode($m, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

if ($action === 'held') {
    if ($method !== 'GET' || $ID['type'] !== 'super') { g_security_log('relay_held_denied'); relay_fail(403, 'Réservé au Super Administrateur.'); }
    $lim = 200; $off = max(0, (int) ($_GET['offset'] ?? 0));
    $total = (int) g_query($pdo, 'SELECT COUNT(*) FROM relay_items WHERE owner_church_id IS NULL AND owner_federation_id IS NULL')->fetchColumn();
    $rows = g_query($pdo, 'SELECT k, id, u, srv, a, b, del, SUBSTR(body, 1, 160) AS apercu FROM relay_items WHERE owner_church_id IS NULL AND owner_federation_id IS NULL ORDER BY srv, k, id LIMIT ' . $lim . ' OFFSET ' . $off)->fetchAll();
    $churches = g_query($pdo, 'SELECT id, nom FROM churches ORDER BY nom')->fetchAll();
    foreach ($rows as &$r) {                                 // PROPOSITION seulement (jamais appliquée automatiquement) : église dont le nom est unique et correspond à a ou b
        $r['propositions'] = [];
        foreach ([$r['a'], $r['b']] as $nm) { if ($nm === '' || str_starts_with((string) $nm, 'fed:')) { continue; } $c = rl_unique_church($pdo, rl_key((string) $nm)); if ($c !== null && !in_array($c, $r['propositions'], true)) { $r['propositions'][] = $c; } }
        $r['apercu'] = $r['del'] ? '(suppression)' : preg_replace('/[\x00-\x1F]+/u', ' ', (string) $r['apercu']);
    }
    unset($r);
    g_json(200, ['ok' => true, 'total' => $total, 'offset' => $off, 'items' => $rows, 'eglises' => $churches]);
}
if ($method !== 'POST') { relay_fail(405, 'Méthode non autorisée.'); }
$p = g_input(RELAY_MAX_BODY);

if ($action === 'adopt') {
    if ($ID['type'] !== 'super') { g_security_log('relay_adopt_denied'); relay_fail(403, 'Réservé au Super Administrateur.'); }
    $list = isset($p['items']) && is_array($p['items']) ? $p['items'] : [['k' => $p['k'] ?? null, 'id' => $p['id'] ?? null]];
    if (count($list) < 1 || count($list) > 200) { relay_fail(400, 'Lot invalide (1 à 200 éléments).'); }
    $cid = g_int($p['church_id'] ?? null, 'church_id');
    $cn = g_query($pdo, 'SELECT nom FROM churches WHERE id = ?', [$cid])->fetchColumn();
    if (!$cn) { relay_fail(404, 'Église introuvable.'); }
    $force = !empty($p['force']); $okN = 0; $skip = []; $mismatch = [];
    $pdo->beginTransaction();
    try {
        foreach ($list as $e) {
            $k = $clean($e['k'] ?? null, 48, '/^[A-Za-z0-9_:.\-]+$/'); $id = $clean($e['id'] ?? null, 96, '/^[A-Za-z0-9_:.\-]+$/');
            if ($k === null || $id === null) { $skip[] = ['k' => $e['k'] ?? null, 'id' => $e['id'] ?? null, 'raison' => 'invalide']; continue; }
            $row = g_query($pdo, 'SELECT a, b FROM relay_items WHERE k = ? AND id = ? AND owner_church_id IS NULL AND owner_federation_id IS NULL', [$k, $id])->fetch();
            if (!$row) { $skip[] = ['k' => $k, 'id' => $id, 'raison' => 'introuvable ou déjà rattaché']; continue; }
            $ck = rl_key((string) $cn);
            if (!$force && rl_key((string) $row['a']) !== $ck && rl_key((string) $row['b']) !== $ck) { $mismatch[] = ['k' => $k, 'id' => $id]; continue; }   // l'église choisie n'est partie prenante ni de a ni de b : confirmation explicite exigée
            $up = g_query($pdo, 'UPDATE relay_items SET owner_church_id = ? WHERE k = ? AND id = ? AND owner_church_id IS NULL AND owner_federation_id IS NULL', [$cid, $k, $id]);
            if ($up->rowCount() === 0) { $skip[] = ['k' => $k, 'id' => $id, 'raison' => 'déjà rattaché']; continue; }
            ua_audit($pdo, $ID['user'], 'relay_item_adopted', 'relay_items', $k . '/' . $id, ['church_id' => $cid, 'force' => $force ? 1 : 0]);
            $okN++;
        }
        $pdo->commit();
    } catch (Throwable $e) { if ($pdo->inTransaction()) { $pdo->rollBack(); } throw $e; }
    if ($okN === 0 && count($list) === 1 && !$mismatch) { relay_fail(404, 'Élément introuvable ou déjà rattaché.'); }
    g_json(200, ['ok' => true, 'rattaches' => $okN, 'ignores' => $skip, 'confirmation_requise' => $mismatch]);
}

if ($action === 'push') {
    $items = $p['items'] ?? null;
    if (!is_array($items) || !array_is_list($items) || count($items) > RELAY_MAX_ITEMS) { relay_fail(400, 'Lot invalide.'); }
    $nowMs = (int) floor(microtime(true) * 1000);
    $done = 0; $rejected = 0; $errors = []; $conflicts = 0; $accepted = [];
    $deny = static function (string $k, string $id, string $why) use (&$rejected, &$errors): void {
        $rejected++;
        if (count($errors) < 20) { $errors[] = ['k' => $k, 'id' => $id, 'raison' => $why]; }
    };

    $pdo->beginTransaction();
    try {
        $maxSrv = (int) g_query($pdo, 'SELECT COALESCE(MAX(srv), 0) FROM relay_items')->fetchColumn();
        $nowMs = max($nowMs, $maxSrv + 1);
        foreach ($items as $it) {
            if (!is_array($it)) { continue; }
            $k = $clean($it['k'] ?? null, 48, '/^[A-Za-z0-9_:.\-]+$/');
            $id = $clean($it['id'] ?? null, 96, '/^[A-Za-z0-9_:.\-]+$/');
            $a = $clean($it['a'] ?? null, 150);
            $b = isset($it['b']) && $it['b'] !== '' ? $clean($it['b'], 150) : '';
            $u = $it['u'] ?? null;
            $u = is_int($u) ? $u : (is_float($u) && is_finite($u) ? (int) $u : (is_string($u) && ctype_digit($u) ? (int) $u : null));
            if ($k === null || $id === null || $a === null || $b === null || $u === null || $u < 0) { continue; }
            if ($k === 'bk' || str_starts_with($k, 'bk:')) { $deny($k, $id, 'les sauvegardes ne passent plus par le relais'); continue; }
            $del = !empty($it['del']) ? 1 : 0;
            $body = null;
            if (!$del) {
                if (!is_string($it['body'] ?? null) || strlen($it['body']) > RELAY_MAX_ITEM) { continue; }
                $body = $it['body'];
            }
            $ka = rl_key($a); $kb = rl_key($b);

            // ── propriétaire, participant et destinataire : déduits du COMPTE, jamais de la requête ──
            $ownC = null; $ownF = null; $recC = null; $recF = null;
            if ($ID['type'] === 'church') {
                $mk = isset($ID['keys'][$ka]) ? $ka : (isset($ID['keys'][$kb]) ? $kb : null);
                if ($mk === null) { g_security_log('relay_not_participant', 'u=' . $ID['user']['id']); $deny($k, $id, 'votre église n\'est pas partie prenante de cet élément'); continue; }
                $ownC = $ID['keys'][$mk];
                $other = $ka === $mk ? $kb : $ka;
            } elseif ($ID['type'] === 'fed') {
                $mine = null;
                foreach ([$ka, $kb] as $x) { if (str_starts_with($x, 'fed:') && in_array(substr($x, 4), $ID['fedcodes'], true)) { $mine = $x; break; } }
                if ($mine === null) { g_security_log('relay_fed_not_participant', 'a=' . (int) $ID['acct']['id']); $deny($k, $id, 'votre fédération n\'est pas partie prenante de cet élément'); continue; }
                $ownF = $ID['federation'];
                $other = $ka === $mine ? $kb : $ka;
            } else {                                               // super : propriétaire seulement si l'église est désignée sans ambiguïté
                $ownC = rl_unique_church($pdo, $ka) ?? ($kb !== '' ? null : null);
                $other = $kb;
            }
            if ($other !== '') {
                if (str_starts_with($other, 'fed:') && preg_match('/^fed:[a-z0-9_\-]{1,20}$/', $other)) { $recF = strtoupper(substr($other, 4)); }
                else { $recC = rl_unique_church($pdo, $other); }
            }

            // ── élément existant : seul son propriétaire peut le remplacer ou le supprimer ──
            $cur = g_query($pdo, 'SELECT owner_church_id, owner_federation_id, u, a, b, del, body, recipient_church_id, recipient_fed_code FROM relay_items WHERE k = ? AND id = ?', [$k, $id])->fetch();
            if ($cur) {
                $curC = $cur['owner_church_id'] !== null ? (int) $cur['owner_church_id'] : null;
                $curF = $cur['owner_federation_id'] !== null ? (int) $cur['owner_federation_id'] : null;
                $mineRow = ($ID['type'] === 'church' && in_array($curC, $ID['keys'], true)) || ($ID['type'] === 'fed' && $curF !== null && $curF === $ID['federation']) || ($ID['type'] === 'super');
                if (!$mineRow && rl_participant($ID, $cur)) {
                    /* Elément d'une autre église qui m'est destiné : jamais compté comme abus. Seuls les accusés (reçu / lu / traité) sont repris. */
                    if ((int) $cur['del'] === $del && ($del === 1 || $cur['body'] === $body)) { $done++; $accepted[] = [$k, $id, $u]; continue; }
                    $m = $del ? null : rl_receipts($k, (string) $cur['body'], (string) $body);
                    if ($m === null) { $deny($k, $id, 'seul l\'expéditeur peut modifier cet élément'); continue; }
                    if ($m !== (string) $cur['body']) { g_query($pdo, 'UPDATE relay_items SET body = ?, u = ?, srv = ? WHERE k = ? AND id = ?', [$m, max($u, (int) $cur['u']), $nowMs + $done, $k, $id]); }
                    $done++; $accepted[] = [$k, $id, $u]; continue;
                }
                if (!$mineRow) {
                    g_security_log('relay_owner_conflict', ($ID['type'] === 'church' ? 'u=' . $ID['user']['id'] : 'fed') . ' ' . $k . '/' . $id);
                    $deny($k, $id, 'identifiant indisponible');   // réponse unique : n'indique ni l'existence ni le propriétaire (pas d'oracle)
                    $conflicts++;
                    continue;
                }
                if ($curC === null && $curF === null) { $deny($k, $id, 'élément en attente : rattachement requis'); continue; }   // même pour le Super Administrateur : on rattache d'abord (journalisé), on ne réécrit pas
                if ($ID['type'] === 'super') { $ownC = $curC; $ownF = $curF; }
            }
            $srv = $nowMs + $done;
            if ($cur) {
                $up = g_query($pdo, 'UPDATE relay_items SET u = ?, srv = ?, a = ?, b = ?, del = ?, body = ?, recipient_church_id = ?, recipient_fed_code = ? WHERE k = ? AND id = ? AND u <= ?',
                    [$u, $srv, $a, $b, $del, $body, $recC, $recF, $k, $id, $u]);
            } else {
                // insertion atomique : si un autre porteur a pris l'identifiant entre-temps, aucune erreur 500 et aucune écrasure
                $ins = g_query($pdo, 'INSERT INTO relay_items (k, id, u, srv, a, b, del, body, owner_church_id, owner_federation_id, recipient_church_id, recipient_fed_code) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)' . (g_is_pg($pdo) ? ' ON CONFLICT (k, id) DO NOTHING' : ' ON DUPLICATE KEY UPDATE k = k'),   // MySQL : jamais INSERT IGNORE (il masquerait aussi les erreurs de clé étrangère et de troncature)
                    [$k, $id, $u, $srv, $a, $b, $del, $body, $ownC, $ownF, $recC, $recF]);
                if ($ins->rowCount() === 0) { $deny($k, $id, 'identifiant indisponible'); $conflicts++; continue; }
            }
            $done++; $accepted[] = [$k, $id, $u];
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) { $pdo->rollBack(); }
        throw $e;
    }
    if (random_int(1, 100) === 1) {                         // ménage : suppressions vieilles de 90 jours, SEULEMENT celles qui ont un propriétaire établi
        g_query($pdo, 'DELETE FROM relay_items WHERE del = 1 AND srv < ? AND (owner_church_id IS NOT NULL OR owner_federation_id IS NOT NULL)', [$nowMs - 90 * 86400 * 1000]);
    }
    if ($conflicts > 0) {                                      // tentatives répétées de prise d'identifiant : signal d'abus journalisé
        $who = $ID['type'] === 'church' ? 'u=' . $ID['user']['id'] : ($ID['type'] === 'fed' ? 'fed=' . (int) $ID['acct']['id'] : 'super');
        g_security_log('relay_id_conflict', $who . ' n=' . $conflicts);
        if (g_rate_count('relayconf', 3600, true) > 200) { g_security_log('relay_id_conflict_abuse', $who); }   // journalisé ; les éléments refusés le restent, les autres envois ne sont plus bloqués
    }
    g_json(200, ['ok' => true, 'n' => $done, 'rejected' => $rejected, 'errors' => $errors, 'accepted' => $accepted]);
}

if ($action === 'pull') {
    $since = $p['since'] ?? 0;
    $since = is_int($since) || is_float($since) ? max(0, (int) $since) : 0;
    $kinds = [];
    if (isset($p['kinds']) && is_array($p['kinds'])) {
        foreach (array_slice($p['kinds'], 0, 40) as $kk) {
            $c = $clean($kk, 48, '/^[A-Za-z0-9_:.\-]+$/');
            if ($c !== null && $c !== 'bk') { $kinds[] = $c; }
        }
    }
    // La liste d'églises envoyée par l'application (« egls ») est IGNORÉE : le périmètre vient du compte.
    $sql = 'SELECT k, id, u, srv, a, b, del, body FROM relay_items WHERE srv > ? AND k <> \'bk\'';
    $args = [$since];
    if ($ID['type'] === 'church') {
        $bk = implode(',', array_fill(0, count(RL_BROADCAST_KINDS), '?'));
    $bin = g_is_pg($pdo) ? '' : ' COLLATE utf8mb4_bin';   // MySQL : comparaison exacte des clés de fédération (la collation par défaut ignore casse et accents)
        $fedKeys = array_values(array_filter(['fed:' . ($ID['fed'] ?? ''), 'fed:uco'], fn ($x) => $x !== 'fed:'));
        $cids = array_values($ID['keys']); $cin = implode(',', array_fill(0, count($cids), '?'));
        $sql .= ' AND (owner_church_id IN (' . $cin . ') OR recipient_church_id IN (' . $cin . ')'
              . ($fedKeys ? ' OR (owner_federation_id IS NOT NULL AND k IN (' . $bk . ') AND (a' . $bin . ' IN (' . implode(',', array_fill(0, count($fedKeys), '?')) . ') OR b' . $bin . ' IN (' . implode(',', array_fill(0, count($fedKeys), '?')) . ')))' : '') . ')';
        $args = array_merge($args, $cids, $cids, $fedKeys ? array_merge(RL_BROADCAST_KINDS, $fedKeys, $fedKeys) : []);
    } elseif ($ID['type'] === 'fed') {
        $codesUp = array_map('strtoupper', $ID['fedcodes']);
        $inC = $codesUp ? implode(',', array_fill(0, count($codesUp), '?')) : null;
        $fid = $ID['federation'];
        $sql .= ' AND (' . ($fid ? 'owner_federation_id = ?' : '1 = 0') . ($inC ? ' OR recipient_fed_code IN (' . $inC . ')' : '') . ')';
        if ($fid) { $args[] = $fid; }
        $args = array_merge($args, $codesUp);
    } else {                                                  // super : tout, SAUF les éléments en attente (consultables et rattachables uniquement par l'écran dédié : sinon la synchronisation du Super Administrateur les réécrirait)
        $sql .= ' AND (owner_church_id IS NOT NULL OR owner_federation_id IS NOT NULL)';
    }
    if ($kinds) { $sql .= ' AND k IN (' . implode(',', array_fill(0, count($kinds), '?')) . ')'; $args = array_merge($args, $kinds); }
    $sql .= ' ORDER BY srv ASC LIMIT ' . (RELAY_PULL_LIMIT + 1);

    $rows = g_query($pdo, $sql, $args)->fetchAll();
    $more = count($rows) > RELAY_PULL_LIMIT;
    $cursor = null;
    if ($more) {
        $firstOut = (int) $rows[RELAY_PULL_LIMIT]['srv'];
        $kept = array_values(array_filter($rows, static fn(array $r): bool => (int) $r['srv'] < $firstOut));
        if ($kept === []) { $kept = array_slice($rows, 0, RELAY_PULL_LIMIT); $cursor = (int) end($kept)['srv']; }
        else { $cursor = $firstOut - 1; }
        $rows = $kept;
    }
    $out = [];
    foreach ($rows as $r) {
        if ($ID['type'] === 'church' && (int) $r['del'] !== 1 && in_array($r['k'], RL_PRIVATE_KINDS, true) && !rl_private_visible($pdo, $ID, (string) $r['k'], $r)) { continue; }
        $o = ['k' => $r['k'], 'id' => $r['id'], 'u' => (int) $r['u'], 'a' => $r['a'], 'b' => $r['b']];
        if ((int) $r['del'] === 1) { $o['del'] = 1; } else { $o['body'] = $r['body']; }
        $out[] = $o;
    }
    $srv = $more ? ($cursor + 3000) : (int) floor(microtime(true) * 1000);
    g_json(200, ['ok' => true, 'items' => $out, 'srv' => $srv, 'more' => $more]);
}

relay_fail(400, 'Action inconnue.');
