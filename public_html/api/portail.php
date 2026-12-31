<?php
declare(strict_types=1);

/**
 * GEGISS - Acces du portail (membre / responsable federal) - V02/12.
 * Publics (jeton d'application, sans compte) :
 *   POST a=membre_login       {nom, tel, code}        -> connexion membre (nom + telephone GEGISS + code a 6 chiffres)
 *   POST a=membre_email_login {email, code}           -> connexion membre via le petit formulaire « Google » (e-mail + code)
 *   POST a=membre_reset       {nom, email, tel}       -> verifie en base puis envoie un NOUVEAU code a 6 chiffres par e-mail
 *   POST a=fed_state          {login}                 -> etat de verrouillage du compte federal (etape, minutes restantes, bloque)
 *   POST a=fed_fail           {login, email?, device} -> enregistre un echec (3 essais -> 10 min + alerte ; puis e-mail ; puis blocage)
 *   POST a=fed_ok             {login, device}         -> reussite : remet les compteurs a zero
 * Superadmin (X-User-Token) :
 *   GET  a=alertes | POST a=alerte_statut {id,status} | POST a=fed_debloquer {login_key}
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';
require_once dirname(__DIR__, 2) . '/config/courrier.php';

const PT_MAX_FAILS = 3;
const PT_LOCK_SECONDS = 600;

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$act = (string) ($_GET['a'] ?? '');
if (g_is_pg($pdo)) { g_query($pdo, "SELECT set_config('app.scope', 'all', false)"); }

function pt_norm(string $s): string
{
    /* normalisation indépendante des locales du serveur : accents retirés à la main, minuscules, lettres/chiffres seuls */
    $s = mb_strtolower(trim($s), 'UTF-8');
    $s = strtr($s, ['à'=>'a','á'=>'a','â'=>'a','ä'=>'a','ã'=>'a','å'=>'a','ç'=>'c','è'=>'e','é'=>'e','ê'=>'e','ë'=>'e','ì'=>'i','í'=>'i','î'=>'i','ï'=>'i','ñ'=>'n','ò'=>'o','ó'=>'o','ô'=>'o','ö'=>'o','õ'=>'o','ù'=>'u','ú'=>'u','û'=>'u','ü'=>'u','ý'=>'y','ÿ'=>'y','œ'=>'oe','æ'=>'ae','’'=>' ',"'"=>' ']);
    return trim((string) preg_replace('/[^a-z0-9]+/', ' ', $s));
}
/** Même personne si les mots du nom sont les mêmes, quel que soit l'ordre (Nom Postnom Prénom / Prénom Nom) ; un nom à 2 mots peut être contenu dans l'autre. */
function pt_same_name(string $a, string $b): bool
{
    $x = array_values(array_filter(explode(' ', pt_norm($a)))); $y = array_values(array_filter(explode(' ', pt_norm($b))));
    if (!$x || !$y) { return false; }
    sort($x); sort($y);
    if ($x === $y) { return true; }
    [$small, $big] = count($x) <= count($y) ? [$x, $y] : [$y, $x];
    return count($small) >= 2 && !array_diff($small, $big);
}
function pt_digits(string $s): string { return preg_replace('/\D/', '', $s); }
function pt_same_phone(string $a, string $b): bool
{
    $a = pt_digits($a); $b = pt_digits($b);
    if ($a === '' || $b === '') { return false; }
    return $a === $b || (strlen($a) >= 9 && strlen($b) >= 9 && substr($a, -9) === substr($b, -9));
}
function pt_email(mixed $v): string
{
    $e = strtolower(trim((string) $v));
    return ($e !== '' && strlen($e) <= 150 && filter_var($e, FILTER_VALIDATE_EMAIL)) ? $e : '';
}
function pt_code_ok(string $c): bool { return (bool) preg_match('/^\d{6}$/', $c); }
function pt_member_ok(PDO $pdo, int $id): bool
{
    $s = (string) g_query($pdo, 'SELECT status FROM members WHERE id = ?', [$id])->fetchColumn();
    return !in_array(strtolower($s), ['radié', 'radie', 'censuré', 'censure', 'transféré', 'transfere'], true);
}
function pt_device(array $d): array
{
    $o = [];
    foreach (['ua' => 300, 'plateforme' => 80, 'langue' => 40, 'ecran' => 40, 'fuseau' => 60, 'navigateur' => 120, 'tactile' => 10, 'cpu' => 10] as $k => $max) {
        if (isset($d[$k]) && is_scalar($d[$k])) { $o[$k] = mb_substr(trim((string) $d[$k]), 0, $max); }
    }
    $o['ua_serveur'] = mb_substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 300);
    return $o;
}
function pt_alert(PDO $pdo, string $kind, string $login, string $email, int $att, int $stage, array $dev, string $msg): void
{
    try {
        g_query($pdo, 'INSERT INTO portal_alerts (kind, login_tried, email_tried, attempts, stage, ip, device, message) VALUES (?,?,?,?,?,?,?,?)',
            [$kind, mb_substr($login, 0, 120), $email !== '' ? mb_substr($email, 0, 150) : null, $att, $stage, g_client_ip(), json_encode($dev, JSON_UNESCAPED_UNICODE), $msg]);
    } catch (Throwable $e) { error_log('[GEGISS] portal_alerts: ' . $e->getMessage()); }
}
function pt_member_by(PDO $pdo, string $nom, string $tel): array
{
    $out = [];
    $d = pt_digits($tel); $last = substr($d, -9);
    $rows = g_query($pdo, "SELECT m.id, m.church_id, m.full_name, m.phone, m.legacy_id, m.email, m.status, a.pin_hash, a.failed_attempts, a.locked_until
        FROM members m LEFT JOIN member_access a ON a.member_id = m.id WHERE right(regexp_replace(coalesce(m.phone,''), '[^0-9]', '', 'g'), 9) = ? LIMIT 200", [$last])->fetchAll();
    foreach ($rows as $r) {
        if (pt_same_name((string) $r['full_name'], $nom) && pt_same_phone((string) $r['phone'], $tel)) { $out[] = $r; }
    }
    return $out;
}
function pt_issue(PDO $pdo, array $m): array
{
    $ch = g_query($pdo, 'SELECT nom FROM churches WHERE id = ?', [(int) $m['church_id']])->fetch();
    return ['id' => (string) ($m['legacy_id'] ?? $m['id']), 'sid' => (int) $m['id'], 'nom' => $m['full_name'], 'eglise' => $ch['nom'] ?? null, 'church_id' => (int) $m['church_id'], 'tel' => (string) ($m['phone'] ?? '')];
}
/** Vrai si le compte membre est verrouillé (locked_until dans le futur). */
function pt_row_locked(array $r): bool
{
    return !empty($r['locked_until']) && ua_ts((string) $r['locked_until']) > time();
}
/** Verifie un code pour une liste de candidats ; gere les compteurs de member_access. */
function pt_check_code(PDO $pdo, array $cands, string $code): array
{
    $generic = ['ok' => true, 'accepte' => false, 'message' => 'Code membre incorrect.'];
    if (g_rate_count('portail_membre_ip', 900, false) >= 30) { header('Retry-After: 900'); g_fail(429, 'Trop de tentatives. Réessayez plus tard.'); }
    $locked = false; $hit = null;
    foreach ($cands as $r) {
        if (!$r['pin_hash']) { continue; }
        if (pt_row_locked($r)) { $locked = true; continue; }   // verrou par membre (la colonne left_s n'était jamais lue : le verrou ne s'appliquait pas)
        if (password_verify($code, (string) $r['pin_hash'])) { $hit = $r; break; }
    }
    if (!$hit) {
        g_rate_count('portail_membre_ip', 900, true);
        foreach ($cands as $r) {
            if (!$r['pin_hash'] || pt_row_locked($r)) { continue; }   // un compte déjà verrouillé n'est ni compté ni déverrouillé par un nouvel échec
            $n = (int) $r['failed_attempts'] + 1;
            g_query($pdo, 'UPDATE member_access SET failed_attempts = ?, locked_until = ? WHERE member_id = ?', [$n >= 5 ? 0 : $n, $n >= 5 ? gmdate('Y-m-d H:i:s', time() + 900) : null, (int) $r['id']]);
        }
        g_security_log($locked ? 'portail_membre_locked' : 'portail_membre_fail');
        if ($locked) { return ['ok' => true, 'accepte' => false, 'verrou' => true, 'message' => 'Accès temporairement verrouillé. Utilisez « Réinitialisation » pour recevoir un nouveau code.']; }
        $generic['sans_code'] = !array_filter($cands, fn ($r) => (bool) $r['pin_hash']);
        return $generic;
    }
    if (!pt_member_ok($pdo, (int) $hit['id'])) { return ['ok' => true, 'accepte' => false, 'message' => 'Compte membre non actif. Contactez le secrétariat de votre église.']; }
    g_query($pdo, 'UPDATE member_access SET failed_attempts = 0, locked_until = NULL, last_login_at = ? WHERE member_id = ?', [gmdate('Y-m-d H:i:s'), (int) $hit['id']]);
    ua_audit($pdo, null, 'portail_membre_login', 'members', (string) $hit['id'], []);
    return ['ok' => true, 'accepte' => true, 'membre' => pt_issue($pdo, $hit)];
}

/* ─────────── membre : connexion nom + telephone + code ─────────── */
if ($method === 'POST' && $act === 'membre_login') {
    $in = g_input();
    $nom = g_str($in['nom'] ?? null, 'nom', 2, 150);
    $tel = (string) ($in['tel'] ?? '');
    $code = (string) ($in['code'] ?? '');
    if (strlen(pt_digits($tel)) < 6 || !pt_code_ok($code)) { g_fail(422, 'Nom, téléphone GEGISS et code à 6 chiffres requis.'); }
    $c = pt_member_by($pdo, $nom, $tel);
    if (!$c) { password_verify($code, '$2y$10$abcdefghijklmnopqrstuuMfCbS4cQ0rFzKJm3mYk1b1jH1u1m7e2'); g_rate_count('portail_membre_ip', 900, true); g_security_log('portail_membre_unknown'); g_json(200, ['ok' => true, 'accepte' => false, 'message' => 'Informations ou code incorrects.']); }
    g_json(200, pt_check_code($pdo, $c, $code));
}

/* ─────────── membre : petit formulaire « Google » (e-mail + code) ─────────── */
if ($method === 'POST' && $act === 'membre_email_login') {
    $in = g_input();
    $email = pt_email($in['email'] ?? '');
    $code = (string) ($in['code'] ?? '');
    if ($email === '' || !pt_code_ok($code)) { g_fail(422, 'Adresse e-mail valide et code à 6 chiffres requis.'); }
    $c = g_query($pdo, 'SELECT m.id, m.church_id, m.full_name, m.phone, m.legacy_id, m.email, m.status, a.pin_hash, a.failed_attempts, a.locked_until
        FROM members m LEFT JOIN member_access a ON a.member_id = m.id WHERE lower(m.email) = ? LIMIT 20', [$email])->fetchAll();
    if (!$c) { password_verify($code, '$2y$10$abcdefghijklmnopqrstuuMfCbS4cQ0rFzKJm3mYk1b1jH1u1m7e2'); g_rate_count('portail_membre_ip', 900, true); g_json(200, ['ok' => true, 'accepte' => false, 'message' => 'E-mail ou code incorrect.']); }
    g_json(200, pt_check_code($pdo, $c, $code));
}

/* ─────────── membre : reinitialisation du code (envoi par e-mail) ─────────── */
if ($method === 'POST' && $act === 'membre_reset' && g_env('MEMBER_LOGIN_ENABLED', '0') !== '1') { g_fail(503, 'Ce service n\'est pas encore configuré, merci d\'entrer en contact avec l\'administrateur système.'); }   // réinitialisation membre DÉSACTIVÉE
if ($method === 'POST' && $act === 'membre_reset') {
    $in = g_input();
    $nom = g_str($in['nom'] ?? null, 'nom', 2, 150);
    $email = pt_email($in['email'] ?? '');
    $tel = (string) ($in['tel'] ?? '');
    if ($email === '' || strlen(pt_digits($tel)) < 6) { g_fail(422, 'Nom complet, adresse e-mail valide et téléphone GEGISS requis.'); }
    if (g_rate_count('portail_reset_ip', 3600, false) >= 6) { header('Retry-After: 3600'); g_fail(429, 'Trop de demandes de réinitialisation. Réessayez dans une heure.'); }
    g_rate_count('portail_reset_ip', 3600, true);
    $msgOk = 'Si ces informations correspondent à un membre enregistré, un nouveau code à 6 chiffres vient d\'être envoyé à l\'adresse e-mail indiquée. Utilisez-le dans l\'onglet « Connexion ».';
    $hit = null;
    foreach (pt_member_by($pdo, $nom, $tel) as $r) { if (strtolower((string) $r['email']) === $email && pt_member_ok($pdo, (int) $r['id'])) { $hit = $r; break; } }
    if (!$hit) { g_security_log('portail_reset_nomatch'); g_json(200, ['ok' => true, 'envoye' => false, 'message' => $msgOk]); }
    if (g_rate_count('portail_reset_m' . (int) $hit['id'], 3600, false) >= 3) { g_json(200, ['ok' => true, 'envoye' => false, 'message' => $msgOk]); }
    g_rate_count('portail_reset_m' . (int) $hit['id'], 3600, true);
    $pin = str_pad((string) random_int(100000, 999999), 6, '0', STR_PAD_LEFT);
    if (preg_match('/^(\d)\1{5}$/', $pin) || $pin === '123456' || $pin === '654321') { $pin = (string) random_int(200000, 899999); }
    $corps = "Bonjour " . $hit['full_name'] . ",\r\n\r\nVotre nouveau code membre GEGISS est : " . $pin . "\r\n\r\nIl remplace l'ancien code. Saisissez-le avec votre nom complet et votre téléphone GEGISS dans l'onglet « Connexion ».\r\nSi vous n'êtes pas à l'origine de cette demande, contactez le secrétariat de votre église.\r\n\r\nGEGISS";
    cr_send_mail($email, 'GEGISS - Votre nouveau code membre', $corps, 'RESET-' . (int) $hit['id']);   // 5xx explicite si la messagerie n'est pas configuree : le code n'est alors PAS change
    $h = ua_hash($pin);
    if (g_query($pdo, 'SELECT 1 FROM member_access WHERE member_id = ?', [(int) $hit['id']])->fetchColumn()) {
        g_query($pdo, 'UPDATE member_access SET pin_hash = ?, pin_set_at = ?, failed_attempts = 0, locked_until = NULL WHERE member_id = ?', [$h, gmdate('Y-m-d H:i:s'), (int) $hit['id']]);
    } else {
        g_query($pdo, 'INSERT INTO member_access (member_id, church_id, pin_hash, pin_set_at, qr_active) VALUES (?,?,?,?,?)', [(int) $hit['id'], (int) $hit['church_id'], $h, gmdate('Y-m-d H:i:s'), false]);
    }
    ua_audit($pdo, null, 'portail_membre_reset', 'members', (string) $hit['id'], []);
    g_json(200, ['ok' => true, 'envoye' => true, 'message' => $msgOk]);
}

/* ─────────── responsable federal : verrous ─────────── */
function pt_fed_row(PDO $pdo, string $key): array
{
    $r = g_query($pdo, 'SELECT login_key, fails, stage, locked_until, blocked, COALESCE(GREATEST(0, EXTRACT(EPOCH FROM (locked_until - CURRENT_TIMESTAMP)))::int, 0) AS left_s FROM portal_fed_locks WHERE login_key = ?', [$key])->fetch();
    return $r ?: ['login_key' => $key, 'fails' => 0, 'stage' => 0, 'locked_until' => null, 'blocked' => false, 'left_s' => 0];
}
function pt_fed_state(array $r): array
{
    $left = (int) ($r['left_s'] ?? 0);
    return ['ok' => true, 'bloque' => filter_var($r['blocked'], FILTER_VALIDATE_BOOLEAN), 'minutes' => (int) ceil($left / 60), 'etape' => (int) $r['stage'], 'essais' => (int) $r['fails'], 'restants' => max(0, PT_MAX_FAILS - (int) $r['fails'])];
}
if ($method === 'POST' && in_array($act, ['fed_state', 'fed_fail', 'fed_ok'], true)) {
    $in = g_input();
    $login = g_str($in['login'] ?? null, 'login', 1, 120);
    $key = pt_norm($login);
    if (g_rate_count('portail_fed_ip', 900, false) >= 60) { header('Retry-After: 900'); g_fail(429, 'Trop de requêtes. Réessayez plus tard.'); }
    g_rate_count('portail_fed_ip', 900, true);
    $r = pt_fed_row($pdo, $key);
    if ($act === 'fed_state') { g_json(200, pt_fed_state($r)); }
    /* Ces deux actions sont ouvertes sans clé d'application : elles ne sont acceptées que si le serveur a LUI-MÊME vu, depuis cette adresse,
       un vrai échec / une vraie réussite de connexion fédérale (fed_auth.php). Impossible donc de bloquer le compte d'autrui ou de remettre les compteurs à zéro. */
    $mk = $act === 'fed_ok' ? 'fedmark_ok' : 'fedmark_fail';
    if (g_rate_count($mk . ':' . $key, 900, false) <= g_rate_count($mk . 'used:' . $key, 900, false)) { g_json(200, pt_fed_state($r)); }
    g_rate_count($mk . 'used:' . $key, 900, true);
    $dev = pt_device(is_array($in['device'] ?? null) ? $in['device'] : []);
    $email = pt_email($in['email'] ?? '');
    if ($act === 'fed_ok') {
        if (filter_var($r['blocked'], FILTER_VALIDATE_BOOLEAN) || ((int) ($r['left_s'] ?? 0) > 0)) { g_json(200, pt_fed_state($r)); }
        if ((int) $r['stage'] >= 1) { pt_alert($pdo, 'fed_email_ok', $login, $email, 0, (int) $r['stage'], $dev, 'Connexion fédérale réussie après vérification de l\'e-mail.'); }
        g_query($pdo, 'DELETE FROM portal_fed_locks WHERE login_key = ?', [$key]);
        g_json(200, ['ok' => true, 'bloque' => false, 'minutes' => 0, 'etape' => 0, 'essais' => 0, 'restants' => PT_MAX_FAILS]);
    }
    // fed_fail
    if (filter_var($r['blocked'], FILTER_VALIDATE_BOOLEAN) || ((int) ($r['left_s'] ?? 0) > 0)) { g_json(200, pt_fed_state($r)); }
    $stage = (int) $r['stage'];
    $fails = (int) $r['fails'] + 1;
    $ip = g_client_ip();
    if ($stage >= 1) {   // 2e formulaire (avec e-mail) : un seul echec => blocage jusqu'au superadmin
        g_query($pdo, 'INSERT INTO portal_fed_locks (login_key, login_shown, fails, stage, blocked, last_ip, updated_at) VALUES (?,?,?,?,TRUE,?,CURRENT_TIMESTAMP)
            ON CONFLICT (login_key) DO UPDATE SET fails = EXCLUDED.fails, blocked = TRUE, last_ip = EXCLUDED.last_ip, updated_at = CURRENT_TIMESTAMP', [$key, mb_substr($login, 0, 120), $fails, $stage, $ip]);
        pt_alert($pdo, 'fed_blocked', $login, $email, $fails, $stage, $dev, 'Échec au formulaire de sécurité (avec e-mail) : accès fédéral BLOQUÉ jusqu\'à intervention du superadmin.');
        g_security_log('portail_fed_blocked');
        g_json(200, pt_fed_state(pt_fed_row($pdo, $key)));
    }
    if ($fails >= PT_MAX_FAILS) {   // 3 echecs : sortie de l'application 10 min, alerte, et prochain formulaire avec e-mail
        g_query($pdo, 'INSERT INTO portal_fed_locks (login_key, login_shown, fails, stage, locked_until, last_ip, updated_at) VALUES (?,?,0,1,CURRENT_TIMESTAMP + make_interval(secs => ?),?,CURRENT_TIMESTAMP)
            ON CONFLICT (login_key) DO UPDATE SET fails = 0, stage = 1, locked_until = EXCLUDED.locked_until, last_ip = EXCLUDED.last_ip, updated_at = CURRENT_TIMESTAMP',
            [$key, mb_substr($login, 0, 120), (float) PT_LOCK_SECONDS, $ip]);
        pt_alert($pdo, 'fed_lock10', $login, '', $fails, 0, $dev, '3 échecs de connexion au compte fédéral : accès suspendu 10 minutes. Un formulaire avec adresse e-mail sera ensuite exigé.');
        g_security_log('portail_fed_lock10');
        g_json(200, pt_fed_state(pt_fed_row($pdo, $key)));
    }
    g_query($pdo, 'INSERT INTO portal_fed_locks (login_key, login_shown, fails, stage, last_ip, updated_at) VALUES (?,?,?,0,?,CURRENT_TIMESTAMP)
        ON CONFLICT (login_key) DO UPDATE SET fails = EXCLUDED.fails, last_ip = EXCLUDED.last_ip, updated_at = CURRENT_TIMESTAMP', [$key, mb_substr($login, 0, 120), $fails, $ip]);
    g_json(200, pt_fed_state(pt_fed_row($pdo, $key)));
}

/* ─────────── superadmin : alertes et deblocage ─────────── */
$U = ua_user($pdo);
if (empty($U['is_super'])) { g_security_log('right_denied', 'portail.' . $act); g_fail(403, 'Réservé au super administrateur.'); }
if ($method === 'GET' && ($act === 'alertes' || $act === '')) {
    $al = g_query($pdo, 'SELECT id, kind, login_tried, email_tried, attempts, stage, ip, device, message, status, handled_by, handled_at, created_at FROM portal_alerts ORDER BY id DESC LIMIT 100')->fetchAll();
    foreach ($al as &$a) { $a['device'] = is_string($a['device']) ? (json_decode($a['device'], true) ?: []) : ($a['device'] ?: []); $a['id'] = (int) $a['id']; }
    unset($a);
    $lk = g_query($pdo, 'SELECT login_key, login_shown, fails, stage, locked_until, blocked, last_ip, updated_at FROM portal_fed_locks WHERE blocked = TRUE OR stage > 0 OR locked_until > CURRENT_TIMESTAMP ORDER BY updated_at DESC LIMIT 100')->fetchAll();
    $n = (int) g_query($pdo, "SELECT count(*) FROM portal_alerts WHERE status = 'new'")->fetchColumn();
    g_json(200, ['ok' => true, 'nouvelles' => $n, 'alertes' => $al, 'verrous' => $lk]);
}
if ($method === 'POST' && $act === 'alerte_statut') {
    $in = g_input();
    $id = g_int($in['id'] ?? null, 'id'); $st = (string) ($in['status'] ?? '');
    if (!in_array($st, ['seen', 'closed', 'new'], true)) { g_fail(422, 'Statut inconnu.'); }
    g_query($pdo, 'UPDATE portal_alerts SET status = ?, handled_by = ?, handled_at = CURRENT_TIMESTAMP WHERE id = ?', [$st, mb_substr((string) $U['full_name'], 0, 150), $id]);
    g_json(200, ['ok' => true]);
}
if ($method === 'POST' && $act === 'fed_debloquer') {
    $in = g_input();
    $key = g_str($in['login_key'] ?? null, 'login_key', 1, 120);
    g_query($pdo, 'DELETE FROM portal_fed_locks WHERE login_key = ?', [$key]);
    g_query($pdo, "UPDATE portal_alerts SET status = 'closed', handled_by = ?, handled_at = CURRENT_TIMESTAMP WHERE status <> 'closed' AND lower(login_tried) = ?", [mb_substr((string) $U['full_name'], 0, 150), $key]);
    ua_audit($pdo, $U, 'portail_fed_unblock', 'portal_fed_locks', $key, []);
    g_json(200, ['ok' => true]);
}
g_fail(404, 'Action inconnue.');
