<?php
declare(strict_types=1);

/**
 * GEGISS — double authentification (TOTP, RFC 6238) des comptes de l'application.
 *  - code à 6 chiffres, pas de 30 s, SHA-1 (compatible Google Authenticator, Microsoft Authenticator, FreeOTP, Aegis…), tolérance ±1 pas ;
 *  - secret stocké CHIFFRÉ (AES-256-GCM) dans users.totp_secret_enc ; clé : TOTP_ENC_KEY (recommandé) ou, à défaut, dérivée de FED_TOKEN_SECRET ;
 *  - un code ne peut servir qu'UNE fois (users.totp_last_step) ;
 *  - 8 codes de secours à usage unique, stockés hachés (user_recovery_codes) ;
 *  - tout reste optionnel tant que la migration 71 n'est pas appliquée : sans elle, la 2FA est « indisponible » et la connexion est inchangée.
 * Politique : TOTP_ENFORCE = (vide : facultative) | super | sensitive | all.
 * Fichier HORS dossier web. Requiert bootstrap.php, fedauth.php et userauth.php.
 */

const TOTP_DIGITS = 6;
const TOTP_PERIOD = 30;
const TOTP_MAX_FAILS = 5;          // essais de code par compte et par 15 min
const TOTP_RECOVERY_COUNT = 8;
const TOTP_SENSITIVE_MODULES = ['finance', 'sorties', 'tresorerie', 'users', 'sauvegarde', 'transferts'];

/** Texte saisi : uniquement chaîne ou nombre (tableau, objet, booléen => chaîne vide), tronqué. Évite toute erreur interne sur une charge inattendue. */
function totp_str(mixed $v, int $max = 64): string
{
    return (is_string($v) || is_int($v)) ? substr(trim((string) $v), 0, $max) : '';
}

/* ───────────── Base32 (RFC 4648) ───────────── */
function totp_b32e(string $bin): string
{
    $a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; $bits = ''; $out = '';
    foreach (str_split($bin) as $c) { $bits .= str_pad(decbin(ord($c)), 8, '0', STR_PAD_LEFT); }
    foreach (str_split($bits, 5) as $chunk) { $out .= $a[bindec(str_pad($chunk, 5, '0', STR_PAD_RIGHT))]; }
    return $out;
}
function totp_b32d(string $s): string
{
    $a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; $s = strtoupper(preg_replace('/[\s=-]+/', '', $s) ?? ''); $bits = '';
    foreach (str_split($s) as $c) { $p = strpos($a, $c); if ($p === false) { return ''; } $bits .= str_pad(decbin($p), 5, '0', STR_PAD_LEFT); }
    $out = '';
    foreach (str_split($bits, 8) as $byte) { if (strlen($byte) === 8) { $out .= chr(bindec($byte)); } }
    return $out;
}

/* ───────────── Calcul et vérification ───────────── */
function totp_code(string $secretBin, int $step, int $digits = TOTP_DIGITS): string
{
    $h = hash_hmac('sha1', pack('J', $step), $secretBin, true);
    $o = ord($h[19]) & 0x0F;
    $n = ((ord($h[$o]) & 0x7F) << 24) | (ord($h[$o + 1]) << 16) | (ord($h[$o + 2]) << 8) | ord($h[$o + 3]);
    return str_pad((string) ($n % (10 ** $digits)), $digits, '0', STR_PAD_LEFT);
}
/** Retourne le pas (time-step) validé, ou null. $lastStep : pas déjà consommé (rejeu interdit). */
function totp_verify(string $secretBin, string $code, int $lastStep = 0, ?int $now = null): ?int
{
    $code = preg_replace('/\s+/', '', $code) ?? '';
    if (!preg_match('/^\d{6}$/', $code) || $secretBin === '') { return null; }
    $cur = intdiv($now ?? time(), TOTP_PERIOD);
    $found = null;
    for ($d = -1; $d <= 1; $d++) {                       // on parcourt les 3 pas sans court-circuit (temps constant)
        $st = $cur + $d;
        if (hash_equals(totp_code($secretBin, $st), $code) && $st > $lastStep) { $found = $st; }
    }
    return $found;
}
function totp_new_secret(): string { return random_bytes(20); }
function totp_uri(string $secretBin, string $account, string $issuer = 'GEGISS'): string
{
    return 'otpauth://totp/' . rawurlencode($issuer . ':' . $account) . '?secret=' . totp_b32e($secretBin) . '&issuer=' . rawurlencode($issuer) . '&algorithm=SHA1&digits=' . TOTP_DIGITS . '&period=' . TOTP_PERIOD;
}

/* ───────────── Chiffrement du secret ───────────── */
function totp_key(): string
{
    $k = g_env('TOTP_ENC_KEY');
    $base = strlen($k) >= 32 ? $k : fed_secret();
    return hash_hmac('sha256', 'gegiss-totp-enc-v1', $base, true);
}
function totp_seal(string $bin): string
{
    $iv = random_bytes(12); $tag = '';
    $ct = openssl_encrypt($bin, 'aes-256-gcm', totp_key(), OPENSSL_RAW_DATA, $iv, $tag, 'gegiss-totp');
    return 'v1:' . base64_encode($iv . $tag . $ct);
}
function totp_open(?string $enc): string
{
    if (!$enc || !str_starts_with($enc, 'v1:')) { return ''; }
    $raw = base64_decode(substr($enc, 3), true);
    if ($raw === false || strlen($raw) < 29) { return ''; }
    $p = openssl_decrypt(substr($raw, 28), 'aes-256-gcm', totp_key(), OPENSSL_RAW_DATA, substr($raw, 0, 12), substr($raw, 12, 16), 'gegiss-totp');
    return $p === false ? '' : $p;
}

/* ───────────── État en base (tolérant à l'absence de la migration 71) ───────────── */
function totp_available(PDO $pdo): bool
{
    static $ok = null;
    if ($ok !== null) { return $ok; }
    try { g_query($pdo, 'SELECT totp_enabled, totp_last_step FROM users WHERE 1 = 0'); g_query($pdo, 'SELECT 1 FROM user_recovery_codes WHERE 1 = 0'); $ok = function_exists('openssl_encrypt'); }
    catch (Throwable $e) { $ok = false; }
    return $ok;
}
/** @return array{enabled:bool,pending:bool,enc:?string,last:int}|null */
function totp_row(PDO $pdo, int $uid): ?array
{
    if (!totp_available($pdo)) { return null; }
    $r = g_query($pdo, 'SELECT totp_enabled, totp_secret_enc, totp_last_step FROM users WHERE id = ?', [$uid])->fetch();
    if (!$r) { return null; }
    $en = filter_var($r['totp_enabled'], FILTER_VALIDATE_BOOLEAN);
    return ['enabled' => $en, 'pending' => !$en && !empty($r['totp_secret_enc']), 'enc' => $r['totp_secret_enc'] ?: null, 'last' => (int) ($r['totp_last_step'] ?? 0)];
}

/** La politique impose-t-elle la 2FA à cet utilisateur ? */
function totp_enforced_for(array $u): bool
{
    $mode = strtolower(trim(g_env('TOTP_ENFORCE', '')));
    if ($mode === '' || $mode === 'off') { return false; }
    if ($mode === 'all') { return true; }
    if (!empty($u['is_super'])) { return true; }
    if ($mode === 'sensitive') {
        foreach (TOTP_SENSITIVE_MODULES as $m) {
            foreach (['add', 'edit', 'delete'] as $a) { if (!empty($u['rights'][$m][$a])) { return true; } }
        }
    }
    return false;
}

/* ───────────── Codes de secours ───────────── */
/** Génère TOTP_RECOVERY_COUNT nouveaux codes (remplace les anciens). Retourne les codes EN CLAIR, à n'afficher qu'une fois. */
function totp_make_recovery(PDO $pdo, int $uid): array
{
    $codes = [];
    g_query($pdo, 'DELETE FROM user_recovery_codes WHERE user_id = ?', [$uid]);
    for ($i = 0; $i < TOTP_RECOVERY_COUNT; $i++) {
        $c = strtoupper(bin2hex(random_bytes(5)));       // 10 caractères hexadécimaux
        $codes[] = substr($c, 0, 5) . '-' . substr($c, 5);
        g_query($pdo, 'INSERT INTO user_recovery_codes (user_id, code_hash) VALUES (?,?)', [$uid, hash_hmac('sha256', str_replace('-', '', $c), totp_key())]);
    }
    return $codes;
}
function totp_use_recovery(PDO $pdo, int $uid, string $given): bool
{
    $g = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $given) ?? '');
    if (!preg_match('/^[0-9A-F]{10}$/', $g)) { return false; }
    $h = hash_hmac('sha256', $g, totp_key());
    $row = g_query($pdo, 'SELECT id FROM user_recovery_codes WHERE user_id = ? AND code_hash = ? AND used_at IS NULL', [$uid, $h])->fetch();
    if (!$row) { return false; }
    return g_query($pdo, 'UPDATE user_recovery_codes SET used_at = ? WHERE id = ? AND used_at IS NULL', [gmdate('Y-m-d H:i:s'), (int) $row['id']])->rowCount() === 1;   // usage unique, même en requêtes simultanées
}
function totp_recovery_left(PDO $pdo, int $uid): int
{
    return (int) g_query($pdo, 'SELECT COUNT(*) FROM user_recovery_codes WHERE user_id = ? AND used_at IS NULL', [$uid])->fetchColumn();
}

/**
 * Vérifie un code saisi à la connexion : TOTP d'abord, puis code de secours. Applique la limite d'essais par compte.
 * @return bool true si accepté. Lève g_fail(429) si trop d'essais.
 */
function totp_check_login(PDO $pdo, int $uid, string $given): bool
{
    $bucket = 'totp_u' . $uid;
    if (g_rate_count($bucket, 900, false) >= TOTP_MAX_FAILS) { header('Retry-After: 900'); g_security_log('totp_locked', 'u=' . $uid); g_fail(429, 'Trop d\'essais de code. Réessayez dans 15 minutes.'); }
    $r = totp_row($pdo, $uid);
    if (!$r || !$r['enabled']) { return true; }
    $step = totp_verify(totp_open($r['enc']), $given, $r['last']);
    if ($step !== null) {
        $n = g_query($pdo, 'UPDATE users SET totp_last_step = ? WHERE id = ? AND COALESCE(totp_last_step, 0) < ?', [$step, $uid, $step])->rowCount();
        if ($n === 1) { return true; }                    // sinon : même code utilisé en parallèle => refusé
    } elseif (totp_use_recovery($pdo, $uid, $given)) {
        g_security_log('totp_recovery_used', 'u=' . $uid);
        return true;
    }
    g_rate_count($bucket, 900, true);
    g_security_log('totp_fail', 'u=' . $uid);
    return false;
}

/**
 * Application de la politique TOTP_ENFORCE : un compte concerné qui n'a pas encore activé la 2FA peut se connecter,
 * mais ne peut QUE l'activer (ou se déconnecter) tant que ce n'est pas fait. Sans effet si la politique est vide ou si la migration 71 manque.
 */
function totp_enforce_gate(PDO $pdo, array $u): void
{
    if (!totp_enforced_for($u) || !empty($u['impersonator_id']) || !totp_available($pdo)) { return; }
    $r = totp_row($pdo, (int) $u['id']);
    if (!$r || $r['enabled']) { return; }
    $script = basename((string) ($_SERVER['SCRIPT_NAME'] ?? ''));
    $act = (string) ($_GET['a'] ?? '');
    if ($script === 'auth.php' && in_array($act, ['', 'me', 'login', 'logout', 'totp_status', 'totp_setup', 'totp_enable', 'change_password'], true)) { return; }
    g_security_log('totp_enroll_required', 'u=' . (int) $u['id']);
    g_json(403, ['ok' => false, 'totp_enroll_required' => true, 'error' => 'Votre profil exige la double authentification : activez-la pour continuer.']);
}
