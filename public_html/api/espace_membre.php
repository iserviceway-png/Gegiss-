<?php
declare(strict_types=1);

/**
 * GEGISS — Espace membre autonome (étape 1, V1.66).
 * Côté MEMBRE (en-tête X-Member-Token, jamais la session du personnel) :
 *   POST a=login {church_id, tel, code}   → {token, exp, membre}
 *   GET  a=me                              → {membre, qr, demandes}
 *   POST a=change_code {old_code,new_code} → change le code (invalide les jetons existants)
 *   POST a=request {kind, subject, message}→ demande adressée au secrétariat de SON église
 * Côté PERSONNEL (en-tête X-User-Token, droits relus en base, église imposée) :
 *   GET  a=status                          → état des accès (jamais d'empreinte)
 *   POST a=set_code {member}               → génère un nouveau code (affiché UNE fois)
 *   POST a=bulk_codes {}                   → codes pour tous les membres sans code
 *   POST a=qr {member, op:regen|on|off}    → régénère/active/désactive la carte QR
 *   POST a=scan {code}                     → vérifie une carte (réponse minimale)
 *   GET  a=requests / POST a=request_update {id,status,response}
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/memberauth.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$act = (string) ($_GET['a'] ?? ($method === 'GET' ? 'me' : ''));
const EM_KINDS = ['attestation', 'certificat', 'visite', 'priere', 'transfert', 'autre', 'pastoral'];

function em_now(): string { return gmdate('Y-m-d H:i:s'); }

/* ───────────── MAJ 07/12-N : alertes pastorales (table créée au besoin, sans toucher aux autres tables) ───────────── */
const EM_ALERT_MOTIFS = ['Hospitalisé', 'Agression', 'Deuil'];
function em_alert_schema(PDO $pdo): void
{
    static $done = false;
    if ($done) { return; }
    $done = true;
    $pg = g_is_pg($pdo); $id = $pg ? 'BIGSERIAL PRIMARY KEY' : 'BIGINT AUTO_INCREMENT PRIMARY KEY'; $ts = $pg ? 'TIMESTAMPTZ' : 'TIMESTAMP';
    try {
        $pdo->exec("CREATE TABLE IF NOT EXISTS pastoral_alerts (id $id, church_id BIGINT NOT NULL, member_id BIGINT NOT NULL, member_name VARCHAR(150) NOT NULL, target VARCHAR(10) NOT NULL, reason VARCHAR(30) NOT NULL, message TEXT, place VARCHAR(160), phone VARCHAR(40), created_at $ts NOT NULL DEFAULT CURRENT_TIMESTAMP, closed_at $ts NULL)");
        $pdo->exec("CREATE TABLE IF NOT EXISTS pastoral_alert_views (alert_id BIGINT NOT NULL, viewer_kind VARCHAR(1) NOT NULL, viewer_id BIGINT NOT NULL, viewer_name VARCHAR(150) NOT NULL, seen_at $ts NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (alert_id, viewer_kind, viewer_id))");
    } catch (Throwable $e) { error_log('[GEGISS] em_alert_schema: ' . $e->getMessage()); }
}
/** @param array<int,array<string,mixed>> $rows */
function em_alert_fmt(PDO $pdo, array $rows, string $kind, int $me, bool $withViews): array
{
    $ids = array_map(static fn ($r) => (int) $r['id'], $rows); $vus = []; $mine = [];
    if ($ids) {
        foreach (g_query($pdo, 'SELECT alert_id, viewer_kind, viewer_id, viewer_name, seen_at FROM pastoral_alert_views WHERE alert_id IN (' . implode(',', $ids) . ') ORDER BY seen_at', [])->fetchAll() as $v) {
            if ($v['viewer_kind'] === $kind && (int) $v['viewer_id'] === $me) { $mine[(int) $v['alert_id']] = true; }
            $vus[(int) $v['alert_id']][] = ['type' => $v['viewer_kind'] === 'u' ? 'personnel' : 'membre', 'nom' => $v['viewer_name'], 'date' => $v['seen_at']];
        }
    }
    $out = [];
    foreach ($rows as $r) {
        $i = (int) $r['id'];
        $o = ['id' => $i, 'cible' => $r['target'], 'motif' => $r['reason'], 'message' => (string) $r['message'], 'lieu' => (string) $r['place'], 'tel' => (string) $r['phone'], 'nom' => $r['member_name'], 'membre_id' => (int) $r['member_id'], 'date' => $r['created_at'], 'ferme' => !empty($r['closed_at']), 'vu' => !empty($mine[$i])];
        if ($withViews) { $o['vus'] = $vus[$i] ?? []; }
        $out[] = $o;
    }
    return $out;
}

function em_profile(PDO $pdo, array $m): array
{
    $ch = g_query($pdo, 'SELECT nom FROM churches WHERE id = ?', [(int) $m['church_id']])->fetch();
    return ['id' => (int) $m['id'], 'nom' => $m['full_name'], 'numero' => $m['member_no'], 'statut' => $m['status'], 'eglise' => $ch['nom'] ?? null, 'eglise_id' => (int) $m['church_id']];
}

/** MAJ 18/12 : champs de la carte membre (date d'entrée, baptême, sexe, naissance, catégorie). Lecture seule, SES données uniquement. */
/** MAJ 19/12 : photo, fonction, code QR imprimé et date d'émission de la carte (fiche du membre, SES données uniquement). */
function em_card_extra($x): array
{
    $e = $x['extra'] ?? null;
    if (is_string($e)) { $e = json_decode($e, true); }
    if (!is_array($e)) { return []; }
    $ph = (string) ($e['photo'] ?? '');
    if ($ph !== '' && (strlen($ph) > 600000 || !preg_match('#^(data:image/(png|jpe?g|webp|gif);base64,|https?://)#i', $ph))) { $ph = ''; }
    $qrk = (string) ($e['qrk'] ?? ''); if (!preg_match('/^[A-Z0-9-]{6,24}$/', $qrk)) { $qrk = ''; }
    $ci = substr((string) ($e['cardIssued'] ?? ''), 0, 10); if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $ci)) { $ci = ''; }
    return ['photo' => $ph, 'fonction' => mb_substr(trim((string) ($e['fonction'] ?? '')), 0, 60), 'qrk' => $qrk, 'cardIssued' => $ci];
}

function em_extra(PDO $pdo, array $M): array
{
    try { $x = g_query($pdo, 'SELECT gender, category, birth_date, baptised_at, joined_at, extra FROM members WHERE id = ?', [(int) $M['id']])->fetch(); } catch (Throwable $e) { $x = false; }
    if (!$x) { return []; }
    $d = static function ($v) { $s = $v ? substr((string) $v, 0, 10) : ''; return preg_match('/^\d{4}-\d{2}-\d{2}$/', $s) === 1 ? $s : null; };
    return ['sexe' => (string) ($x['gender'] ?? ''), 'categorie' => (string) ($x['category'] ?? ''), 'depuis' => $d($x['joined_at'] ?? null), 'bapteme' => $d($x['baptised_at'] ?? null), 'naissance' => $d($x['birth_date'] ?? null), 'tel' => (string) ($M['phone'] ?? '')] + em_card_extra($x) + em_dept($pdo, $M);
}

/** Clé de comparaison tolérante d'un nom : sans titre (Fr, Sr, Pasteur…), sans accents ni ponctuation, mots triés ("Fr Issa Kabuya" = "Kabuya Issa"). */
function em_nk($v): string
{
    $s = mb_strtolower(trim((string) $v));
    if (function_exists('transliterator_transliterate')) { $s = (string) transliterator_transliterate('NFD; [:Nonspacing Mark:] Remove; NFC', $s); }
    else { $s = strtr($s, ['é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e', 'à' => 'a', 'â' => 'a', 'ä' => 'a', 'î' => 'i', 'ï' => 'i', 'ô' => 'o', 'ö' => 'o', 'ù' => 'u', 'û' => 'u', 'ü' => 'u', 'ç' => 'c', 'œ' => 'oe']); }
    $s = (string) preg_replace('/[^a-z0-9]+/u', ' ', $s);
    $w = array_values(array_filter(explode(' ', $s), static fn ($x) => $x !== '' && !in_array($x, ['fr', 'sr', 'frere', 'soeur', 'pasteur', 'past', 'pst', 'ancien', 'diacre', 'diaconesse', 'mr', 'mme', 'mlle', 'dr', 'm', 'mrs'], true)));
    sort($w);
    return implode(' ', $w);
}

/** Départements du membre (responsable ou membre) et activités de ces départements ou dont il est responsable. Lecture seule, données de SON église. */
function em_dept(PDO $pdo, array $M): array
{
    $cid = (int) $M['church_id']; $today = gmdate('Y-m-d'); $deps = []; $acts = [];
    $norm = static fn ($v): string => em_nk($v);
    $me = $norm($M['full_name'] ?? ''); $lid = $norm($M['legacy_id'] ?? '');
    if ($me === '') { return ['departements' => [], 'activites' => []]; }
    try {
        $rows = g_query($pdo, "SELECT coll, data FROM app_records WHERE church_id = ? AND coll IN ('depts','acts','ev50')", [$cid])->fetchAll();
        foreach ($rows as $r) {
            if ($r['coll'] !== 'depts') { continue; }
            $d = is_string($r['data']) ? json_decode($r['data'], true) : $r['data'];
            if (!is_array($d)) { continue; }
            $nom = mb_substr((string) ($d['nom'] ?? ''), 0, 120); if ($nom === '') { continue; }
            $resp = $norm($d['resp'] ?? '') === $me; $mem = false;
            foreach (['membres', 'members', 'memberIds', 'ids'] as $k) {
                if (empty($d[$k]) || !is_array($d[$k])) { continue; }
                foreach ($d[$k] as $x) { $v = $norm(is_array($x) ? ($x['nom'] ?? $x['id'] ?? '') : $x); if ($v !== '' && ($v === $me || ($lid !== '' && $v === $lid))) { $mem = true; break 2; } }
            }
            if ($resp || $mem) { $deps[$norm($nom)] = ['nom' => $nom, 'role' => $resp ? 'Responsable' : 'Membre']; }
        }
        foreach ($rows as $r) {
            if ($r['coll'] === 'depts') { continue; }
            $d = is_string($r['data']) ? json_decode($r['data'], true) : $r['data'];
            if (!is_array($d) || (($d['st'] ?? '') === 'Annulé')) { continue; }
            $a = substr((string) ($d['date'] ?? ''), 0, 10); if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $a) !== 1) { continue; }
            $b = substr((string) ($d['fin'] ?? $d['date_fin'] ?? $d['dateFin'] ?? $a), 0, 10); if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $b) !== 1 || $b < $a) { $b = $a; }
            $resp = $norm($d['resp'] ?? $d['responsable'] ?? '') === $me; $dn = $norm($d['dept'] ?? '');
            if (!$resp && !($dn !== '' && isset($deps[$dn]))) { continue; }
            if ($b < gmdate('Y-m-d', time() - 90 * 86400)) { continue; }
            $acts[] = ['titre' => mb_substr((string) ($d['titre'] ?? $d['nom'] ?? $d['objet'] ?? 'Activité'), 0, 140), 'date' => $a, 'fin' => $b, 'lieu' => mb_substr((string) ($d['lieu'] ?? ''), 0, 100), 'dept' => mb_substr((string) ($d['dept'] ?? ''), 0, 120), 'role' => $resp ? 'Responsable' : 'Membre du département'];
        }
    } catch (Throwable $e) { error_log('[GEGISS] em_dept: ' . $e->getMessage()); }
    usort($acts, static fn ($x, $y) => strcmp($x['date'], $y['date']));
    return ['departements' => array_values($deps), 'activites' => array_slice($acts, 0, 80)];
}

/** Titre fraternel : Fr (frère) / Sr (sœur) selon le sexe enregistré. */
function em_titre($g): string
{
    $g = mb_strtolower(trim((string) $g));
    if ($g === '') { return ''; }
    $c = mb_substr($g, 0, 1);
    return ($c === 'm' || $c === 'h') ? 'Fr' : ($c === 'f' ? 'Sr' : '');
}

/** Anniversaires de baptême du jour dans l'église du membre : le sien + ceux des autres membres (Fr/Sr + nom). Calculé à la lecture : aucun envoi planifié nécessaire. */
function em_anniv(PDO $pdo, array $M): array
{
    $now = new DateTime('now', new DateTimeZone('Africa/Kinshasa'));
    $md = $now->format('m-d'); $y = (int) $now->format('Y'); $leap = checkdate(2, 29, $y);
    $rows = g_query($pdo, 'SELECT id, full_name, gender, status, baptised_at FROM members WHERE church_id = ? AND baptised_at IS NOT NULL', [(int) $M['church_id']])->fetchAll();
    $moi = null; $autres = [];
    foreach ($rows as $r) {
        if (preg_match('/d[ée]c[ée]d|transf[ée]r/iu', (string) ($r['status'] ?? '')) === 1) { continue; }
        if (preg_match('/^(\d{4})-(\d{2})-(\d{2})/', (string) $r['baptised_at'], $m) !== 1) { continue; }
        $b = $m[2] . '-' . $m[3]; if ($b === '02-29' && !$leap) { $b = '02-28'; }
        if ($b !== $md) { continue; }
        $ans = $y - (int) $m[1]; if ($ans < 1) { continue; }
        $nom = trim(em_titre($r['gender']) . ' ' . (string) $r['full_name']);
        if ((int) $r['id'] === (int) $M['id']) { $moi = ['id' => (int) $r['id'], 'nom' => $nom, 'ans' => $ans]; } else { $autres[] = ['id' => (int) $r['id'], 'nom' => $nom, 'ans' => $ans]; }
    }
    $dt = $now->format('Y-m-d');
    $lst = $moi ? array_merge([$moi], $autres) : $autres;
    foreach ($lst as $x) {   // une notification par anniversaire et par jour (journal member_reminder_log) : visible dans « Mes notifications »
        $ref = 'ANNIV|' . $dt . '|' . $x['id'];
        try {
            if (g_query($pdo, 'SELECT 1 FROM member_reminder_log WHERE member_id = ? AND ref = ?', [(int) $M['id'], $ref])->fetchColumn()) { continue; }
            $own = (int) $x['id'] === (int) $M['id'];
            $tit = $own ? '🎂 Joyeux anniversaire de baptême !' : '🎉 Anniversaire de baptême';
            $msg = $own ? $x['nom'] . ', aujourd\'hui vous célébrez ' . $x['ans'] . ' an' . ($x['ans'] > 1 ? 's' : '') . ' de baptême. Bonheurs ! Que Dieu vous garde et fortifie votre marche avec Lui. 🙏'
                        : 'Aujourd\'hui, ' . $x['nom'] . ' célèbre ' . $x['ans'] . ' an' . ($x['ans'] > 1 ? 's' : '') . ' de baptême. Souhaitez-lui « Bonheurs » !';
            g_query($pdo, 'INSERT INTO member_notifications (member_id, church_id, source, type, title, message, is_read) VALUES (?,?,?,?,?,?,?)', [(int) $M['id'], (int) $M['church_id'], 'eglise', 'anniversaire', $tit, $msg, false]);
            g_query($pdo, 'INSERT INTO member_reminder_log (member_id, ref) VALUES (?,?)', [(int) $M['id'], $ref]);
        } catch (Throwable $e) { error_log('[GEGISS] em_anniv notif: ' . $e->getMessage()); }
    }
    return ['date' => $now->format('Y-m-d'), 'moi' => $moi, 'autres' => array_slice($autres, 0, 50)];
}

function em_requests(PDO $pdo, int $memberId): array
{
    $out = [];
    foreach (g_query($pdo, 'SELECT id, kind, subject, message, status, response, created_at, handled_at FROM member_requests WHERE member_id = ? ORDER BY id DESC LIMIT 50', [$memberId])->fetchAll() as $r) {
        $out[] = ['id' => (int) $r['id'], 'type' => $r['kind'], 'objet' => $r['subject'], 'message' => $r['message'], 'statut' => $r['status'], 'reponse' => $r['response'], 'date' => $r['created_at'], 'traite' => $r['handled_at']];
    }
    return $out;
}

/** Membre ciblé par le personnel : par identifiant client (legacy_id) ou id numérique, dans l'église imposée. */
function em_staff_member(PDO $pdo, array $U, array $in): array
{
    $cid = ua_church_scope($U, $in['church_id'] ?? null);
    if ($cid === null) { g_fail(422, 'church_id requis.'); }
    $key = trim((string) ($in['member'] ?? ''));
    if ($key === '' || strlen($key) > 64) { g_fail(422, 'Membre requis.'); }
    $sel = 'SELECT id, church_id, full_name, phone, member_no, legacy_id FROM members WHERE church_id = ? AND ';
    $m = g_query($pdo, $sel . 'legacy_id = ?', [$cid, $key])->fetch();
    /* V02/12-H : l'identifiant d'origine peut manquer ou différer (fiche reçue sans identifiant, importée ou renumérotée) : on retrouve la fiche par d'autres voies sûres, toujours dans la MÊME église. */
    if (!$m && preg_match('/^srv(\d{1,12})$/', $key, $x)) { $m = g_query($pdo, $sel . 'id = ?', [$cid, (int) $x[1]])->fetch(); }
    if (!$m && ctype_digit($key) && strlen($key) <= 12) { $m = g_query($pdo, $sel . 'id = ?', [$cid, (int) $key])->fetch(); }
    if (!$m) { $r = g_query($pdo, $sel . 'member_no = ? LIMIT 2', [$cid, $key])->fetchAll(); if (count($r) === 1) { $m = $r[0]; } }
    $nom = trim((string) ($in['nom'] ?? ''));
    if (!$m && $nom !== '' && strlen($nom) <= 150) { $r = g_query($pdo, $sel . 'lower(btrim(full_name)) = lower(btrim(?)) LIMIT 2', [$cid, $nom])->fetchAll(); if (count($r) === 1) { $m = $r[0]; } }
    /* Dernier recours : même personne malgré un titre (Fr/Sr), un ordre de noms ou un accent différents, ou même téléphone. */
    if (!$m && ($nom !== '' || trim((string) ($in['tel'] ?? '')) !== '')) {
        $key = em_nk($nom); $dg = preg_replace('/\D+/', '', (string) ($in['tel'] ?? '')); $dg = strlen($dg) >= 8 ? substr($dg, -9) : '';
        $hit = [];
        foreach (g_query($pdo, 'SELECT id, church_id, full_name, phone, member_no, legacy_id FROM members WHERE church_id = ? LIMIT 6000', [$cid])->fetchAll() as $r) {
            $okn = $key !== '' && em_nk($r['full_name']) === $key;
            $okt = $dg !== '' && substr((string) preg_replace('/\D+/', '', (string) $r['phone']), -9) === $dg;
            if ($okn || ($okt && $key === '')) { $hit[] = $r; }
        }
        if (count($hit) === 1) { $m = $hit[0]; }
    }
    if ($m && trim((string) $m['legacy_id']) === '') { g_query($pdo, 'UPDATE members SET legacy_id = ? WHERE id = ? AND (legacy_id IS NULL OR btrim(legacy_id) = \'\')', ['srv' . (int) $m['id'], (int) $m['id']]); $m['legacy_id'] = 'srv' . (int) $m['id']; }
    if (!$m) { g_fail(404, 'Membre introuvable dans cette église. Si la fiche vient d\'être créée, patientez quelques secondes que l\'enregistrement sur le serveur se termine puis réessayez.'); }
    return $m;
}

function em_set_pin(PDO $pdo, array $m): string
{
    $pin = ma_new_pin();
    $h = ua_hash($pin);
    if (g_query($pdo, 'SELECT 1 FROM member_access WHERE member_id = ?', [(int) $m['id']])->fetchColumn()) {
        g_query($pdo, 'UPDATE member_access SET pin_hash = ?, pin_set_at = ?, failed_attempts = 0, locked_until = NULL WHERE member_id = ?', [$h, em_now(), (int) $m['id']]);
    } else {
        g_query($pdo, 'INSERT INTO member_access (member_id, church_id, pin_hash, pin_set_at, qr_active) VALUES (?,?,?,?,?)', [(int) $m['id'], (int) $m['church_id'], $h, em_now(), false]);
    }
    return $pin;
}

/* Liste minimale des églises (id + nom) pour l'écran de connexion du membre ; protégée par le jeton d'application, limitée par IP. */
if ($act === 'churches' && $method === 'GET') {
    if (g_rate_count('memberchurches', 600, true) > 600) { g_fail(429, 'Trop de requêtes.'); }
    if (g_is_pg($pdo)) { g_query($pdo, "SELECT set_config('app.scope', 'all', false)"); }
    g_json(200, ['ok' => true, 'eglises' => array_map(fn ($r) => ['id' => (int) $r['id'], 'nom' => $r['nom']], g_query($pdo, 'SELECT id, nom FROM churches ORDER BY nom LIMIT 500')->fetchAll())]);
}

/* ───────────── Côté MEMBRE ───────────── */
if (empty($_SERVER['HTTP_X_USER_TOKEN']) && ua_blocked($pdo)) { g_fail(403, 'Application désactivée par le super administrateur.'); }
if (in_array($act, ['login'], true) && g_env('MEMBER_LOGIN_ENABLED', '0') !== '1') { g_fail(503, 'Ce service n\'est pas encore configuré, merci d\'entrer en contact avec l\'administrateur système.'); }   // connexion membre DÉSACTIVÉE (MEMBER_LOGIN_ENABLED=1 pour réactiver)
if ($act === 'login' && $method === 'POST') {
    $in = g_input();
    $church = g_int($in['church_id'] ?? null, 'church_id');
    $tel = ma_digits((string) ($in['tel'] ?? ''));
    $code = (string) ($in['code'] ?? '');
    if (strlen($tel) < 6 || strlen($tel) > 20 || !preg_match('/^\d{6}$/', $code)) { g_fail(422, 'Téléphone et code à 6 chiffres requis.'); }
    if (g_rate_count('memberlogin_ip', 900, false) >= 20) { header('Retry-After: 900'); g_security_log('memberlogin_ip_limited'); g_fail(429, 'Trop de tentatives. Réessayez plus tard.'); }
    ma_scope($pdo, $church);
    $generic = 'Téléphone ou code incorrect.';
    $cands = [];
    foreach (g_query($pdo, 'SELECT m.id, m.church_id, m.full_name, m.member_no, m.status, m.phone, a.pin_hash, a.failed_attempts, a.locked_until, a.qr_version, a.qr_active, a.member_id
        FROM members m JOIN member_access a ON a.member_id = m.id WHERE m.church_id = ? AND a.pin_hash IS NOT NULL', [$church])->fetchAll() as $r) {
        $p = ma_digits($r['phone']);
        if ($p !== '' && ($p === $tel || (strlen($p) >= 9 && strlen($tel) >= 9 && substr($p, -9) === substr($tel, -9)))) { $cands[] = $r; }
    }
    if (!$cands) { password_verify($code, '$2y$10$abcdefghijklmnopqrstuuMfCbS4cQ0rFzKJm3mYk1b1jH1u1m7e2'); g_rate_count('memberlogin_ip', 900, true); g_security_log('memberlogin_fail'); g_fail(401, $generic); }
    $locked = false; $hit = null;
    foreach ($cands as $r) {
        if ($r['locked_until'] && ua_ts((string) $r['locked_until']) > time()) { $locked = true; continue; }
        if (password_verify($code, (string) $r['pin_hash'])) { $hit = $r; break; }
    }
    if (!$hit) {
        g_rate_count('memberlogin_ip', 900, true);
        foreach ($cands as $r) {
            $n = (int) $r['failed_attempts'] + 1;
            g_query($pdo, 'UPDATE member_access SET failed_attempts = ?, locked_until = ? WHERE member_id = ?', [$n >= MA_MAX_FAILS ? 0 : $n, $n >= MA_MAX_FAILS ? gmdate('Y-m-d H:i:s', time() + MA_LOCK_SECONDS) : null, (int) $r['member_id']]);
        }
        g_security_log($locked ? 'memberlogin_locked' : 'memberlogin_fail');
        if ($locked) { g_fail(423, 'Accès temporairement verrouillé après plusieurs erreurs. Réessayez dans 15 minutes.'); }
        g_fail(401, $generic);
    }
    require_once dirname(__DIR__, 2) . '/config/transferlock.php'; tl_guard($pdo, (int) $hit['member_id']);   // MAJ 06/12 : membre transféré
    if (!ma_active($pdo, (int) $hit['member_id'])) { g_security_log('memberlogin_inactive'); g_fail(403, 'Votre compte membre est désactivé par l\'administration.'); }
    g_query($pdo, 'UPDATE member_access SET failed_attempts = 0, locked_until = NULL, last_login_at = ? WHERE member_id = ?', [em_now(), (int) $hit['member_id']]);
    ua_audit($pdo, null, 'member_login', 'members', (string) $hit['id'], ['church_id' => $church]);
    g_json(200, ['ok' => true] + ma_issue($hit) + ['membre' => em_profile($pdo, $hit)]);
}

/** V02/12-G — reçus Dîmes et Offrandes envoyés au membre par le trésorier (lecture seule, ses propres reçus uniquement). */
function em_recus(PDO $pdo, array $M): array
{
    try {
        $o = [];
        foreach (g_query($pdo, 'SELECT * FROM donation_receipts WHERE church_id = ? AND member_id = ? AND sent_at IS NOT NULL ORDER BY receipt_no DESC LIMIT 100', [(int) $M['church_id'], (int) $M['id']])->fetchAll() as $r) {
            $by = json_decode((string) $r['amounts'], true) ?: []; $tot = [];
            foreach ($by as $d => $v) { $tot[$d] = round($v['dime'] + $v['off'] + $v['aut'], 2); }
            $o[] = ['no' => (int) $r['receipt_no'], 'church_id' => (int) $r['church_id'], 'nom' => $r['donor_name'], 'adr' => (string) ($r['address'] ?? ''), 'egl' => (string) ($r['church_label'] ?? ''),
                'from' => substr((string) $r['period_from'], 0, 10), 'to' => substr((string) $r['period_to'], 0, 10), 'natures' => $r['natures'], 'by' => $by, 'tot' => $tot, 'code' => $r['verify_code'], 'date' => substr((string) $r['created_at'], 0, 10)];
        }
        return $o;
    } catch (Throwable $e) {
        error_log('[GEGISS] em_recus: ' . $e->getMessage());
        return [];
    }
}

/** V02/12 — état financier du membre connecté : SES dîmes, offrandes, cotisations de l'École du Sabbat et autres contributions (lecture seule, aucune donnée d'autrui). */
function em_finances(PDO $pdo, array $M): ?array
{
    try {
        $mid = (int) $M['id']; $ch = (int) $M['church_id'];
        $nom = trim((string) g_query($pdo, 'SELECT full_name FROM members WHERE id = ?', [$mid])->fetchColumn());
        $L = [];
        {
            $key = em_nk($nom); $lid = trim((string) ($M['legacy_id'] ?? ''));
            foreach (g_query($pdo, "SELECT category, amount, currency, entry_date, donor_id, label, extra FROM finance_entries WHERE church_id = ? AND entry_type = 'ENTREE' AND entry_date >= (CURRENT_DATE - INTERVAL '26 months') ORDER BY entry_date DESC LIMIT 5000", [$ch])->fetchAll() as $r) {
                $mine = ((int) $r['donor_id'] === $mid && $mid > 0) || ($key !== '' && em_nk($r['label']) === $key);
                if (!$mine) {
                    $x = is_string($r['extra']) ? json_decode($r['extra'], true) : $r['extra'];
                    if (is_array($x)) { foreach (['mid', 'membreId', 'memberId', 'mbId', 'donor_id', 'did'] as $k) { if (isset($x[$k]) && $x[$k] !== '' && ((string) $x[$k] === (string) $mid || ($lid !== '' && (string) $x[$k] === $lid))) { $mine = true; break; } } if (!$mine && $key !== '') { foreach (['pers', 'nom', 'membre', 'donateur'] as $k) { if (isset($x[$k]) && is_string($x[$k]) && em_nk($x[$k]) === $key) { $mine = true; break; } } } }
                }
                if (!$mine || (float) $r['amount'] <= 0) { continue; }
                $c = mb_strtolower((string) $r['category']);
                $n = (str_contains($c, 'dîme') || str_contains($c, 'dime')) ? 'Dîme' : (str_contains($c, 'offrande') ? 'Offrande' : (trim((string) $r['category']) !== '' ? mb_substr(trim((string) $r['category']), 0, 40) : 'Autre'));
                $L[] = ['n' => $n, 'dev' => trim((string) $r['currency']), 'v' => (float) $r['amount'], 'd' => (string) $r['entry_date']];
            }
        }
        foreach (g_query($pdo, "SELECT amount, currency, contribution_date FROM sabbath_contributions WHERE church_id = ? AND member_id = ? AND contribution_date >= (CURRENT_DATE - INTERVAL '26 months') ORDER BY contribution_date DESC LIMIT 600", [$ch, $mid])->fetchAll() as $r) {
            if ((float) $r['amount'] > 0) { $L[] = ['n' => 'École du Sabbat', 'dev' => trim((string) ($r['currency'] ?: 'USD')), 'v' => (float) $r['amount'], 'd' => (string) $r['contribution_date']]; }
        }
        return ['lignes' => $L];
    } catch (Throwable $e) {
        error_log('[GEGISS] em_finances: ' . $e->getMessage());
        return null;
    }
}

/** Programme et rappels pour le membre connecté : programme de la semaine + activités / événements À VENIR de SON église (données déjà publiques sur la page de l'église). */
function em_programme(PDO $pdo, array $M): array
{
    $cid = (int) $M['church_id']; $today = gmdate('Y-m-d'); $ev = []; $contenu = ''; $maj = '';
    try {
        foreach (g_query($pdo, "SELECT coll, data FROM app_records WHERE church_id = ? AND coll IN ('acts','ev50','progSem')", [$cid])->fetchAll() as $r) {
            $d = is_string($r['data']) ? json_decode($r['data'], true) : $r['data'];
            if (!is_array($d)) { continue; }
            if ($r['coll'] === 'progSem') { if ($contenu === '' && !empty($d['contenu'])) { $contenu = mb_substr((string) $d['contenu'], 0, 3000); $maj = (string) ($d['maj'] ?? ''); } continue; }
            $date = substr((string) ($d['date'] ?? ''), 0, 10);
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || $date < $today || (($d['st'] ?? '') === 'Annulé')) { continue; }
            $ev[] = ['date' => $date, 'heure' => mb_substr((string) ($d['h'] ?? $d['heure'] ?? ''), 0, 10), 'titre' => mb_substr((string) ($d['titre'] ?? $d['nom'] ?? $d['objet'] ?? 'Activité'), 0, 120), 'lieu' => mb_substr((string) ($d['lieu'] ?? ''), 0, 100)];
        }
    } catch (Throwable $e) { error_log('[GEGISS] em_programme: ' . $e->getMessage()); }
    usort($ev, static fn ($a, $b) => strcmp($a['date'] . $a['heure'], $b['date'] . $b['heure']));
    return ['programme' => ['contenu' => $contenu, 'maj' => $maj], 'evenements' => array_slice($ev, 0, 30)];
}

/** MAJ 16/12 : tâches et attributions du membre, en LECTURE SEULE, lues dans les données de son église (départements dont il est responsable ou membre, activités dont il est responsable). Rien n'est modifiable côté membre. */
function em_taches(PDO $pdo, array $M): array
{
    $cid = (int) $M['church_id']; $today = gmdate('Y-m-d'); $out = [];
    $norm = static fn ($v): string => em_nk($v);
    $me = $norm($M['full_name'] ?? ''); $lid = $norm($M['legacy_id'] ?? '');
    if ($me === '') { return ['taches' => []]; }
    try {
        foreach (g_query($pdo, "SELECT coll, rid, data FROM app_records WHERE church_id = ? AND coll IN ('depts','acts','ev50')", [$cid])->fetchAll() as $r) {
            $d = is_string($r['data']) ? json_decode($r['data'], true) : $r['data'];
            if (!is_array($d)) { continue; }
            if ($r['coll'] === 'depts') {
                $nom = mb_substr((string) ($d['nom'] ?? ''), 0, 120); if ($nom === '') { continue; }
                $resp = $norm($d['resp'] ?? '') === $me;
                $mem = false;
                foreach (['membres', 'members', 'memberIds', 'ids'] as $k) {
                    if (empty($d[$k]) || !is_array($d[$k])) { continue; }
                    foreach ($d[$k] as $x) { $v = $norm(is_array($x) ? ($x['nom'] ?? $x['id'] ?? '') : $x); if ($v !== '' && ($v === $me || ($lid !== '' && $v === $lid))) { $mem = true; break 2; } }
                }
                if ($resp || $mem) { $out[] = ['id' => 'd' . $r['rid'], 'titre' => ($resp ? 'Responsable du département ' : 'Membre du département ') . $nom, 'nature' => $resp ? 'Attribution ministérielle' : 'Appartenance', 'dept' => $nom, 'priorite' => 'Normale', 'echeance' => '', 'fait' => false]; }
            } else {
                $resp = $norm($d['resp'] ?? $d['responsable'] ?? '');
                $date = substr((string) ($d['date'] ?? ''), 0, 10);
                if ($resp === '' || $resp !== $me || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || (($d['st'] ?? '') === 'Annulé')) { continue; }
                $diff = (int) floor((strtotime($date) - strtotime($today)) / 86400);
                $out[] = ['id' => 'a' . $r['rid'], 'titre' => mb_substr((string) ($d['titre'] ?? $d['nom'] ?? $d['objet'] ?? 'Activité'), 0, 140), 'nature' => 'Activité à diriger', 'dept' => mb_substr((string) ($d['dept'] ?? ''), 0, 120), 'priorite' => $diff <= 3 ? 'Haute' : 'Normale', 'echeance' => $date, 'fait' => $date < $today];
            }
        }
    } catch (Throwable $e) { error_log('[GEGISS] em_taches: ' . $e->getMessage()); }
    usort($out, static fn ($a, $b) => strcmp($a['echeance'] ?: '9999', $b['echeance'] ?: '9999'));
    return ['taches' => array_slice($out, 0, 100)];
}

if (in_array($act, ['me', 'change_code', 'request', 'notifs', 'notif_read', 'programme', 'reminder_get', 'reminder_set', 'taches', 'anniv', 'alert_poll', 'alert_send', 'alert_seen', 'alert_msg', 'alert_close'], true)) {
    $M = ma_member($pdo);
    require_once dirname(__DIR__, 2) . '/config/transferlock.php'; tl_guard($pdo, (int) $M['id']);   // MAJ 06/12 : membre transféré = espace fermé
    if ($act === 'notifs' && $method === 'GET') {   // V1.102 — notifications du membre (lecture seule de SES messages)
        $rows = g_query($pdo, 'SELECT id, source, type, title, message, detail, is_read, created_at FROM member_notifications WHERE member_id = ? ORDER BY id DESC LIMIT 100', [(int) $M['id']])->fetchAll();
        $out = []; $nr = 0;
        foreach ($rows as $r) { $lu = filter_var($r['is_read'], FILTER_VALIDATE_BOOLEAN); if (!$lu) { $nr++; } $d = is_string($r['detail']) ? json_decode($r['detail'], true) : $r['detail'];
            $out[] = ['id' => (int) $r['id'], 'src' => $r['source'], 'type' => $r['type'], 'titre' => $r['title'], 'message' => $r['message'], 'detail' => is_array($d) ? $d : null, 'date' => is_array($d) && !empty($d['date']) ? (string) $d['date'] : substr((string) $r['created_at'], 0, 10), 'lu' => $lu]; }
        g_json(200, ['ok' => true, 'non_lues' => $nr, 'notifications' => $out]);
    }
    if ($act === 'notif_read' && $method === 'POST') {
        $in = g_input();
        if (!empty($in['all'])) { g_query($pdo, 'UPDATE member_notifications SET is_read = ? WHERE member_id = ? AND is_read = ?', [true, (int) $M['id'], false]); }
        else { $nid = g_int($in['id'] ?? null, 'id'); g_query($pdo, 'UPDATE member_notifications SET is_read = ? WHERE id = ? AND member_id = ?', [true, $nid, (int) $M['id']]); }
        g_json(200, ['ok' => true]);
    }
    if ($act === 'reminder_get' && $method === 'GET') {
        try { $x = g_query($pdo, 'SELECT email, active FROM member_reminders WHERE member_id = ?', [(int) $M['id']])->fetch(); } catch (Throwable $e) { $x = false; }
        g_json(200, ['ok' => true, 'actif' => $x ? filter_var($x['active'], FILTER_VALIDATE_BOOLEAN) : false, 'email' => $x ? $x['email'] : (string) ($M['email'] ?? '')]);
    }
    if ($act === 'programme' && $method === 'GET') { g_json(200, ['ok' => true] + em_programme($pdo, $M)); }
    if ($act === 'anniv' && $method === 'GET') { g_json(200, ['ok' => true] + em_anniv($pdo, $M)); }
    if ($act === 'taches' && $method === 'GET') { g_json(200, ['ok' => true] + em_taches($pdo, $M)); }
    if ($act === 'alert_poll' && $method === 'GET') {   // MAJ 07/12-N : alertes de l'église (membres en ligne) + mes alertes avec « vu par »
        em_alert_schema($pdo);
        $cid = (int) $M['church_id']; $mid = (int) $M['id']; $since = gmdate('Y-m-d H:i:s', time() - 72 * 3600);
        $o = g_query($pdo, 'SELECT * FROM pastoral_alerts WHERE church_id = ? AND target = ? AND member_id <> ? AND closed_at IS NULL AND created_at > ? ORDER BY id DESC LIMIT 20', [$cid, 'tous', $mid, $since])->fetchAll();
        $m = g_query($pdo, 'SELECT * FROM pastoral_alerts WHERE member_id = ? AND created_at > ? ORDER BY id DESC LIMIT 10', [$mid, $since])->fetchAll();
        $tot = (int) g_query($pdo, 'SELECT COUNT(*) FROM members WHERE church_id = ?', [$cid])->fetchColumn();
        g_json(200, ['ok' => true, 'alertes' => em_alert_fmt($pdo, $o, 'm', $mid, false), 'mes' => em_alert_fmt($pdo, $m, 'm', $mid, true), 'membres' => $tot]);
    }
    if ($act === 'me' && $method === 'GET') {
        g_json(200, ['ok' => true, 'membre' => em_profile($pdo, $M) + em_extra($pdo, $M),
            'qr' => ['actif' => filter_var($M['qr_active'], FILTER_VALIDATE_BOOLEAN), 'code' => filter_var($M['qr_active'], FILTER_VALIDATE_BOOLEAN) ? ma_qr_code((int) $M['church_id'], (int) $M['id'], (int) $M['qr_version']) : null],
            'demandes' => em_requests($pdo, (int) $M['id']),
            'finances' => em_finances($pdo, $M), 'recus' => em_recus($pdo, $M)]);
    }
    if ($method !== 'POST') { g_fail(405, 'Méthode non autorisée.'); }
    $in = g_input();
    if (in_array($act, ['alert_send', 'alert_seen', 'alert_msg', 'alert_close'], true)) {   // MAJ 07/12-N
        em_alert_schema($pdo);
        $cid = (int) $M['church_id']; $mid = (int) $M['id'];
        if ($act === 'alert_send') {
            if (g_rate_count('pastalert', 86400, false) >= 10) { g_fail(429, 'Trop d\'alertes envoyées aujourd\'hui : appelez directement le pasteur.'); }
            $cible = (string) ($in['cible'] ?? '');
            if (!in_array($cible, ['pasteur', 'tous'], true)) { g_fail(422, 'Choisissez « Pasteur seul » ou « Toute l\'église ».'); }
            $motif = (string) ($in['motif'] ?? '');
            if (!in_array($motif, EM_ALERT_MOTIFS, true)) { g_fail(422, 'Choisissez le motif : Hospitalisé, Agression ou Deuil.'); }
            $msg = mb_substr(trim((string) ($in['message'] ?? '')), 0, 1500); $lieu = mb_substr(trim((string) ($in['lieu'] ?? '')), 0, 160); $tel = mb_substr(trim((string) ($in['tel'] ?? '')), 0, 40);
            if ($tel !== '' && !preg_match('/^[+\d][\d\s().-]{5,}$/', $tel)) { g_fail(422, 'Numéro de téléphone invalide.'); }
            g_rate_count('pastalert', 86400, true);
            $sql = 'INSERT INTO pastoral_alerts (church_id, member_id, member_name, target, reason, message, place, phone, created_at) VALUES (?,?,?,?,?,?,?,?,?)';
            $args = [$cid, $mid, (string) $M['full_name'], $cible, $motif, $msg, $lieu, $tel, em_now()];
            if (g_is_pg($pdo)) { $aid = (int) g_query($pdo, $sql . ' RETURNING id', $args)->fetchColumn(); } else { g_query($pdo, $sql, $args); $aid = (int) $pdo->lastInsertId(); }
            g_query($pdo, 'INSERT INTO member_requests (church_id, member_id, kind, subject, message) VALUES (?,?,?,?,?)', [$cid, $mid, 'pastoral', '🆘 Alerte pastorale — ' . $motif . ($cible === 'tous' ? ' (toute l\'église)' : ' (pasteur seul)'), ($tel !== '' ? "Téléphone : $tel\n" : '') . ($lieu !== '' ? "Lieu : $lieu\n" : '') . $msg]);
            ua_audit($pdo, null, 'pastoral_alert_sent', 'members', (string) $mid, ['cible' => $cible, 'motif' => $motif]);
            g_json(201, ['ok' => true, 'id' => $aid]);
        }
        $aid = g_int($in['id'] ?? null, 'id');
        $a = g_query($pdo, 'SELECT * FROM pastoral_alerts WHERE id = ? AND church_id = ?', [$aid, $cid])->fetch();
        if (!$a) { g_fail(404, 'Alerte introuvable.'); }
        if ($act === 'alert_seen') {
            if ($a['target'] !== 'tous' || (int) $a['member_id'] === $mid) { g_fail(403, 'Alerte non destinée à ce membre.'); }
            $ex = g_query($pdo, 'SELECT 1 FROM pastoral_alert_views WHERE alert_id = ? AND viewer_kind = ? AND viewer_id = ?', [$aid, 'm', $mid])->fetchColumn();
            if (!$ex) { g_query($pdo, 'INSERT INTO pastoral_alert_views (alert_id, viewer_kind, viewer_id, viewer_name, seen_at) VALUES (?,?,?,?,?)', [$aid, 'm', $mid, (string) $M['full_name'], em_now()]); }
            g_json(200, ['ok' => true]);
        }
        if ((int) $a['member_id'] !== $mid) { g_fail(403, 'Cette alerte n\'est pas la vôtre.'); }
        if ($act === 'alert_close') { g_query($pdo, 'UPDATE pastoral_alerts SET closed_at = ? WHERE id = ?', [em_now(), $aid]); g_json(200, ['ok' => true]); }
        $msg = mb_substr(trim((string) ($in['message'] ?? '')), 0, 1500);
        if ($msg === '') { g_fail(422, 'Écrivez votre message au pasteur.'); }
        if (g_rate_count('pastalertmsg', 86400, false) >= 30) { g_fail(429, 'Trop de messages aujourd\'hui.'); }
        g_rate_count('pastalertmsg', 86400, true);
        g_query($pdo, 'INSERT INTO member_requests (church_id, member_id, kind, subject, message) VALUES (?,?,?,?,?)', [$cid, $mid, 'pastoral', '💬 Message au pasteur — alerte n°' . $aid . ' (' . $a['reason'] . ')', $msg]);
        g_json(201, ['ok' => true]);
    }
    if ($act === 'reminder_set') {   // rappels par e-mail (meme telephone ferme) : choix du membre, modifiable a tout moment
        $on = !empty($in['active']); $em = mb_substr(trim((string) ($in['email'] ?? '')), 0, 150);
        if ($on && !filter_var($em, FILTER_VALIDATE_EMAIL)) { g_fail(422, 'Adresse e-mail invalide.'); }
        try {
            if ($em === '') { $em = (string) ($M['email'] ?? ''); }
            g_query($pdo, 'INSERT INTO member_reminders (member_id, church_id, email, active) VALUES (?,?,?,?) ON CONFLICT (member_id) DO UPDATE SET email = EXCLUDED.email, active = EXCLUDED.active, updated_at = CURRENT_TIMESTAMP', [(int) $M['id'], (int) $M['church_id'], $em !== '' ? $em : 'inconnu', $on]);
        } catch (Throwable $e) { g_fail(503, 'Les rappels par e-mail ne sont pas encore installes : demandez a votre administrateur de relancer la mise a jour GEGISS.'); }
        g_json(200, ['ok' => true, 'actif' => $on, 'email' => $em]);
    }
    if ($act === 'change_code') {
        $old = (string) ($in['old_code'] ?? ''); $new = (string) ($in['new_code'] ?? '');
        if (!password_verify($old, (string) $M['pin_hash'])) { g_security_log('memberpin_change_fail', 'm=' . (int) $M['id']); g_fail(403, 'Le code actuel est incorrect.'); }
        if (!ma_pin_ok($new)) { g_fail(422, 'Le nouveau code doit comporter 6 chiffres, sans suite évidente (000000, 123456…).'); }
        if ($new === $old) { g_fail(422, 'Le nouveau code doit être différent.'); }
        g_query($pdo, 'UPDATE member_access SET pin_hash = ?, pin_set_at = ?, failed_attempts = 0, locked_until = NULL WHERE member_id = ?', [ua_hash($new), em_now(), (int) $M['id']]);
        ua_audit($pdo, null, 'member_code_changed', 'members', (string) $M['id']);
        g_json(200, ['ok' => true, 'reconnexion' => true]);
    }
    // request
    if (g_rate_count('memberreq', 86400, false) >= 20) { g_fail(429, 'Trop de demandes aujourd\'hui.'); }
    $kind = (string) ($in['kind'] ?? 'autre');
    if (!in_array($kind, EM_KINDS, true)) { g_fail(422, 'Type de demande inconnu.'); }
    $subject = g_str($in['subject'] ?? null, 'subject', 3, 150);
    $msg = mb_substr(trim((string) ($in['message'] ?? '')), 0, 2000);
    g_rate_count('memberreq', 86400, true);
    g_query($pdo, 'INSERT INTO member_requests (church_id, member_id, kind, subject, message) VALUES (?,?,?,?,?)', [(int) $M['church_id'], (int) $M['id'], $kind, $subject, $msg]);
    ua_audit($pdo, null, 'member_request_created', 'members', (string) $M['id'], ['kind' => $kind]);
    g_json(201, ['ok' => true, 'demandes' => em_requests($pdo, (int) $M['id'])]);
}

/* ───────────── Côté PERSONNEL ───────────── */
$U = ua_user($pdo);
$canPin = fn () => ua_can($U, 'membres', 'edit') || ua_can($U, 'membres', 'add') || ua_can($U, 'secretariat', 'edit') || ua_can($U, 'qrCards', 'edit') || ua_can($U, 'qrActiv', 'edit');
$deny = static function (string $what) use ($U): never { g_security_log('right_denied', 'u=' . $U['id'] . ' ' . $what); g_fail(403, 'Accès refusé : droit insuffisant.'); };

if ($method === 'GET' && $act === 'status') {
    ua_require($U, 'membres', 'view');
    $cid = ua_church_scope($U, $_GET['church_id'] ?? null);
    if ($cid === null) { g_fail(422, 'church_id requis.'); }
    $rows = g_query($pdo, 'SELECT m.legacy_id, a.pin_set_at, a.qr_active, a.qr_version, a.locked_until, a.last_login_at, (a.pin_hash IS NOT NULL) AS has_code
        FROM members m LEFT JOIN member_access a ON a.member_id = m.id WHERE m.church_id = ? ORDER BY m.id LIMIT 20000', [$cid])->fetchAll();
    $out = [];
    foreach ($rows as $r) {
        $out[(string) $r['legacy_id']] = ['code' => filter_var($r['has_code'], FILTER_VALIDATE_BOOLEAN), 'qr_actif' => $r['qr_active'] === null ? false : filter_var($r['qr_active'], FILTER_VALIDATE_BOOLEAN),
            'qr_version' => (int) ($r['qr_version'] ?? 1), 'verrouille' => $r['locked_until'] && ua_ts((string) $r['locked_until']) > time(), 'derniere_connexion' => $r['last_login_at']];
    }
    g_json(200, ['ok' => true, 'acces' => $out]);
}
if ($method === 'GET' && $act === 'requests') {
    ua_require($U, 'membres', 'view');
    $cid = ua_church_scope($U, $_GET['church_id'] ?? null);
    if ($cid === null) { if (!$U['is_super']) { g_fail(422, 'church_id requis.'); } $cid = 0; }
    $out = [];
    foreach (g_query($pdo, 'SELECT r.id, r.church_id, r.kind, r.subject, r.message, r.status, r.response, r.created_at, m.full_name, m.legacy_id FROM member_requests r JOIN members m ON m.id = r.member_id WHERE (? = 0 OR r.church_id = ?) ORDER BY (CASE WHEN r.kind = \'pastoral\' AND r.status = \'nouvelle\' THEN 0 ELSE 1 END), r.id DESC LIMIT 200', [$cid, $cid])->fetchAll() as $r) {
        $out[] = ['church_id' => (int) $r['church_id'], 'id' => (int) $r['id'], 'type' => $r['kind'], 'objet' => $r['subject'], 'message' => $r['message'], 'statut' => $r['status'], 'reponse' => $r['response'], 'date' => $r['created_at'], 'membre' => $r['full_name'], 'membre_id' => $r['legacy_id']];
    }
    g_json(200, ['ok' => true, 'demandes' => $out]);
}
if ($method === 'GET' && $act === 'alert_list') {   // MAJ 07/12-N : alertes pastorales de l'église + qui les a vues
    ua_require($U, 'membres', 'view');
    $cid = ua_church_scope($U, $_GET['church_id'] ?? null);
    if ($cid === null) { g_fail(422, 'church_id requis.'); }
    em_alert_schema($pdo);
    $rows = g_query($pdo, 'SELECT * FROM pastoral_alerts WHERE church_id = ? AND created_at > ? ORDER BY id DESC LIMIT 40', [$cid, gmdate('Y-m-d H:i:s', time() - 7 * 86400)])->fetchAll();
    $pasteur = $U['is_super'] || ua_can($U, 'suivi', 'view') || ua_can($U, 'users', 'view');
    $rows = array_values(array_filter($rows, static fn ($r) => $r['target'] === 'tous' || $pasteur));
    g_json(200, ['ok' => true, 'alertes' => em_alert_fmt($pdo, $rows, 'u', (int) $U['id'], true)]);
}
if ($method !== 'POST') { g_fail(404, 'Action inconnue.'); }
$in = g_input();
switch ($act) {
    case 'set_code': {
        if (!$canPin()) { $deny('member.set_code'); }
        $m = em_staff_member($pdo, $U, $in);
        $pin = g_tx($pdo, function () use ($pdo, $U, $m) { $p = em_set_pin($pdo, $m); ua_audit($pdo, $U, 'member_code_generated', 'members', (string) $m['id']); return $p; });
        g_json(200, ['ok' => true, 'membre' => $m['full_name'], 'tel' => $m['phone'], 'church_id' => (int) $m['church_id'], 'code' => $pin]);
    }
    case 'bulk_codes': {
        if (!$canPin()) { $deny('member.bulk_codes'); }
        $cid = ua_church_scope($U, $in['church_id'] ?? null);
        if ($cid === null) { g_fail(422, 'church_id requis.'); }
        $rows = g_query($pdo, 'SELECT m.id, m.church_id, m.full_name, m.phone FROM members m LEFT JOIN member_access a ON a.member_id = m.id WHERE m.church_id = ? AND (a.member_id IS NULL OR a.pin_hash IS NULL) ORDER BY m.id LIMIT 2000', [$cid])->fetchAll();
        $out = [];
        g_tx($pdo, function () use ($pdo, $U, $rows, &$out, $cid) {
            foreach ($rows as $m) { $out[] = ['membre' => $m['full_name'], 'tel' => $m['phone'], 'code' => em_set_pin($pdo, $m)]; }
            ua_audit($pdo, $U, 'member_codes_bulk', 'churches', (string) $cid, ['n' => count($out)]);
        });
        g_json(200, ['ok' => true, 'church_id' => $cid, 'codes' => $out]);
    }
    case 'qr': {
        if (!$U['is_super']) { g_security_log('right_denied', 'u=' . $U['id'] . ' member.qr'); g_fail(403, 'Seul le super administrateur active ou désactive une carte de membre.'); }
        $m = em_staff_member($pdo, $U, $in);
        $op = (string) ($in['op'] ?? '');
        if (!in_array($op, ['regen', 'on', 'off'], true)) { g_fail(422, 'Opération invalide.'); }
        g_tx($pdo, function () use ($pdo, $U, $m, $op) {
            if (!g_query($pdo, 'SELECT 1 FROM member_access WHERE member_id = ?', [(int) $m['id']])->fetchColumn()) { g_query($pdo, 'INSERT INTO member_access (member_id, church_id, qr_active) VALUES (?,?,?)', [(int) $m['id'], (int) $m['church_id'], false]); }
            if ($op === 'regen') { g_query($pdo, 'UPDATE member_access SET qr_version = qr_version + 1, qr_active = ? WHERE member_id = ?', [false, (int) $m['id']]); }
            else { g_query($pdo, 'UPDATE member_access SET qr_active = ? WHERE member_id = ?', [$op === 'on', (int) $m['id']]); }
            ua_audit($pdo, $U, 'member_qr_' . $op, 'members', (string) $m['id']);
        });
        $a = g_query($pdo, 'SELECT qr_version, qr_active FROM member_access WHERE member_id = ?', [(int) $m['id']])->fetch();
        $act2 = filter_var($a['qr_active'], FILTER_VALIDATE_BOOLEAN);
        g_json(200, ['ok' => true, 'qr_actif' => $act2, 'qr_version' => (int) $a['qr_version'], 'code' => ma_qr_code((int) $m['church_id'], (int) $m['id'], (int) $a['qr_version'])]);
    }
    case 'card': {                                   // carte à imprimer (personnel) : le code QR signé par le serveur
        if (!$U['is_super']) { g_security_log('right_denied', 'u=' . $U['id'] . ' member.card'); g_fail(403, 'Seul le super administrateur imprime une carte de membre.'); }
        $m = em_staff_member($pdo, $U, $in);
        $a = g_query($pdo, 'SELECT qr_version, qr_active FROM member_access WHERE member_id = ?', [(int) $m['id']])->fetch() ?: ['qr_version' => 1, 'qr_active' => false];
        $on = filter_var($a['qr_active'], FILTER_VALIDATE_BOOLEAN);
        g_json(200, ['ok' => true, 'membre' => $m['full_name'], 'numero' => $m['member_no'], 'qr_actif' => $on, 'qr_version' => (int) $a['qr_version'], 'code' => ma_qr_code((int) $m['church_id'], (int) $m['id'], (int) $a['qr_version'])]);
    }
    case 'scan': {
        if (!(ua_can($U, 'qrScan', 'view') || ua_can($U, 'qrCards', 'view'))) { $deny('member.scan'); }
        $p = ma_qr_parse((string) ($in['code'] ?? ''));
        if (!$p) { g_security_log('qr_scan_invalid', 'u=' . $U['id']); g_json(200, ['ok' => true, 'resultat' => 'invalide']); }
        [$ch, $mid, $ver] = $p;
        if (!ua_in_scope($U, (int) $ch)) { g_security_log('qr_scan_other_church', 'u=' . $U['id']); g_json(200, ['ok' => true, 'resultat' => 'autre_eglise']); }
        $r = g_query($pdo, 'SELECT m.full_name, m.member_no, m.status, m.legacy_id, a.qr_version, a.qr_active FROM members m LEFT JOIN member_access a ON a.member_id = m.id WHERE m.id = ? AND m.church_id = ?', [$mid, $ch])->fetch();
        if (!$r) { g_json(200, ['ok' => true, 'resultat' => 'invalide']); }
        $curVer = (int) ($r['qr_version'] ?? 1); $on = $r['qr_active'] === null ? false : filter_var($r['qr_active'], FILTER_VALIDATE_BOOLEAN);
        $res = $ver !== $curVer ? 'remplace' : (!$on ? 'desactive' : (preg_match('/d[ée]c[ée]d|radi|exclu|suspend|inactif|transf[ée]r|disciplin|perdu de vue|bloqu/iu', (string) $r['status']) ? 'inactif_statut' : 'valide'));
        ua_audit($pdo, $U, 'member_qr_scan', 'members', (string) $mid, ['resultat' => $res]);
        g_json(200, ['ok' => true, 'resultat' => $res, 'membre' => $res === 'valide' ? ['id' => $r['legacy_id'], 'nom' => $r['full_name'], 'numero' => $r['member_no'], 'statut' => $r['status']] : null]);
    }
    case 'notif_push': {   // V1.102 — le secrétariat enregistre sur le serveur les messages destinés aux membres (idempotent : client_ref unique par église)
        ua_require($U, 'membres', 'edit');
        $cid = ua_church_scope($U, $in['church_id'] ?? null);
        if ($cid === null) { g_fail(422, 'church_id requis.'); }
        $items = array_slice((array) ($in['items'] ?? []), 0, 100);
        $res = [];
        foreach ($items as $i => $it) {
            $it = (array) $it;
            $ref = mb_substr(trim((string) ($it['ref'] ?? '')), 0, 80); $mid = mb_substr(trim((string) ($it['mid'] ?? '')), 0, 80); $msg = trim((string) ($it['message'] ?? ''));
            if ($ref === '' || $mid === '' || $msg === '') { $res[] = ['i' => $i, 'status' => 422]; continue; }
            $mem = g_query($pdo, 'SELECT id FROM members WHERE church_id = ? AND legacy_id = ?', [$cid, $mid])->fetch();
            if (!$mem) { $res[] = ['i' => $i, 'status' => 404]; continue; }
            if (g_query($pdo, 'SELECT 1 FROM member_notifications WHERE church_id = ? AND legacy_id = ?', [$cid, $ref])->fetchColumn()) { $res[] = ['i' => $i, 'status' => 200]; continue; }
            $dd = isset($it['detail']) && is_array($it['detail']) ? $it['detail'] : [];
            if (strlen((string) json_encode($dd)) > 4000) { $dd = []; }
            $dd['date'] = mb_substr((string) ($it['date'] ?? ''), 0, 20);
            g_query($pdo, 'INSERT INTO member_notifications (church_id, member_id, legacy_id, source, type, title, message, detail) VALUES (?,?,?,?,?,?,?,?)',
                [$cid, (int) $mem['id'], $ref, mb_substr((string) ($it['src'] ?? ''), 0, 40), mb_substr((string) ($it['type'] ?? ''), 0, 40), mb_substr((string) ($it['title'] ?? ''), 0, 200), mb_substr($msg, 0, 2000), json_encode($dd, JSON_UNESCAPED_UNICODE)]);
            $res[] = ['i' => $i, 'status' => 201];
        }
        g_json(200, ['ok' => true, 'resultats' => $res]);
    }
    case 'alert_staff_seen':
    case 'alert_staff_close': {   // MAJ 07/12-N
        ua_require($U, 'membres', 'view');
        $cid = ua_church_scope($U, $in['church_id'] ?? null);
        if ($cid === null) { g_fail(422, 'church_id requis.'); }
        em_alert_schema($pdo);
        $aid = g_int($in['id'] ?? null, 'id');
        $a = g_query($pdo, 'SELECT * FROM pastoral_alerts WHERE id = ? AND church_id = ?', [$aid, $cid])->fetch();
        if (!$a) { g_fail(404, 'Alerte introuvable.'); }
        if ($act === 'alert_staff_close') { g_query($pdo, 'UPDATE pastoral_alerts SET closed_at = ? WHERE id = ?', [em_now(), $aid]); g_json(200, ['ok' => true]); }
        $ex = g_query($pdo, 'SELECT 1 FROM pastoral_alert_views WHERE alert_id = ? AND viewer_kind = ? AND viewer_id = ?', [$aid, 'u', (int) $U['id']])->fetchColumn();
        if (!$ex) { g_query($pdo, 'INSERT INTO pastoral_alert_views (alert_id, viewer_kind, viewer_id, viewer_name, seen_at) VALUES (?,?,?,?,?)', [$aid, 'u', (int) $U['id'], (string) ($U['full_name'] ?: $U['login']), em_now()]); }
        g_json(200, ['ok' => true]);
    }
    case 'request_update': {
        ua_require($U, 'membres', 'edit');
        $cid = ua_church_scope($U, $in['church_id'] ?? null);
        if ($cid === null) { g_fail(422, 'church_id requis.'); }
        $st = (string) ($in['status'] ?? '');
        if (!in_array($st, ['nouvelle', 'en_cours', 'traitee', 'refusee'], true)) { g_fail(422, 'Statut invalide.'); }
        $id = g_int($in['id'] ?? null, 'id');
        if (!g_query($pdo, 'SELECT 1 FROM member_requests WHERE id = ? AND church_id = ?', [$id, $cid])->fetchColumn()) { g_fail(404, 'Demande introuvable.'); }
        g_query($pdo, 'UPDATE member_requests SET status = ?, response = ?, handled_by = ?, handled_at = ? WHERE id = ? AND church_id = ?', [$st, mb_substr(trim((string) ($in['response'] ?? '')), 0, 2000), $U['id'], em_now(), $id, $cid]);
        ua_audit($pdo, $U, 'member_request_' . $st, 'member_requests', (string) $id);
        try {   // le membre est prévenu : sa demande est reçue / en cours / traitée / refusée
            $mr = g_query($pdo, 'SELECT member_id, subject FROM member_requests WHERE id = ?', [$id])->fetch();
            if ($mr) { $lb = ['nouvelle' => 'reçue', 'en_cours' => 'en cours de traitement', 'traitee' => 'traitée', 'refusee' => 'refusée']; g_query($pdo, 'INSERT INTO member_notifications (church_id, member_id, source, type, title, message) VALUES (?,?,?,?,?,?)', [$cid, (int) $mr['member_id'], 'secretariat', 'demande', 'Votre demande est ' . $lb[$st], mb_substr('« ' . $mr['subject'] . ' »' . (trim((string) ($in['response'] ?? '')) !== '' ? ' — ' . trim((string) $in['response']) : ''), 0, 1000)]); }
        } catch (Throwable $e) { error_log('[GEGISS] notif demande: ' . $e->getMessage()); }
        g_json(200, ['ok' => true]);
    }
    default: g_fail(404, 'Action inconnue.');
}
