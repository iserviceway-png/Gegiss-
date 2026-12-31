<?php
declare(strict_types=1);

/**
 * GEGISS — socle commun de l'API : en-têtes de sécurité, réponses JSON, validation,
 * authentification par jeton, limitation de débit.
 *
 * Fichier HORS dossier web. Inclus par public_html/api/_init.php.
 */

require_once __DIR__ . '/db.php';

const GEGISS_CURRENCIES  = ['USD', 'CDF', 'EUR'];
const GEGISS_MAX_BODY    = 1048576;      // 1 Mo par défaut pour les corps JSON

/* ───────────────────────────── Environnement / requête ───────────────────────────── */

function g_is_https(): bool
{
    if (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off') {
        return true;
    }
    if ((int) ($_SERVER['SERVER_PORT'] ?? 0) === 443) {
        return true;
    }
    // Derrière un proxy / CDN de confiance uniquement (TRUST_PROXY=1 dans .env)
    return g_env('TRUST_PROXY', '0') === '1'
        && strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
}

function g_client_ip(): string
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
    if (g_env('TRUST_PROXY', '0') === '1' && !empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        $first = trim(explode(',', (string) $_SERVER['HTTP_X_FORWARDED_FOR'])[0]);
        if (filter_var($first, FILTER_VALIDATE_IP)) {
            $ip = $first;
        }
    }
    return $ip;
}

/* ───────────────────────────── Journal de sécurité ───────────────────────────── */

/**
 * Écrit une ligne « GEGISS-SECURITY event=… ip=… » dans le journal d'erreurs PHP.
 * Cette ligne est exploitée par fail2ban (security/fail2ban). Jamais de secret ni de contenu de requête.
 */
function g_security_log(string $event, string $detail = ''): void
{
    $uri = preg_replace('/[^\x21-\x7E]/', '?', substr((string) ($_SERVER['SCRIPT_NAME'] ?? ''), 0, 120));
    error_log(sprintf('GEGISS-SECURITY event=%s ip=%s uri=%s%s', preg_replace('/[^a-z_]/', '', $event), g_client_ip(), $uri, $detail !== '' ? ' ' . preg_replace('/[^\x20-\x7E]/', '?', substr($detail, 0, 80)) : ''));
}

/** Refuse les outils d'attaque automatisés connus (sqlmap, nikto, nmap, …) dès l'entrée. */
function g_block_scanners(): void
{
    $ua = (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');
    if ($ua !== '' && preg_match('/sqlmap|nikto|nmap|masscan|acunetix|nessus|openvas|wpscan|dirbuster|gobuster|havij|zgrab|nuclei|burp/i', $ua)) {
        g_security_log('scanner_blocked');
        http_response_code(403);
        header('Content-Type: application/json; charset=utf-8');
        echo '{"ok":false,"error":"Accès refusé.","err":"Accès refusé."}';
        exit;
    }
}

/* ───────────────────────────── Réponses ───────────────────────────── */

function g_json(int $status, array $payload): never
{
    /* Connexion refusée : petite temporisation aléatoire (freine les essais en rafale / robots, sans gêner une personne honnête) */
    if ((in_array($status, [401, 423], true) || ($payload['accepte'] ?? null) === false) && function_exists('g_public_action') && g_public_action()) {
        usleep(random_int(250000, 550000));
    }
    if (!headers_sent()) {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
    }
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function g_fail(int $status, string $message, array $extra = []): never
{
    // « err » : alias lu par le client de synchronisation de l'application (relay)
    g_json($status, ['ok' => false, 'error' => $message, 'err' => $message] + $extra);
}

/**
 * Initialise une requête d'API : en-têtes, gestion des erreurs, méthode autorisée, HTTPS.
 *
 * @param string[] $methods méthodes HTTP acceptées (ex. ['GET','POST'])
 */
function g_boot(array $methods): string
{
    ini_set('display_errors', '0');
    ini_set('html_errors', '0');
    ini_set('log_errors', '1');
    error_reporting(E_ALL);

    header_remove('X-Powered-By');
    g_block_scanners();
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: no-referrer');
    header('Cache-Control: no-store, max-age=0');
    header("Content-Security-Policy: default-src 'self' https://ncqydzborcfccjsuyiys.supabase.co; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://unpkg.com https://maps.googleapis.com; script-src-elem 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://unpkg.com https://maps.googleapis.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https:; connect-src 'self' https://ncqydzborcfccjsuyiys.supabase.co wss://ncqydzborcfccjsuyiys.supabase.co https://gegiss.onrender.com; frame-ancestors 'none'");
    header('Cross-Origin-Resource-Policy: same-origin');
    header('Cross-Origin-Opener-Policy: same-origin');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
    header('X-Permitted-Cross-Domain-Policies: none');
    if (g_is_https()) { header('Strict-Transport-Security: max-age=31536000; includeSubDomains'); }

    set_exception_handler(static function (Throwable $e): void {
        $rid = bin2hex(random_bytes(6));
        error_log('[GEGISS ' . $rid . '] ' . get_class($e) . ': ' . $e->getMessage() . ' @ ' . basename($e->getFile()) . ':' . $e->getLine());
        // Données saisies de type inattendu (liste au lieu de texte, nombre hors limites, texte trop long pour la colonne…) : refus clair 422, pas une panne 500.
        $sqlState = $e instanceof PDOException ? (string) ($e->errorInfo[0] ?? $e->getCode()) : '';
        if ($e instanceof TypeError || $e instanceof ValueError || $e instanceof DivisionByZeroError
            || ($e instanceof ErrorException && (str_contains($e->getMessage(), 'Array to string')))
            || in_array($sqlState, ['23503', '22003', '22001', '22P02', '22007', '22008', '22P05'], true)) {
            g_fail(422, 'Données invalides : vérifiez les champs saisis (type, taille, valeur).', ['request_id' => $rid]);
        }
        if ($e instanceof PDOException || $e instanceof RuntimeException && str_contains($e->getMessage(), '.env')) {
            g_fail(503, 'Service temporairement indisponible.', ['request_id' => $rid]);
        }
        g_fail(500, 'Erreur interne du serveur.', ['request_id' => $rid]);
    });
    set_error_handler(static function (int $no, string $str, string $file, int $line): bool {
        if (!(error_reporting() & $no)) {
            return false;
        }
        throw new ErrorException($str, 0, $no, $file, $line);
    });

    if (g_env('APP_ENV', 'production') === 'production' && !g_is_https()) {
        g_security_log('http_refused');
        g_fail(403, 'HTTPS obligatoire.');
    }

    $method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
    if ($method === 'OPTIONS') {                      // pas de CORS : l'API est réservée au même site
        header('Allow: ' . implode(', ', $methods) . ', OPTIONS');
        http_response_code(204);
        exit;
    }
    g_check_origin($method);
    if (!in_array($method, $methods, true)) {
        g_security_log('bad_method', $method);
        header('Allow: ' . implode(', ', $methods));
        g_fail(405, 'Méthode non autorisée.');
    }
    return $method;
}

/* ───────────────────────────── Contrôle d'origine (V-09, anti-CSRF en profondeur) ───────────────────────────── */

/**
 * Refuse une requête qui MODIFIE des données lorsqu'elle provient d'un autre site (en-têtes Origin / Sec-Fetch-Site envoyés par le navigateur).
 * Sans ces en-têtes (appels serveur à serveur : webhooks, scripts, outils), la requête n'est pas concernée : elle reste soumise à l'authentification.
 * Domaines supplémentaires autorisés : variable ALLOWED_ORIGINS (liste séparée par des virgules, ex. https://app.exemple.org).
 */
function g_check_origin(string $method): void
{
    if (!in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) { return; }
    $origin = trim((string) ($_SERVER['HTTP_ORIGIN'] ?? ''));
    $sfs    = strtolower(trim((string) ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '')));
    if ($origin === '' && $sfs !== 'cross-site') { return; }
    if ($origin !== '') {
        $oh = strtolower((string) (parse_url($origin, PHP_URL_HOST) ?? ''));
        $op = parse_url($origin, PHP_URL_PORT);
        $hostHdr = (string) ($_SERVER['HTTP_HOST'] ?? '');
        if (g_env('TRUST_PROXY', '0') === '1' && !empty($_SERVER['HTTP_X_FORWARDED_HOST'])) { $hostHdr = (string) $_SERVER['HTTP_X_FORWARDED_HOST']; }
        $hostHdr = strtolower(trim(explode(',', $hostHdr)[0]));
        $hh = $hostHdr; $hp = null;
        if (preg_match('/^(.*):(\d+)$/', $hostHdr, $m)) { $hh = $m[1]; $hp = (int) $m[2]; }
        if ($oh !== '' && $oh === $hh && ($op === null || $hp === null || (int) $op === $hp)) { return; }
        foreach (array_filter(array_map('trim', explode(',', g_env('ALLOWED_ORIGINS', '')))) as $ok) {
            if (strtolower(rtrim($ok, '/')) === strtolower(rtrim($origin, '/'))) { return; }
        }
    } elseif ($sfs === 'same-origin' || $sfs === 'same-site' || $sfs === 'none') {
        return;
    }
    g_security_log('origin_refused', substr(preg_replace('/[^A-Za-z0-9:\/._-]/', '?', $origin), 0, 60));
    g_fail(403, 'Origine de la requête non autorisée.');
}

/* ───────────────────────────── Limitation de débit (fichiers) ───────────────────────────── */

/** Incrémente (ou lit si $inc = false) le compteur d'un seau pour l'IP courante. Retourne le compte. */
function g_rate_count(string $bucket, int $window, bool $inc = true): int
{
    $dir = rtrim(sys_get_temp_dir(), '/\\') . '/gegiss_rl';
    if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) {
        return 0;                                      // pas de stockage : on ne bloque pas
    }
    $file = $dir . '/' . hash('sha256', $bucket . '|' . g_client_ip());
    $fh = @fopen($file, 'c+');
    if (!$fh) {
        return 0;
    }
    flock($fh, LOCK_EX);
    $raw  = stream_get_contents($fh);
    $data = $raw ? json_decode($raw, true) : null;
    $now  = time();
    if (!is_array($data) || ($data['t'] ?? 0) <= $now) {
        $data = ['t' => $now + $window, 'n' => 0];
    }
    if ($inc) {
        $data['n']++;
        ftruncate($fh, 0);
        rewind($fh);
        fwrite($fh, json_encode($data));
    }
    flock($fh, LOCK_UN);
    fclose($fh);
    return (int) $data['n'];
}

/* ───────────────────────────── Authentification ───────────────────────────── */

function g_secret_ok(string $given, string $expected): bool
{
    return $expected !== '' && hash_equals(hash('sha256', $expected), hash('sha256', $given));
}

/** Exige un jeton valide (API_TOKEN) : « Authorization: Bearer … » ou « X-API-Token: … ». */
/**
 * Actions ouvertes SANS clé d'application : uniquement celles qui servent à se connecter (le visiteur n'a encore aucun compte).
 * Chacune garde ses propres protections (mot de passe/code vérifié en base, verrouillage après essais, limite d'appels par adresse).
 */
/** Clé de verrou d'un compte fédéral (même normalisation que le portail). */
function g_fed_key(string $login): string
{
    $x = mb_strtolower(trim($login), 'UTF-8');
    $x = strtr($x, ['à'=>'a','á'=>'a','â'=>'a','ä'=>'a','ã'=>'a','å'=>'a','ç'=>'c','è'=>'e','é'=>'e','ê'=>'e','ë'=>'e','ì'=>'i','í'=>'i','î'=>'i','ï'=>'i','ñ'=>'n','ò'=>'o','ó'=>'o','ô'=>'o','ö'=>'o','õ'=>'o','ù'=>'u','ú'=>'u','û'=>'u','ü'=>'u','ý'=>'y','ÿ'=>'y','œ'=>'oe','æ'=>'ae','’'=>' ',"'"=>' ']);
    return trim((string) preg_replace('/[^a-z0-9]+/', ' ', $x));
}

function g_public_action(): bool
{
    $f = basename((string) ($_SERVER['SCRIPT_NAME'] ?? ''));
    $a = (string) ($_GET['a'] ?? '');
    $map = [
        'auth.php'          => ['login'],
        'portail.php'       => ['membre_login', 'membre_email_login', 'membre_reset', 'fed_state', 'fed_fail', 'fed_ok'],
        'espace_membre.php' => ['login', 'churches'],
        'fed_auth.php'      => ['*'],
        'eglises_publiques.php' => ['*'],
        'actus.php' => ['liste'],
    ];
    return isset($map[$f]) && (in_array('*', $map[$f], true) || in_array($a, $map[$f], true));
}

/** Jeton de session (utilisateur « u » ou membre « m ») correctement signé par le serveur et non expiré. La vérification complète (base) reste faite par chaque service. */
function g_session_token_ok(): bool
{
    try {
        require_once __DIR__ . '/memberauth.php';
        foreach ([['HTTP_X_USER_TOKEN', 'u'], ['HTTP_X_MEMBER_TOKEN', 'm']] as [$h, $typ]) {
            $tok = trim((string) ($_SERVER[$h] ?? ''));
            $p = explode('.', $tok);
            if (count($p) !== 2) { continue; }
            $key = $typ === 'u' ? ua_key() : ma_key();
            if (!hash_equals(fed_b64e(hash_hmac('sha256', $p[0], $key, true)), $p[1])) { continue; }
            $d = json_decode(fed_b64d($p[0]), true);
            if (is_array($d) && ($d['typ'] ?? '') === $typ && (int) ($d['exp'] ?? 0) >= time()) { return true; }
        }
    } catch (Throwable $e) {
        return false;
    }
    return false;
}

function g_require_auth(): void
{
    if (strlen(g_env('API_TOKEN')) >= 32) {
        if (g_public_action()) {
            if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 8192) { g_fail(413, 'Requête trop volumineuse.'); }   // un formulaire de connexion n'a jamais besoin de plus
            if (g_rate_count('pubact', 600, false) >= 80) {
                header('Retry-After: 600');
                g_fail(429, 'Trop de tentatives. Réessayez dans quelques minutes.');
            }
            g_rate_count('pubact', 600, true);
            return;
        }
        if (g_session_token_ok()) { return; }
    }
    $expected = g_env('API_TOKEN');
    if (strlen($expected) < 32) {
        g_fail(503, 'API non configurée : définissez API_TOKEN (32 caractères minimum) dans .env.');
    }
    if (g_rate_count('authfail', 900, false) >= 10) {
        g_security_log('auth_locked');
        header('Retry-After: 900');
        g_fail(429, 'Trop de tentatives. Réessayez plus tard.');
    }
    $given = '';
    $hdr = (string) ($_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if (preg_match('/^Bearer\s+(\S+)$/i', $hdr, $m)) {
        $given = $m[1];
    } elseif (!empty($_SERVER['HTTP_X_API_TOKEN'])) {
        $given = trim((string) $_SERVER['HTTP_X_API_TOKEN']);
    }
    if (!g_secret_ok($given, $expected)) {
        g_rate_count('authfail', 900, true);
        g_security_log('auth_fail');
        header('WWW-Authenticate: Bearer realm="gegiss"');
        g_fail(401, 'Authentification requise.');
    }
}

/* ───────────────────────────── Entrées / validation ───────────────────────────── */

/** Corps de requête : JSON (objet) ou formulaire. Taille plafonnée. */
function g_input(int $maxBytes = GEGISS_MAX_BODY): array
{
    $len = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($len > $maxBytes) {
        g_fail(413, 'Requête trop volumineuse.');
    }
    $type = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
    $raw = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
    if ($raw !== false && strlen($raw) > $maxBytes) {
        g_fail(413, 'Requête trop volumineuse.');
    }
    // Formulaire classique, sauf si le corps est manifestement du JSON (mauvais Content-Type).
    $isForm = str_contains($type, 'application/x-www-form-urlencoded') || str_contains($type, 'multipart/form-data');
    if ($isForm && $_POST !== [] && ($raw === false || !str_starts_with(ltrim($raw), '{'))) {
        return $_POST;
    }
    if ($raw === false || trim($raw) === '') {
        g_fail(400, 'Corps de requête vide.');
    }
    try {
        $data = json_decode($raw, true, 16, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        g_fail(400, 'JSON invalide.');
    }
    if (!is_array($data) || array_is_list($data) && $data !== []) {
        g_fail(400, 'Un objet JSON est attendu.');
    }
    return $data;
}

function g_int(mixed $v, string $field, int $min = 1, int $max = PHP_INT_MAX): int
{
    if (is_string($v) && preg_match('/^\d{1,18}$/', $v)) {
        $v = (int) $v;
    }
    if (!is_int($v) || $v < $min || $v > $max) {
        g_fail(422, "Champ « $field » invalide.");
    }
    return $v;
}

function g_str(mixed $v, string $field, int $min, int $max): string
{
    if (!is_string($v)) {
        g_fail(422, "Champ « $field » invalide.");
    }
    $v = trim(preg_replace('/\s+/u', ' ', $v) ?? '');
    $len = mb_strlen($v, 'UTF-8');
    if ($len < $min || $len > $max || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', $v)) {
        g_fail(422, "Champ « $field » invalide ($min à $max caractères).");
    }
    return $v;
}

function g_date(mixed $v, string $field): string
{
    if (!is_string($v) || !preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $v, $m) || !checkdate((int) $m[2], (int) $m[3], (int) $m[1])) {
        g_fail(422, "Champ « $field » invalide (format AAAA-MM-JJ).");
    }
    return $v;
}

function g_bool(mixed $v): bool
{
    $b = filter_var($v, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
    return $b === true;
}

/** Montant décimal positif, 2 décimales maximum, retourné sous forme de chaîne « 123.45 ». */
function g_money(mixed $v, string $field): string
{
    if (is_int($v)) {
        $v = (string) $v;
    } elseif (is_float($v)) {
        if (!is_finite($v) || abs(round($v, 2) - $v) > 1e-9) {
            g_fail(422, "Champ « $field » invalide (2 décimales maximum).");
        }
        $v = number_format($v, 2, '.', '');
    }
    if (!is_string($v) || !preg_match('/^\d{1,14}(\.\d{1,2})?$/', $v) || (float) $v <= 0) {
        g_fail(422, "Champ « $field » invalide (nombre positif, 2 décimales maximum).");
    }
    return number_format((float) $v, 2, '.', '');
}

/** Pagination : ?limit= (1–500, défaut 100) et ?offset=. */
function g_page(): array
{
    $limit  = isset($_GET['limit'])  ? g_int($_GET['limit'], 'limit', 1, 500) : 100;
    $offset = isset($_GET['offset']) ? g_int($_GET['offset'], 'offset', 0, 10000000) : 0;
    return [$limit, $offset];
}

/** Échappe % _ | pour un LIKE ... ESCAPE '|'. */
function g_like(string $s): string
{
    return str_replace(['|', '%', '_'], ['||', '|%', '|_'], $s);
}

/** Exécute une requête préparée en typant correctement les entiers (utile pour LIMIT/OFFSET). */
function g_query(PDO $pdo, string $sql, array $args = []): PDOStatement
{
    $st = $pdo->prepare($sql);
    $i = 1;
    foreach ($args as $a) {
        $st->bindValue($i++, $a, is_int($a) ? PDO::PARAM_INT : (is_bool($a) ? PDO::PARAM_BOOL : ($a === null ? PDO::PARAM_NULL : PDO::PARAM_STR)));
    }
    $st->execute();
    return $st;
}
