<?php
declare(strict_types=1);

/**
 * GEGISS V1.71 — Paiements Mobile Money (M-Pesa, Orange Money, Airtel Money). Fichier HORS dossier web.
 *
 * Parcours : membre → initiate (push USSD chez l'opérateur) → webhook signé (momo_webhook.php) → solde de l'église crédité UNE fois
 *            → alerte trésorier → « Accuser réception » → notification + formulaire prérempli côté membre → déclaration validée
 *            → écritures au grand livre (finance_entries) → remerciement.
 * États : INITIATED → PENDING → PAID → ACKNOWLEDGED → COMPLETED   (FAILED | EXPIRED | CANCELLED en cas d'échec).
 *
 * Règles comptables :
 *  - le solde (finance_accounts) n'est crédité QU'À la confirmation de l'opérateur (état PAID), dans une transaction, ligne de paiement
 *    verrouillée (SELECT … FOR UPDATE) : un webhook rejoué ou simultané ne crédite jamais deux fois ;
 *  - l'écriture au grand livre (finance_entries) est passée à la déclaration finale du membre et NE touche PAS au solde (déjà crédité) ;
 *    elle est idempotente (legacy_id « momo:<id>:<nature> » unique) ;
 *  - montant et devise du webhook doivent correspondre exactement au paiement ; sinon : aucun crédit, alerte « écart ».
 *
 * Modes (MOMO_MODE) : off (défaut — module inactif) | sandbox (simulateur, interdit si APP_ENV=production) | live (opérateurs réels).
 * Les adaptateurs « live » ne sont PAS validés tant qu'ils n'ont pas tourné avec de vrais identifiants (voir docs/PAIEMENTS_MOBILE_MONEY_V1.71.md).
 */
require_once __DIR__ . '/userauth.php';
require_once __DIR__ . '/payintl.php';

const MOMO_OPERATORS = ['MPESA' => 'M-Pesa', 'ORANGE' => 'Orange Money', 'AIRTEL' => 'Airtel Money', 'MTN' => 'MTN Mobile Money', 'WAVE' => 'Wave', 'MOOV' => 'Moov Money', 'AGG' => 'Agrégateur de paiement'];
const MOMO_FINAL_OK  = ['PAID', 'ACKNOWLEDGED', 'COMPLETED'];

/* ───────────────────────────── Configuration ───────────────────────────── */

function momo_mode(): string
{
    if (g_env('GEGISS_PAY_ENABLED', '0') !== '1') { return 'off'; }   // GEGISS Pay DÉSACTIVÉ par défaut : mettre GEGISS_PAY_ENABLED=1 pour le réactiver
    $m = strtolower(g_env('MOMO_MODE', 'off'));
    if ($m === 'sandbox' && !in_array(strtolower(trim(g_env('APP_ENV', 'production'))), ['local', 'development', 'test'], true)) { return 'off'; }   // simulateur : environnements de développement/test UNIQUEMENT (liste blanche)
    return in_array($m, ['sandbox', 'live'], true) ? $m : 'off';
}

/** P-16 : plafond par paiement PAR DEVISE. MOMO_MAX_AMOUNT_<DEVISE> sinon MOMO_MAX_AMOUNT (défaut 5 000 000) ; USD et EUR plafonnés à 10 000 par défaut. */
function momo_max_for(string $cur): float
{
    $cur = strtoupper(trim($cur));
    $own = g_env('MOMO_MAX_AMOUNT_' . $cur);
    if ($own !== '' && is_numeric($own) && (float) $own > 0) { return (float) $own; }
    $g = (float) g_env('MOMO_MAX_AMOUNT', '5000000');
    return in_array($cur, ['USD', 'EUR'], true) ? min($g, 10000.0) : $g;
}

function momo_ttl(): int { return max(120, min(3600, (int) g_env('MOMO_TTL', '900'))); }

/** Opérateurs proposés : en sandbox tous ; en live ceux dont MOMO_<OP>_ENABLED=1. */
function momo_operators(): array
{
    $mode = momo_mode();
    if ($mode === 'off') { return []; }
    $out = [];
    foreach (array_merge(MOMO_OPERATORS, $GLOBALS['__pay_labels'] ?? []) as $code => $label) {
        if ($mode === 'sandbox' || g_env('MOMO_' . $code . '_ENABLED', '0') === '1') { $out[$code] = $label; }
    }
    return $out;
}

/* ───────────────────────────── Adaptateurs opérateurs ───────────────────────────── */

abstract class MomoProvider
{
    public function __construct(protected string $op) {}
    abstract public function code(): string;
    /** Lance la demande de paiement (push USSD). Retour : ['status' => 'PENDING'|'FAILED', 'provider_ref' => ?string, 'message' => string]. */
    abstract public function initiate(array $p): array;
    /** Interroge l'opérateur (serveur à serveur). Retour : ['status' => 'PAID'|'PENDING'|'FAILED', 'amount' => ?string, 'currency' => ?string] ou null si non disponible. */
    public function verify(array $p): ?array { return null; }
    /** Authentifie et décode un webhook. Retour : ['ok'=>bool, 'event_id'=>?string, 'client_ref'=>?string, 'provider_ref'=>?string, 'status'=>'PAID'|'FAILED'|'PENDING', 'amount'=>?string, 'currency'=>?string]. */
    abstract public function parseWebhook(string $raw, array $headers, array $query): array;
    public function mustVerify(): bool { return false; }
    /** Vérifications préalables accessibles chez l'opérateur (compte existant, joignable, plafonds, solde). Retour : ['ok'=>bool,'reason'=>?string]. Par défaut : aucune API disponible → ok (l'opérateur contrôlera au moment du PIN). */
    public function precheck(array $p): array { return ['ok' => true, 'reason' => null]; }

    protected function secret(): string { return g_env('MOMO_' . $this->op . '_WEBHOOK_SECRET'); }
    /** Jeton d'URL : preuve que l'URL de rappel est bien celle que GEGISS a communiquée à l'opérateur. */
    public static function urlToken(string $op, string $secret): string { return substr(hash_hmac('sha256', 'momo-wh|' . $op, $secret), 0, 32); }
    public function callbackUrl(): string
    {
        $base = rtrim(g_env('MOMO_PUBLIC_BASE'), '/');
        $s = $this->secret();
        return $base . '/api/momo_webhook.php?op=' . $this->op . ($s !== '' ? '&k=' . self::urlToken($this->op, $s) : '');
    }
    protected function sigOk(string $raw, array $headers, string $secret, string $header): bool
    {
        if ($secret === '') { return false; }
        $h = strtolower($header);
        $given = '';
        foreach ($headers as $k => $v) { if (strtolower((string) $k) === $h) { $given = trim((string) $v); } }
        $given = preg_replace('/^sha256=/i', '', $given) ?? '';
        return $given !== '' && hash_equals(hash_hmac('sha256', $raw, $secret), strtolower($given));
    }
    protected function tokenOk(array $query, string $secret): bool
    {
        return $secret !== '' && isset($query['k']) && hash_equals(self::urlToken($this->op, $secret), (string) $query['k']);
    }
}

/** Simulateur : aucun appel réseau. Webhooks signés HMAC-SHA256(secret, timestamp . '.' . corps). Sert aux tests et à la démonstration. */
final class MomoSandbox extends MomoProvider
{
    public function code(): string { return 'sandbox'; }
    /** Numéros de test du simulateur : …0001 compte introuvable, …0002 compte indisponible, …0003 solde insuffisant (détecté dès la vérification). */
    public function precheck(array $p): array
    {
        $t = substr((string) $p['phone'], -4);
        if ($t === '0001') { return ['ok' => false, 'reason' => 'Compte Mobile Money introuvable chez l\'opérateur (test).']; }
        if ($t === '0002') { return ['ok' => false, 'reason' => 'Compte Mobile Money indisponible ou restreint (test).']; }
        if ($t === '0003') { return ['ok' => false, 'reason' => 'Solde insuffisant pour ce paiement (test).']; }
        return ['ok' => true, 'reason' => null];
    }
    public function initiate(array $p): array { return ['status' => 'PENDING', 'provider_ref' => 'SBX-' . bin2hex(random_bytes(6)), 'message' => 'Simulateur : confirmez sur le téléphone fictif.']; }
    public function parseWebhook(string $raw, array $headers, array $query): array
    {
        $secret = g_env('MOMO_SANDBOX_SECRET');
        $ts = 0; $sig = '';
        foreach ($headers as $k => $v) {
            $l = strtolower((string) $k);
            if ($l === 'x-momo-timestamp') { $ts = (int) $v; }
            if ($l === 'x-momo-signature')  { $sig = preg_replace('/^sha256=/i', '', trim((string) $v)) ?? ''; }
        }
        $ok = $secret !== '' && $ts > 0 && abs(time() - $ts) <= 300 && $sig !== '' && hash_equals(hash_hmac('sha256', $ts . '.' . $raw, $secret), strtolower($sig));
        $j = json_decode($raw, true);
        $j = is_array($j) ? $j : [];
        return ['ok' => $ok, 'event_id' => isset($j['event_id']) ? (string) $j['event_id'] : null, 'client_ref' => isset($j['reference']) ? (string) $j['reference'] : null,
                'provider_ref' => isset($j['provider_ref']) ? (string) $j['provider_ref'] : null, 'status' => in_array($s0 = strtoupper((string) ($j['status'] ?? 'PENDING')), ['PAID', 'FAILED', 'PENDING'], true) ? $s0 : 'PENDING',
                'amount' => isset($j['amount']) ? number_format((float) $j['amount'], 2, '.', '') : null, 'currency' => isset($j['currency']) ? strtoupper((string) $j['currency']) : null,
                'fee' => isset($j['fee']) && is_numeric($j['fee']) && (float) $j['fee'] >= 0 ? number_format((float) $j['fee'], 2, '.', '') : null];
    }
    /** Fabrique un webhook signé tel que l'enverrait un opérateur (utilisé par le bouton « simuler » et par les tests). */
    public static function signedWebhook(array $payload): array
    {
        $raw = json_encode($payload, JSON_UNESCAPED_UNICODE);
        $ts = time();
        return ['raw' => $raw, 'headers' => ['X-Momo-Timestamp' => (string) $ts, 'X-Momo-Signature' => 'sha256=' . hash_hmac('sha256', $ts . '.' . $raw, g_env('MOMO_SANDBOX_SECRET'))]];
    }
}

/**
 * Adaptateur HTTP générique piloté par la configuration (.env) : M-Pesa et Orange Money (les contrats exacts dépendent du pays et du contrat
 * marchand ou de l'agrégateur : URL, corps et champs se règlent dans .env, sans modifier le code). Airtel en dérive avec ses valeurs par défaut.
 * Sécurité : HTTPS obligatoire (sauf MOMO_ALLOW_HTTP=1 hors production, pour les tests sur serveur factice) ; vérification TLS jamais désactivée.
 */
class MomoGateway extends MomoProvider
{
    public function code(): string { return 'live'; }
    protected function cfg(string $k, string $def = ''): string { return g_env('MOMO_' . $this->op . '_' . $k, $def); }
    public function mustVerify(): bool { return $this->cfg('STATUS_URL') !== '' && g_env('MOMO_VERIFY', '1') === '1'; }

    protected function dig(array $a, string $path): mixed
    {
        foreach (explode('.', $path) as $k) { if (!is_array($a) || !array_key_exists($k, $a)) { return null; } $a = $a[$k]; }
        return $a;
    }
    protected function http(string $method, string $url, array $headers, ?string $body): array
    {
        $okHttp = g_env('MOMO_ALLOW_HTTP', '0') === '1' && g_env('APP_ENV', 'production') !== 'production';
        if (!preg_match('#^https://#i', $url) && !($okHttp && preg_match('#^http://#i', $url))) { throw new RuntimeException('URL opérateur non HTTPS refusée.'); }
        $ch = curl_init($url);
        curl_setopt_array($ch, [CURLOPT_CUSTOMREQUEST => $method, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20, CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_HTTPHEADER => $headers, CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2, CURLOPT_FOLLOWLOCATION => false]);
        if ($body !== null) { curl_setopt($ch, CURLOPT_POSTFIELDS, $body); }
        $out = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        if ($out === false) { throw new RuntimeException('Appel opérateur impossible : ' . $err); }
        $j = json_decode((string) $out, true);
        return [$code, is_array($j) ? $j : []];
    }
    protected function authHeaders(): array
    {
        $url = $this->cfg('AUTH_URL');
        if ($url !== '') {
            $cache = sys_get_temp_dir() . '/gegiss_momo_tok_' . hash('sha256', $this->op . $this->cfg('CLIENT_ID'));
            if (is_file($cache) && filemtime($cache) > time() && ($c = json_decode((string) file_get_contents($cache), true)) && !empty($c['t'])) { return ['Authorization: Bearer ' . $c['t']]; }
            [$st, $j] = $this->http('POST', $url, ['Content-Type: application/json', 'Accept: */*'],
                json_encode(['client_id' => $this->cfg('CLIENT_ID'), 'client_secret' => $this->cfg('CLIENT_SECRET'), 'grant_type' => 'client_credentials']));
            $tok = (string) ($this->dig($j, $this->cfg('TOKEN_FIELD', 'access_token')) ?? '');
            if ($st >= 300 || $tok === '') { throw new RuntimeException('Authentification opérateur refusée (HTTP ' . $st . ').'); }
            $ttl = (int) ($this->dig($j, 'expires_in') ?? 300);
            $um = umask(0077);                       // P-13 : fichier créé directement en 0600 (pas de fenêtre de lecture)
            @file_put_contents($cache, json_encode(['t' => $tok]));
            umask($um);
            @chmod($cache, 0600);
            @touch($cache, time() + max(30, $ttl - 30));
            return ['Authorization: Bearer ' . $tok];
        }
        $key = $this->cfg('API_KEY');
        return $key !== '' ? ['Authorization: Bearer ' . $key] : [];
    }
    protected function extraHeaders(array $p): array { return []; }
    protected function body(array $p): string
    {
        $tpl = $this->cfg('INIT_BODY', '{"reference":"{ref}","amount":"{amount}","currency":"{currency}","phone":"{phone}","description":"{label}","callback_url":"{callback}"}');
        $rep = ['{ref}' => $p['client_ref'], '{amount}' => $p['amount'], '{currency}' => $p['currency'], '{phone}' => $p['phone'], '{label}' => mb_substr((string) ($p['label'] ?? 'Gegiss'), 0, 60), '{callback}' => $this->callbackUrl()];
        // chaque valeur est insérée en JSON échappé : aucune injection possible par le libellé
        $j = $tpl;
        foreach ($rep as $k => $v) { $j = str_replace($k, substr((string) json_encode((string) $v, JSON_UNESCAPED_UNICODE), 1, -1), $j); }
        return $j;
    }
    protected function mapStatus(?string $s): string
    {
        $s = strtoupper(trim((string) $s));
        $ok = array_map('trim', explode(',', strtoupper($this->cfg('OK_VALUES', 'SUCCESS,SUCCESSFUL,COMPLETED,PAID,TS'))));
        $ko = array_map('trim', explode(',', strtoupper($this->cfg('FAIL_VALUES', 'FAILED,FAILURE,REJECTED,CANCELLED,EXPIRED,TF,TE'))));
        return in_array($s, $ok, true) ? 'PAID' : (in_array($s, $ko, true) ? 'FAILED' : 'PENDING');
    }
    public function initiate(array $p): array
    {
        $url = $this->cfg('INIT_URL');
        if ($url === '') { return ['status' => 'FAILED', 'provider_ref' => null, 'message' => 'Opérateur non configuré (MOMO_' . $this->op . '_INIT_URL).']; }
        [$st, $j] = $this->http('POST', $url, array_merge(['Content-Type: application/json', 'Accept: application/json'], $this->authHeaders(), $this->extraHeaders($p)), $this->body($p));
        $ref = $this->dig($j, $this->cfg('REF_FIELD', 'reference'));
        $status = $this->dig($j, $this->cfg('STATUS_FIELD', 'status'));
        if ($st >= 400) { return ['status' => 'FAILED', 'provider_ref' => null, 'message' => 'Demande refusée par l\'opérateur (HTTP ' . $st . ').']; }
        $m = $this->mapStatus(is_scalar($status) ? (string) $status : '');
        return ['status' => $m === 'FAILED' ? 'FAILED' : 'PENDING', 'provider_ref' => is_scalar($ref) && (string) $ref !== '' ? mb_substr((string) $ref, 0, 100) : null, 'message' => 'Demande envoyée : validez sur votre téléphone.'];
    }
    public function verify(array $p): ?array
    {
        $tpl = $this->cfg('STATUS_URL');
        if ($tpl === '') { return null; }
        $url = str_replace(['{ref}', '{provider_ref}'], [rawurlencode((string) $p['client_ref']), rawurlencode((string) ($p['provider_ref'] ?? ''))], $tpl);
        [$st, $j] = $this->http('GET', $url, array_merge(['Accept: application/json'], $this->authHeaders(), $this->extraHeaders($p)), null);
        if ($st >= 400) { return null; }
        $s = $this->dig($j, $this->cfg('STATUS_FIELD_CHECK', $this->cfg('STATUS_FIELD', 'status')));
        $a = $this->dig($j, $this->cfg('AMOUNT_FIELD_CHECK', 'amount'));
        $c = $this->dig($j, $this->cfg('CURRENCY_FIELD_CHECK', 'currency'));
        return ['status' => $this->mapStatus(is_scalar($s) ? (string) $s : ''), 'amount' => is_numeric($a) ? number_format((float) $a, 2, '.', '') : null, 'currency' => is_string($c) ? strtoupper($c) : null];
    }
    public function parseWebhook(string $raw, array $headers, array $query): array
    {
        $secret = $this->secret();
        /* MOMO_WH_REQUIRE_SIG (défaut 1, SÛR) : la signature HMAC du corps est OBLIGATOIRE ; le jeton d'URL seul ne suffit pas (il ne prouve pas l'intégrité du message).
           Mettre 0 UNIQUEMENT si l'opérateur ne signe pas ses rappels et que vous acceptez ce risque (documenté dans la checklist). */
        $needSig = g_env('MOMO_WH_REQUIRE_SIG', '1') === '1';
        $ok = $this->sigOk($raw, $headers, $secret, $this->cfg('WH_SIG_HEADER', 'X-Signature')) || (!$needSig && $this->tokenOk($query, $secret));
        $j = json_decode($raw, true);
        $j = is_array($j) ? $j : [];
        $g = fn (string $k, string $d) => $this->dig($j, $this->cfg($k, $d));
        $amount = $g('WH_AMOUNT_FIELD', 'amount');
        $cur = $g('WH_CURRENCY_FIELD', 'currency');
        $ev = $g('WH_EVENT_FIELD', 'event_id');
        $ref = $g('WH_REF_FIELD', 'reference');
        $pr = $g('WH_PROVIDER_REF_FIELD', 'provider_ref');
        return ['ok' => $ok, 'event_id' => is_scalar($ev) ? mb_substr((string) $ev, 0, 100) : null, 'client_ref' => is_scalar($ref) ? (string) $ref : null, 'provider_ref' => is_scalar($pr) ? mb_substr((string) $pr, 0, 100) : null,
                'status' => $this->mapStatus(is_scalar($g('WH_STATUS_FIELD', 'status')) ? (string) $g('WH_STATUS_FIELD', 'status') : ''), 'amount' => is_numeric($amount) ? number_format((float) $amount, 2, '.', '') : null, 'currency' => is_string($cur) ? strtoupper($cur) : null];
    }
}

/** Airtel Money (API marchands « collection ») : valeurs par défaut d'après la documentation publique d'Airtel Africa — À VALIDER avec vos identifiants. */
final class MomoAirtel extends MomoGateway
{
    protected function cfg(string $k, string $def = ''): string
    {
        static $D = null;
        $D ??= [
            'AUTH_URL' => rtrim(g_env('MOMO_AIRTEL_BASE_URL'), '/') . '/auth/oauth2/token',
            'INIT_URL' => rtrim(g_env('MOMO_AIRTEL_BASE_URL'), '/') . '/merchant/v1/payments/',
            'STATUS_URL' => rtrim(g_env('MOMO_AIRTEL_BASE_URL'), '/') . '/standard/v1/payments/{ref}',
            'REF_FIELD' => 'data.transaction.id', 'STATUS_FIELD' => 'data.transaction.status', 'STATUS_FIELD_CHECK' => 'data.transaction.status',
            'OK_VALUES' => 'TS,SUCCESS', 'FAIL_VALUES' => 'TF,TE,FAILED,EXPIRED',
            'WH_REF_FIELD' => 'transaction.id', 'WH_STATUS_FIELD' => 'transaction.status_code', 'WH_EVENT_FIELD' => 'transaction.airtel_money_id',
            'WH_PROVIDER_REF_FIELD' => 'transaction.airtel_money_id', 'WH_AMOUNT_FIELD' => 'transaction.amount', 'WH_CURRENCY_FIELD' => 'transaction.currency',
        ];
        $v = g_env('MOMO_AIRTEL_' . $k);
        if ($v !== '') { return $v; }
        return (g_env('MOMO_AIRTEL_BASE_URL') !== '' ? ($D[$k] ?? $def) : $def);
    }
    protected function extraHeaders(array $p): array { return ['X-Country: ' . $this->cfg('COUNTRY', 'CD'), 'X-Currency: ' . $p['currency']]; }
    protected function body(array $p): string
    {
        $c = $this->cfg('COUNTRY', 'CD');
        return json_encode(['reference' => mb_substr((string) ($p['label'] ?? 'Gegiss'), 0, 60), 'subscriber' => ['country' => $c, 'currency' => $p['currency'], 'msisdn' => preg_replace('/^243/', '', (string) $p['phone'])],
            'transaction' => ['amount' => (float) $p['amount'], 'country' => $c, 'currency' => $p['currency'], 'id' => $p['client_ref']]], JSON_UNESCAPED_UNICODE);
    }
}

function momo_provider(string $op): MomoProvider
{
    if (!preg_match('/^[A-Z0-9_]{2,10}$/', $op)) { throw new InvalidArgumentException('Opérateur inconnu.'); }
    if (momo_mode() === 'sandbox') { return new MomoSandbox($op); }
    return $op === 'AIRTEL' ? new MomoAirtel($op) : new MomoGateway($op);
}

/* ───────────────────────────── Outils ───────────────────────────── */

/** Numéro normalisé au format international sans « + » (RDC par défaut : 0xxxxxxxxx → 243xxxxxxxxx). */
function momo_phone(string $raw): string
{
    $d = preg_replace('/\D+/', '', $raw) ?? '';
    if (str_starts_with($d, '00')) { $d = substr($d, 2); }
    if (strlen($d) === 10 && $d[0] === '0') { $d = '243' . substr($d, 1); }
    elseif (strlen($d) === 9) { $d = '243' . $d; }
    if (!preg_match('/^\d{11,15}$/', $d)) { g_fail(422, 'Numéro de téléphone invalide (ex. 0812345678 ou +243812345678).'); }
    return $d;
}
/** P-11 : journaux — les suites de 9 chiffres ou plus (numéros de téléphone) sont masquées avant stockage. */
function momo_redact(string $s): string
{
    return (string) preg_replace_callback('/\+?\d[\d .\-]{7,}\d/', static function (array $m): string {
        $d = preg_replace('/\D+/', '', $m[0]) ?? '';
        return strlen($d) >= 9 ? substr($d, 0, 3) . str_repeat('*', strlen($d) - 5) . substr($d, -2) : $m[0];
    }, $s);
}
function momo_mask(string $phone): string { if (str_contains($phone, '•')) { return $phone; } return strlen($phone) > 6 ? substr($phone, 0, 5) . str_repeat('•', strlen($phone) - 8) . substr($phone, -3) : '•••'; }
function momo_cents(string $a): int { return (int) round(((float) $a) * 100); }
function momo_money(mixed $v, string $f, bool $allowZero = false): string
{
    if ($v === null || $v === '') { return '0.00'; }
    if (is_string($v)) { $v = str_replace(',', '.', trim($v)); }
    if (!is_numeric($v) || (float) $v < 0 || (float) $v > 99999999 || abs(round((float) $v, 2) - (float) $v) > 1e-9) { g_fail(422, "Montant « $f » invalide (positif, 2 décimales maximum)."); }
    return number_format((float) $v, 2, '.', '');
}
function momo_new_ref(int $church): string { return 'GMM' . $church . '-' . strtoupper(bin2hex(random_bytes(7))); }
function momo_church_of_ref(string $ref): ?int { return preg_match('/^GMM(\d{1,12})-[0-9A-F]{14}$/', $ref, $m) ? (int) $m[1] : null; }
function momo_scope_church(PDO $pdo, int $churchId): void
{
    if (g_is_pg($pdo)) {
        g_query($pdo, "SELECT set_config('app.user_id', '', false), set_config('app.ip', ?, false), set_config('app.scope', 'church', false), set_config('app.church_id', ?, false)", [g_client_ip(), (string) $churchId]);
    }
}
function momo_label(string $op): string { return MOMO_OPERATORS[$op] ?? ($GLOBALS['__pay_labels'][$op] ?? $op); }

function momo_notify_member(PDO $pdo, array $p, string $type, string $title, string $message): void
{
    g_query($pdo, 'INSERT INTO member_notifications (member_id, church_id, source, type, title, message, detail) VALUES (?,?,?,?,?,?,?)',
        [(int) $p['member_id'], (int) $p['church_id'], 'momo', $type, mb_substr($title, 0, 200), $message, json_encode(['payment_id' => (int) $p['id'], 'client_ref' => $p['client_ref']])]);
}
function momo_notify_church(PDO $pdo, array $p, string $title, string $message, string $kind): void
{
    g_query($pdo, 'INSERT INTO church_notifications (church_id, title, message, extra) VALUES (?,?,?,?)',
        [(int) $p['church_id'], mb_substr($title, 0, 200), $message, json_encode(['source' => 'momo', 'kind' => $kind, 'payment_id' => (int) $p['id']])]);
}
function momo_money_fmt(string $a, string $cur): string { return rtrim(rtrim($a, '0'), '.') . ' ' . $cur; }

/** Vue publique d'un paiement (aucun champ technique sensible). */
function momo_view(array $p, bool $staff = false): array
{
    $v = ['id' => (int) $p['id'], 'status' => $p['status'], 'operator' => $p['operator'], 'operator_label' => momo_label((string) $p['operator']), 'currency' => trim((string) $p['currency']),
        'amount' => $p['amount'], 'amount_dime' => $p['amount_dime'], 'amount_offrande' => $p['amount_offrande'], 'label' => $p['label'], 'reference' => $p['client_ref'],
        'amount_other' => $p['amount_other'] ?? '0.00', 'other_category' => $p['other_category'] ?? null, 'fee' => $p['fee'] ?? '0.00', 'receipt_no' => $p['receipt_no'] ?? null,
        'created_at' => $p['created_at'], 'paid_at' => $p['paid_at'], 'ack_at' => $p['ack_at'], 'completed_at' => $p['completed_at'], 'failure_reason' => $p['failure_reason'], 'phone' => momo_mask((string) $p['phone'])];
    if ($staff) { $v['member'] = $p['full_name'] ?? null; $v['member_id'] = (int) $p['member_id']; }
    return $v;
}

/* ───────────────────────────── Parcours membre ───────────────────────────── */

/** Marque EXPIRÉ les demandes restées sans réponse (un webhook tardif peut encore les créditer). */
function momo_sweep(PDO $pdo, int $churchId): void
{
    $lim = gmdate('Y-m-d H:i:s', time() - momo_ttl());
    g_query($pdo, "UPDATE momo_payments SET status = 'EXPIRED', failure_reason = 'Délai dépassé sans confirmation.' WHERE church_id = ? AND status IN ('INITIATED','PENDING') AND created_at < ?", [$churchId, $lim]);
}

function momo_initiate(PDO $pdo, array $member, array $in): array
{
    $mode = momo_mode();
    if ($mode === 'off') { g_fail(503, 'Le paiement Mobile Money n\'est pas activé pour cette installation.'); }
    $mid = (int) $member['id']; $cid = (int) $member['church_id'];
    if (in_array(mb_strtolower(trim((string) ($member['status'] ?? ''))), ['décédé', 'decede', 'décédée', 'radié', 'radie', 'exclu', 'suspendu', 'transféré', 'transfere'], true)) { g_fail(403, 'Votre compte n\'est pas autorisé à effectuer des paiements.'); }
    $cur = strtoupper(trim((string) ($in['currency'] ?? '')));
    pay_all_ops($pdo);
    $cty = pay_country_of_church($pdo, $cid);      // pays de l'église (GEGISS PAY international) ; null = comportement historique
    if ($cty && !empty($cty['inactive'])) { g_fail(503, 'GEGISS PAY n\'est pas encore activé pour votre pays (' . $cty['name'] . ').'); }
    $curOk = $cty ? pay_country_currencies($cty) : GEGISS_CURRENCIES;
    if (!in_array($cur, $curOk, true)) { g_fail(422, 'Devise invalide (' . implode(', ', $curOk) . ').'); }
    $dime = momo_money($in['dime'] ?? 0, 'dîme', true);
    $off = momo_money($in['offrande'] ?? 0, 'offrande', true);
    $other = momo_money($in['other'] ?? 0, 'autre paiement', true);
    $ocat = null;
    if ((float) $other > 0) { $ocat = momo_category_label($pdo, $cid, (string) ($in['other_category'] ?? '')); }
    $total = number_format((float) $dime + (float) $off + (float) $other, 2, '.', '');
    if ((float) $total <= 0) { g_fail(422, 'Indiquez au moins un montant à payer.'); }
    $max = momo_max_for($cur);
    if ((float) $total > $max) { g_fail(422, 'Montant trop élevé pour un paiement en ligne (maximum ' . rtrim(rtrim(number_format($max, 2, '.', ''), '0'), '.') . ' ' . $cur . ').'); }
    $local = $cty && $cur === strtoupper(trim((string) $cty['currency']));      // P-16c : plafonds/minimums du pays exprimés dans SA devise : jamais comparés tels quels à une autre devise
    if ($local && (float) $total > (float) $cty['amount_max']) { g_fail(422, 'Montant supérieur au plafond autorisé dans votre pays (' . $cty['amount_max'] . ' ' . $cty['currency'] . ').'); }
    if ($local && (float) $total < (float) $cty['amount_min']) { g_fail(422, 'Montant inférieur au minimum autorisé dans votre pays (' . $cty['amount_min'] . ' ' . $cty['currency'] . ').'); }
    // numéro : portefeuille enregistré du membre (de préférence) ou numéro saisi
    $walletId = null;
    if (!empty($in['wallet_id'])) {
        $w = g_query($pdo, 'SELECT * FROM momo_wallets WHERE id = ? AND member_id = ? AND church_id = ?', [(int) $in['wallet_id'], $mid, $cid])->fetch();
        if (!$w) { g_fail(404, 'Numéro Mobile Money introuvable dans votre profil.'); }
        $phone = momo_dec((string) $w['phone_enc']);
        $op = (string) $w['operator'];
        $walletId = (int) $w['id'];
    } else {
        $op = strtoupper((string) ($in['operator'] ?? ''));
        $phone = $cty ? pay_phone((string) ($in['phone'] ?? ''), $cty) : momo_phone((string) ($in['phone'] ?? ''));
    }
    if (!isset(momo_operators()[$op])) { g_fail(422, 'Opérateur indisponible.'); }
    if ($cty) {
        $cops = pay_country_ops($pdo, (string) $cty['code']);
        if (!isset($cops[$op])) { g_fail(422, 'Cet opérateur n\'est pas disponible dans votre pays.'); }
        if (!pay_prefix_ok($cops[$op], $phone, $cty)) { g_fail(422, 'Ce numéro ne correspond pas à l\'opérateur ' . momo_label($op) . '.'); }
        [$lmin, $lmax] = pay_limits($cops[$op], $cty);
        if ($local && ((float) $total < $lmin || ($lmax > 0 && (float) $total > $lmax))) { g_fail(422, 'Montant hors limites pour ' . momo_label($op) . ' (' . $lmin . ' – ' . $lmax . ' ' . $cty['currency'] . ').'); }
    } elseif (!momo_prefix_ok($op, $phone)) { g_fail(422, 'Ce numéro ne correspond pas à l\'opérateur ' . momo_label($op) . '.'); }
    $key = (string) ($in['idempotency_key'] ?? '');
    if (!preg_match('/^[A-Za-z0-9_-]{8,64}$/', $key)) { g_fail(422, 'Clé d\'idempotence invalide.'); }
    $label = trim((string) ($in['label'] ?? ''));
    if ($label === '') { $label = implode(' + ', array_filter([(float) $dime > 0 ? 'Dîme' : '', (float) $off > 0 ? 'Offrande' : '', $ocat])); }
    $label = mb_substr($label, 0, 120);
    if (g_rate_count('momo_init_' . $mid, 600, false) >= 8) { header('Retry-After: 600'); g_fail(429, 'Trop de demandes de paiement. Réessayez dans quelques minutes.'); }
    $ex = g_query($pdo, 'SELECT * FROM momo_payments WHERE member_id = ? AND idempotency_key = ?', [$mid, $key])->fetch();
    if ($ex) { return ['payment' => momo_view($ex), 'duplicate' => true]; }          // même demande rejouée : pas de second débit
    // P-04 : un paiement identique (même membre, opérateur, devise, montant) déjà en attente de confirmation = double paiement probable
    $win = max(30, min(900, (int) g_env('MOMO_DUP_WINDOW', '120')));
    $dupe = g_query($pdo, "SELECT id FROM momo_payments WHERE member_id = ? AND operator = ? AND currency = ? AND amount = CAST(? AS DECIMAL(16,2)) AND status IN ('INITIATED','PENDING') AND created_at > ? LIMIT 1",
        [$mid, $op, $cur, $total, gmdate('Y-m-d H:i:s', time() - $win)])->fetchColumn();
    if ($dupe) { g_security_log('momo_double_payment_blocked', 'm=' . $mid); g_fail(409, 'Un paiement identique est déjà en attente de confirmation sur votre téléphone. Validez-le ou annulez-le avant d\'en lancer un autre.'); }
    // P-16b : plafond cumulé sur 24 h par membre et par devise (MOMO_DAILY_MEMBER_MAX, 0 = désactivé)
    $dayMax = (float) g_env('MOMO_DAILY_MEMBER_MAX', '0');
    if ($dayMax > 0) {
        $day = (float) g_query($pdo, "SELECT COALESCE(SUM(amount),0) FROM momo_payments WHERE member_id = ? AND currency = ? AND status NOT IN ('FAILED','EXPIRED','CANCELLED') AND created_at > ?", [$mid, $cur, gmdate('Y-m-d H:i:s', time() - 86400)])->fetchColumn();
        if ($day + (float) $total > $dayMax) { g_security_log('momo_daily_cap', 'm=' . $mid); g_fail(422, 'Plafond quotidien de paiement atteint. Réessayez demain ou contactez le trésorier.'); }
    }
    $ref = momo_new_ref($cid);
    $prov = momo_provider($op);
    // vérifications préalables chez l'opérateur (si son API les propose) : le paiement n'est pas lancé si elles échouent
    try { $chk = $prov->precheck(['phone' => $phone, 'amount' => $total, 'currency' => $cur]); }
    catch (Throwable $e) { error_log('[GEGISS momo] precheck ' . $op . ' : ' . $e->getMessage()); $chk = ['ok' => true, 'reason' => null]; }
    if (empty($chk['ok'])) { g_security_log('momo_precheck_refused', $op); g_fail(422, (string) ($chk['reason'] ?: 'Vérification du compte Mobile Money refusée.')); }
    g_rate_count('momo_init_' . $mid, 600, true);
    try {
        g_query($pdo, "INSERT INTO momo_payments (church_id, member_id, operator, provider, phone, currency, amount, amount_dime, amount_offrande, amount_other, other_category, wallet_id, label, status, client_ref, idempotency_key)
                       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?, 'INITIATED', ?, ?)", [$cid, $mid, $op, $prov->code(), momo_mask($phone), $cur, $total, $dime, $off, $other, $ocat, $walletId, $label, $ref, $key]);
    } catch (PDOException $e) {
        // deux requêtes identiques simultanées : la contrainte unique (membre, clé) départage ; la perdante renvoie la demande gagnante
        $ex = g_query($pdo, 'SELECT * FROM momo_payments WHERE member_id = ? AND idempotency_key = ?', [$mid, $key])->fetch();
        if ($ex) { return ['payment' => momo_view($ex), 'duplicate' => true]; }
        throw $e;
    }
    $id = g_insert_id($pdo, 'momo_payments');
    if ($cty) { try { g_query($pdo, 'UPDATE momo_payments SET country = ? WHERE id = ?', [(string) $cty['code'], $id]); } catch (Throwable $e) { error_log('[GEGISS pay] country : ' . $e->getMessage()); } }
    try {
        $r = $prov->initiate(['client_ref' => $ref, 'amount' => $total, 'currency' => $cur, 'phone' => $phone, 'label' => $label . ' — ' . $member['full_name']]);
    } catch (Throwable $e) {
        error_log('[GEGISS momo] initiate ' . $op . ' : ' . $e->getMessage());
        $r = ['status' => 'FAILED', 'provider_ref' => null, 'message' => 'Service de l\'opérateur indisponible. Réessayez plus tard.'];
    }
    if ($r['status'] === 'FAILED') {
        g_query($pdo, "UPDATE momo_payments SET status = 'FAILED', failure_reason = ? WHERE id = ? AND status = 'INITIATED'", [mb_substr((string) $r['message'], 0, 250), $id]);
    } else {
        g_query($pdo, "UPDATE momo_payments SET status = 'PENDING', provider_ref = ? WHERE id = ? AND status = 'INITIATED'", [$r['provider_ref'], $id]);
    }
    $p = g_query($pdo, 'SELECT * FROM momo_payments WHERE id = ?', [$id])->fetch();
    return ['payment' => momo_view($p), 'message' => $r['message']];
}

/* ───────────────────────────── Webhook / confirmation opérateur ───────────────────────────── */

/**
 * Applique un événement opérateur déjà authentifié. Idempotent et sûr en concurrence.
 * Retour : ['outcome' => PAID|FAILED|ALREADY|DUPLICATE|MISMATCH|IGNORED|UNKNOWN].
 */
function momo_apply_event(PDO $pdo, string $provider, array $ev, string $raw, ?array $verified = null, ?string $op = null): array
{
    $ref = (string) ($ev['client_ref'] ?? '');
    $cid = momo_church_of_ref($ref);
    if ($cid === null) { g_security_log('momo_unknown_ref'); return ['outcome' => 'UNKNOWN']; }
    momo_scope_church($pdo, $cid);
    $evId = $ev['event_id'] !== null && $ev['event_id'] !== '' ? (string) $ev['event_id'] : 'h:' . hash('sha256', $raw);
    // P-01 : la clé de déduplication distingue l'opérateur ET le statut : un rappel « en attente » ne bloque plus le rappel « payé » qui porte le même identifiant (Airtel), et deux opérateurs ne se bloquent plus entre eux
    $evId = mb_substr(strtoupper((string) ($op ?? '')) . ':' . $evId . ':' . ($verified['status'] ?? $ev['status']), 0, 100);
    return g_tx($pdo, function () use ($pdo, $provider, $ev, $raw, $ref, $cid, $evId, $verified, $op) {
        $p = g_query($pdo, 'SELECT * FROM momo_payments WHERE client_ref = ? AND church_id = ? FOR UPDATE', [$ref, $cid])->fetch();
        if (!$p) { return ['outcome' => 'UNKNOWN']; }
        // P-06 : un événement authentifié pour l'opérateur X ne peut jamais confirmer un paiement lancé chez l'opérateur Y
        if ($op !== null && strtoupper((string) $p['operator']) !== strtoupper($op)) { g_security_log('momo_operator_mismatch', $op . '/' . $p['operator']); return ['outcome' => 'OPERATOR_MISMATCH']; }
        $evSql = g_is_pg($pdo) ? 'INSERT INTO momo_events (church_id, payment_id, provider, event_id, signature_ok, outcome, payload) VALUES (?,?,?,?,TRUE,?,?) ON CONFLICT DO NOTHING'
                               : 'INSERT IGNORE INTO momo_events (church_id, payment_id, provider, event_id, signature_ok, outcome, payload) VALUES (?,?,?,?,1,?,?)';
        $log = function (string $outcome) use ($pdo, $evSql, $cid, $p, $provider, $evId, $raw): bool {
            $st = g_query($pdo, $evSql, [$cid, (int) $p['id'], $provider, $evId, $outcome, mb_substr(momo_redact($raw), 0, 4000)]);
            return $st->rowCount() > 0;
        };
        // 1. contrôle montant + devise (donnée de l'opérateur, jamais celle du navigateur)
        $amt = $verified['amount'] ?? $ev['amount'];
        $cur = $verified['currency'] ?? $ev['currency'];
        $status = $verified['status'] ?? $ev['status'];
        if ($status === 'PAID' && ($amt === null || $cur === null || momo_cents((string) $amt) !== momo_cents((string) $p['amount']) || strtoupper((string) $cur) !== strtoupper(trim((string) $p['currency'])))) {
            if (!$log('MISMATCH')) { return ['outcome' => 'DUPLICATE']; }
            if (in_array($p['status'], ['INITIATED', 'PENDING', 'EXPIRED'], true)) {
                g_query($pdo, "UPDATE momo_payments SET status = 'REVIEW', failure_reason = 'Montant ou devise confirmés différents de la demande : vérification manuelle.' WHERE id = ?", [(int) $p['id']]);
            }
            momo_notify_church($pdo, $p, '⚠️ Écart de paiement Mobile Money', 'Montant ou devise reçus différents de la demande ' . $ref . ' : aucun crédit appliqué, vérification manuelle nécessaire.', 'mismatch');
            return ['outcome' => 'MISMATCH'];
        }
        if ($status === 'PENDING') { return ['outcome' => $log('IGNORED') ? 'IGNORED' : 'DUPLICATE']; }
        if ($status === 'FAILED') {
            if (!$log('FAILED')) { return ['outcome' => 'DUPLICATE']; }
            if (in_array($p['status'], ['INITIATED', 'PENDING', 'EXPIRED'], true)) {
                g_query($pdo, "UPDATE momo_payments SET status = 'FAILED', failure_reason = 'Paiement refusé ou annulé chez l''opérateur.' WHERE id = ?", [(int) $p['id']]);
                momo_notify_member($pdo, $p, 'momo_failed', 'Paiement non abouti', 'Votre paiement de ' . momo_money_fmt((string) $p['amount'], trim((string) $p['currency'])) . ' via ' . momo_label((string) $p['operator']) . ' n\'a pas abouti. Aucun montant n\'a été enregistré.');
                return ['outcome' => 'FAILED'];
            }
            return ['outcome' => 'IGNORED'];       // échec tardif sur un paiement déjà confirmé : jamais de retour arrière automatique
        }
        // 2. PAID
        if (in_array($p['status'], MOMO_FINAL_OK, true)) { $log('ALREADY'); return ['outcome' => 'ALREADY']; }
        if (!$log('PAID')) { return ['outcome' => 'DUPLICATE']; }
        $fee = isset($ev['fee']) && is_numeric($ev['fee']) && (float) $ev['fee'] >= 0 ? number_format((float) $ev['fee'], 2, '.', '') : '0.00';
        $rcp = sprintf('GP%d-%s-%06d', $cid, gmdate('Y'), (int) $p['id']);
        g_query($pdo, "UPDATE momo_payments SET status = 'PAID', paid_at = CURRENT_TIMESTAMP, balance_applied = ?, failure_reason = NULL, provider_ref = COALESCE(provider_ref, ?), fee = ?, receipt_no = COALESCE(receipt_no, ?) WHERE id = ?", [1, $ev['provider_ref'], $fee, $rcp, (int) $p['id']]);
        pay_ledger_post($pdo, $p, 'RECEIPT', (string) $p['amount']);                       // P-07 : grand livre en partie double (additif, append-only)
        if ((float) $fee > 0) { pay_ledger_post($pdo, $p, 'FEE', $fee); }
        // un numéro n'est « vérifié » que par un paiement réellement confirmé par l'opérateur depuis ce numéro
        if (!empty($p['wallet_id'])) { g_query($pdo, 'UPDATE momo_wallets SET verified_at = COALESCE(verified_at, CURRENT_TIMESTAMP) WHERE id = ? AND member_id = ?', [(int) $p['wallet_id'], (int) $p['member_id']]); }
        if (g_is_pg($pdo)) {
            g_query($pdo, 'INSERT INTO finance_accounts (church_id, currency, label, balance) VALUES (?,?,?,CAST(? AS DECIMAL(16,2))) ON CONFLICT (church_id, currency) DO UPDATE SET balance = finance_accounts.balance + EXCLUDED.balance', [$cid, trim((string) $p['currency']), 'Trésorerie', $p['amount']]);
        } else {
            g_query($pdo, 'INSERT INTO finance_accounts (church_id, currency, label, balance) VALUES (?,?,?,CAST(? AS DECIMAL(16,2))) ON DUPLICATE KEY UPDATE balance = balance + VALUES(balance)', [$cid, trim((string) $p['currency']), 'Trésorerie', $p['amount']]);
        }
        $nom = (string) g_query($pdo, 'SELECT full_name FROM members WHERE id = ?', [(int) $p['member_id']])->fetchColumn();
        momo_notify_church($pdo, $p, '💰 Fonds reçus — ' . momo_label((string) $p['operator']),
            $nom . ' : ' . momo_money_fmt((string) $p['amount'], trim((string) $p['currency'])) . ' — ' . ($p['label'] ?: 'Paiement') . ' (via ' . momo_label((string) $p['operator']) . '). Accusez réception.', 'funds');
        momo_notify_member($pdo, $p, 'momo_paid', 'Paiement reçu', 'Votre paiement de ' . momo_money_fmt((string) $p['amount'], trim((string) $p['currency'])) . ' a été confirmé par ' . momo_label((string) $p['operator']) . '. Le trésorier va en accuser réception.');
        return ['outcome' => 'PAID'];
    });
}

/**
 * P-07 : grand livre en partie double des mouvements de GEGISS PAY (table pay_ledger, migration 72 ; ajout seul, jamais modifié ni effacé).
 * RECEIPT : débit CLEARING:<OP> / crédit TREASURY · FEE : débit FEES:<OP> / crédit CLEARING:<OP> · REFUND (contrepassation) : débit TREASURY / crédit CLEARING:<OP>.
 * Ne remplace pas finance_accounts (solde inchangé) : trace complémentaire et vérifiable. Silencieux si la table n'est pas installée.
 */
function pay_ledger_ok(PDO $pdo): bool
{
    static $ok = null;
    if ($ok === null) {
        try { $ok = g_is_pg($pdo) && (bool) g_query($pdo, "SELECT to_regclass('public.pay_ledger')")->fetchColumn(); } catch (Throwable $e) { $ok = false; }
    }
    return $ok;
}
function pay_ledger_post(PDO $pdo, array $p, string $kind, string $amount, ?int $refundId = null): void
{
    if (!pay_ledger_ok($pdo) || momo_cents($amount) <= 0) { return; }
    $op = strtoupper((string) $p['operator']);
    [$d, $c] = match ($kind) { 'RECEIPT' => ['CLEARING:' . $op, 'TREASURY'], 'FEE' => ['FEES:' . $op, 'CLEARING:' . $op], default => ['TREASURY', 'CLEARING:' . $op] };
    g_query($pdo, 'INSERT INTO pay_ledger (church_id, payment_id, refund_id, kind, currency, debit_account, credit_account, amount) VALUES (?,?,?,?,?,?,?,CAST(? AS DECIMAL(16,2))) ON CONFLICT DO NOTHING',
        [(int) $p['church_id'], (int) $p['id'], $refundId, $kind, trim((string) $p['currency']), $d, $c, $amount]);
}

/** Point d'entrée d'un webhook brut : authentification, contre-vérification serveur à serveur (live), application. */
function momo_handle_webhook(PDO $pdo, string $op, string $raw, array $headers, array $query): array
{
    pay_all_ops($pdo);
    if (momo_mode() === 'off' || !isset(momo_operators()[$op])) { return ['http' => 404, 'outcome' => 'DISABLED']; }
    $prov = momo_provider($op);
    $ev = $prov->parseWebhook($raw, $headers, $query);
    if (empty($ev['ok'])) { g_security_log('momo_webhook_bad_signature', $op); return ['http' => 401, 'outcome' => 'BAD_SIGNATURE']; }
    $ref = (string) ($ev['client_ref'] ?? '');
    $cid = momo_church_of_ref($ref);
    if ($cid === null) { return ['http' => 200, 'outcome' => 'UNKNOWN']; }
    $verified = null;
    momo_scope_church($pdo, $cid);
    $own = g_query($pdo, 'SELECT operator, status FROM momo_payments WHERE client_ref = ? AND church_id = ?', [$ref, $cid])->fetch();
    if ($own && strtoupper((string) $own['operator']) !== $op) { g_security_log('momo_operator_mismatch', $op . '/' . $own['operator']); return ['http' => 200, 'outcome' => 'OPERATOR_MISMATCH']; }   // P-06
    if ($ev['status'] === 'PAID' && $own && $prov->code() === 'live' && !$prov->mustVerify() && g_env('MOMO_REQUIRE_VERIFY', '1') === '1') {
        // P-05 : aucune contre-vérification serveur à serveur possible chez cet opérateur → jamais de crédit sur la seule foi du webhook
        g_security_log('momo_verify_required', $op);
        g_query($pdo, "UPDATE momo_payments SET status = 'REVIEW', failure_reason = 'Confirmation reçue sans contre-vérification possible auprès de l''opérateur : vérification manuelle.' WHERE client_ref = ? AND church_id = ? AND status IN ('INITIATED','PENDING','EXPIRED')", [$ref, $cid]);
        return ['http' => 200, 'outcome' => 'VERIFY_REQUIRED'];
    }
    if ($ev['status'] === 'PAID' && $prov->mustVerify()) {
        $p = g_query($pdo, 'SELECT * FROM momo_payments WHERE client_ref = ? AND church_id = ?', [$ref, $cid])->fetch();
        if (!$p) { return ['http' => 200, 'outcome' => 'UNKNOWN']; }
        try { $verified = $prov->verify($p + ['provider_ref' => $p['provider_ref'] ?? $ev['provider_ref']]); } catch (Throwable $e) { error_log('[GEGISS momo] verify ' . $op . ' : ' . $e->getMessage()); $verified = null; }
        if ($verified === null) { return ['http' => 503, 'outcome' => 'VERIFY_UNAVAILABLE']; }     // l'opérateur réessaiera : on ne crédite jamais sans contre-vérification
        if ($verified['status'] !== 'PAID') { return ['http' => 200, 'outcome' => 'NOT_CONFIRMED']; }
    }
    $r = momo_apply_event($pdo, $prov->code(), $ev, $raw, $verified, $op);
    return ['http' => 200, 'outcome' => $r['outcome']];
}

/* ───────────────────────────── Trésorier : accusé de réception ───────────────────────────── */

/** MAJ 19/12 : à l'accusé de réception du trésorier, l'écriture comptable passe automatiquement (journal des entrées) avec la répartition choisie par le membre. */
function momo_autopost(PDO $pdo, array $U, array $p): bool
{
    $sp = $pdo->inTransaction();
    if ($sp) { $pdo->exec('SAVEPOINT momo_autopost'); }      // P-09 : un échec d'écriture n'abandonne plus la transaction englobante (accusé + notifications conservés)
    try {
        $cur = trim((string) $p['currency']);
        $dime = momo_money($p['amount_dime'] ?? 0, 'dîme', true); $off = momo_money($p['amount_offrande'] ?? 0, 'offrande', true); $other = momo_money($p['amount_other'] ?? 0, 'autre', true);
        if (momo_cents($dime) + momo_cents($off) + momo_cents($other) !== momo_cents((string) $p['amount'])) { $dime = '0.00'; $off = '0.00'; $other = (string) $p['amount']; }
        $M = g_query($pdo, 'SELECT id, full_name FROM members WHERE id = ?', [(int) $p['member_id']])->fetch() ?: ['id' => (int) $p['member_id'], 'full_name' => 'Membre'];
        $M['full_name'] = preg_replace('/^((?:fr|sr)\.?\s+)(?:(?:fr|sr)\.?\s+)+/iu', '$1', (string) $M['full_name']);
        $src = 'MOBILE_MONEY:' . $p['operator'];
        $lab = mb_substr(($p['label'] ?: 'Paiement Mobile Money') . ' — ' . $M['full_name'] . ' (réf. ' . $p['client_ref'] . ')', 0, 255);
        $ids = [];
        foreach ([['Dîme', $dime, 'dime'], ['Offrande', $off, 'offrande'], [(string) ($p['other_category'] ?: 'Autre'), $other, 'autre']] as [$cat, $amt, $k]) {
            if (momo_cents($amt) <= 0) { continue; }
            $lid = 'momo:' . $p['id'] . ':' . $k;
            if (g_query($pdo, 'SELECT 1 FROM finance_entries WHERE church_id = ? AND legacy_id = ?', [(int) $p['church_id'], $lid])->fetchColumn()) { continue; }
            g_query($pdo, "INSERT INTO finance_entries (church_id, entry_type, category, amount, currency, entry_date, donor_id, created_by, label, source, status, reference, validated_by, validated_at, extra, legacy_id)
                           VALUES (?, 'ENTREE', ?, ?, ?, CURRENT_DATE, ?, ?, ?, ?, 'VALIDE', ?, ?, CURRENT_TIMESTAMP, ?, ?)",
                [(int) $p['church_id'], $cat, $amt, $cur, (int) $M['id'], $U['id'], $lab, $src, $p['client_ref'], $U['id'], json_encode(['payment_id' => (int) $p['id'], 'operateur' => $p['operator'], 'auto' => true]), $lid]);
            $ids[$k] = g_insert_id($pdo, 'finance_entries');
        }
        $decl = ['nom' => $M['full_name'], 'devise' => $cur, 'dime' => $dime, 'offrande' => $off, 'autre' => $other, 'categorie_autre' => $p['other_category'], 'libelle' => $p['label'], 'auto' => true, 'ecritures' => $ids, 'le' => gmdate('c')];
        g_query($pdo, "UPDATE momo_payments SET status = 'COMPLETED', completed_at = CURRENT_TIMESTAMP, declaration = ?, amount_dime = ?, amount_offrande = ?, amount_other = ? WHERE id = ? AND status = 'ACKNOWLEDGED'", [json_encode($decl, JSON_UNESCAPED_UNICODE), $dime, $off, $other, (int) $p['id']]);
        momo_notify_member($pdo, $p, 'momo_thanks', 'Merci pour votre fidélité', 'Merci ' . $M['full_name'] . ' ! Votre contribution de ' . momo_money_fmt((string) $p['amount'], $cur) . ' est enregistrée dans les comptes de l\'église. Que Dieu vous bénisse.');
        momo_notify_church($pdo, $p, '✅ Écriture enregistrée', $M['full_name'] . ' : ' . momo_money_fmt((string) $p['amount'], $cur) . ' inscrit automatiquement au journal des entrées (réf. ' . $p['client_ref'] . ').', 'completed');
        return true;
    } catch (Throwable $e) {
        if ($sp) { try { $pdo->exec('ROLLBACK TO SAVEPOINT momo_autopost'); } catch (Throwable $e2) { } }
        error_log('[GEGISS pay] écriture automatique : ' . $e->getMessage()); return false;
    }
}

function momo_acknowledge(PDO $pdo, array $U, int $id): array
{
    $cid = ua_church_scope($U, null);
    return g_tx($pdo, function () use ($pdo, $U, $id, $cid) {
        $p = g_query($pdo, 'SELECT * FROM momo_payments WHERE id = ?' . ($cid !== null ? ' AND church_id = ?' : '') . ' FOR UPDATE', $cid !== null ? [$id, $cid] : [$id])->fetch();
        if (!$p) { g_fail(404, 'Paiement introuvable.'); }
        if ($p['status'] === 'ACKNOWLEDGED' || $p['status'] === 'COMPLETED') { return ['payment' => $p, 'already' => true]; }
        if ($p['status'] !== 'PAID') { g_fail(409, 'Seuls les paiements confirmés par l\'opérateur peuvent faire l\'objet d\'un accusé de réception.'); }
        if (pay_tables_ok($pdo) && (int) g_query($pdo, "SELECT COUNT(*) FROM pay_refunds WHERE payment_id = ? AND status = 'rembourse'", [$id])->fetchColumn() > 0) { g_fail(409, 'Ce paiement a déjà fait l\'objet d\'un remboursement : accusé de réception impossible.'); }
        g_query($pdo, "UPDATE momo_payments SET status = 'ACKNOWLEDGED', ack_by = ?, ack_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'PAID'", [$U['id'], $id]);
        momo_notify_member($pdo, $p, 'momo_ack', 'Réception confirmée par le trésorier',
            'Le trésorier a validé la réception de ' . momo_money_fmt((string) $p['amount'], trim((string) $p['currency'])) . '. Votre contribution est enregistrée dans les comptes de l\'église.');
        ua_audit($pdo, $U, 'momo_acknowledged', 'momo_payments', (string) $id, ['montant' => $p['amount'], 'devise' => trim((string) $p['currency'])]);
        $p['status'] = momo_autopost($pdo, $U, $p) ? 'COMPLETED' : 'ACKNOWLEDGED';
        return ['payment' => $p, 'already' => false];
    });
}

/* ───────────────────────────── Membre : déclaration finale → grand livre ───────────────────────────── */

/** Formulaire prérempli (identité, devise, libellé initial, répartition). */
function momo_declaration_form(PDO $pdo, array $member, array $p): array
{
    $ch = (string) g_query($pdo, 'SELECT nom FROM churches WHERE id = ?', [(int) $p['church_id']])->fetchColumn();
    return ['payment_id' => (int) $p['id'], 'full_name' => $member['full_name'], 'member_no' => $member['member_no'] ?? null, 'church' => $ch, 'currency' => trim((string) $p['currency']),
        'amount' => $p['amount'], 'dime' => $p['amount_dime'], 'offrande' => $p['amount_offrande'], 'other' => $p['amount_other'], 'other_category' => $p['other_category'], 'label' => $p['label'], 'operator' => momo_label((string) $p['operator']),
        'phone' => momo_mask((string) $p['phone']), 'reference' => $p['client_ref'], 'paid_at' => $p['paid_at'], 'ack_at' => $p['ack_at']];
}

function momo_declare(PDO $pdo, array $member, int $id, array $in): array
{
    if (empty($in['certify'])) { g_fail(422, 'Veuillez certifier l\'exactitude de votre déclaration.'); }
    $dime = momo_money($in['dime'] ?? 0, 'dîme', true);
    $off = momo_money($in['offrande'] ?? 0, 'offrande', true);
    $other = momo_money($in['other'] ?? 0, 'autre paiement', true);
    $note = mb_substr(trim((string) ($in['note'] ?? '')), 0, 500);
    return g_tx($pdo, function () use ($pdo, $member, $id, $dime, $off, $other, $note) {
        $p = g_query($pdo, 'SELECT * FROM momo_payments WHERE id = ? AND member_id = ? AND church_id = ? FOR UPDATE', [$id, (int) $member['id'], (int) $member['church_id']])->fetch();
        if (!$p) { g_fail(404, 'Paiement introuvable.'); }
        if ($p['status'] === 'COMPLETED') { return ['payment' => $p, 'already' => true]; }
        if ($p['status'] !== 'ACKNOWLEDGED') { g_fail(409, 'La déclaration n\'est possible qu\'après l\'accusé de réception du trésorier.'); }
        if (momo_cents($dime) + momo_cents($off) + momo_cents($other) !== momo_cents((string) $p['amount'])) { g_fail(422, 'Les montants doivent totaliser exactement ' . $p['amount'] . ' ' . trim((string) $p['currency']) . '.'); }
        $cur = trim((string) $p['currency']);
        $src = 'MOBILE_MONEY:' . $p['operator'];
        $lab = mb_substr(($p['label'] ?: 'Paiement Mobile Money') . ' — ' . $member['full_name'] . ' (réf. ' . $p['client_ref'] . ')', 0, 255);
        $ids = [];
        foreach ([['Dîme', $dime, 'dime'], ['Offrande', $off, 'offrande'], [(string) ($p['other_category'] ?: 'Autre'), $other, 'autre']] as [$cat, $amt, $k]) {
            if (momo_cents($amt) <= 0) { continue; }
            // écriture au grand livre — NE modifie PAS le solde (déjà crédité à la confirmation de l'opérateur) ; legacy_id unique = idempotence
            g_query($pdo, "INSERT INTO finance_entries (church_id, entry_type, category, amount, currency, entry_date, donor_id, created_by, label, source, status, reference, validated_by, validated_at, extra, legacy_id)
                           VALUES (?, 'ENTREE', ?, ?, ?, CURRENT_DATE, ?, ?, ?, ?, 'VALIDE', ?, ?, CURRENT_TIMESTAMP, ?, ?)",
                [(int) $p['church_id'], $cat, $amt, $cur, (int) $member['id'], $p['ack_by'], $lab, $src, $p['client_ref'], $p['ack_by'], json_encode(['payment_id' => (int) $p['id'], 'operateur' => $p['operator']]), 'momo:' . $p['id'] . ':' . $k]);
            $ids[$k] = g_insert_id($pdo, 'finance_entries');
        }
        $decl = ['nom' => $member['full_name'], 'devise' => $cur, 'dime' => $dime, 'offrande' => $off, 'autre' => $other, 'categorie_autre' => $p['other_category'], 'libelle' => $p['label'], 'note' => $note, 'certifie' => true, 'ecritures' => $ids, 'le' => gmdate('c')];
        g_query($pdo, "UPDATE momo_payments SET status = 'COMPLETED', completed_at = CURRENT_TIMESTAMP, declaration = ?, amount_dime = ?, amount_offrande = ?, amount_other = ? WHERE id = ? AND status = 'ACKNOWLEDGED'", [json_encode($decl, JSON_UNESCAPED_UNICODE), $dime, $off, $other, $id]);
        $ch = (string) g_query($pdo, 'SELECT nom FROM churches WHERE id = ?', [(int) $p['church_id']])->fetchColumn();
        momo_notify_member($pdo, $p, 'momo_thanks', 'Merci pour votre fidélité',
            'Merci ' . $member['full_name'] . ' ! Votre contribution de ' . momo_money_fmt((string) $p['amount'], $cur) . ' a été enregistrée dans les comptes de l\'église ' . $ch . '. Que Dieu vous bénisse.');
        momo_notify_church($pdo, $p, '✅ Écriture enregistrée', $member['full_name'] . ' : ' . momo_money_fmt((string) $p['amount'], $cur) . ' inscrit au grand livre (réf. ' . $p['client_ref'] . ').', 'completed');
        $p['status'] = 'COMPLETED';
        return ['payment' => $p, 'already' => false, 'entries' => $ids];
    });
}

/* ───────────────────────────── GEGISS PAY : sécurité des données, numéros, catégories ───────────────────────────── */

/** Chiffrement AES-256-GCM des numéros enregistrés (clé : MOMO_DATA_KEY, sinon dérivée du secret serveur). Jamais de PIN : il n'existe aucun champ pour cela. */
function momo_dkey(): string { $k = g_env('MOMO_DATA_KEY'); return hash('sha256', 'gegiss-momo-data|' . ($k !== '' ? $k : fed_secret()), true); }
function momo_enc(string $v): string
{
    $iv = random_bytes(12);
    $c = openssl_encrypt($v, 'aes-256-gcm', momo_dkey(), OPENSSL_RAW_DATA, $iv, $tag);
    if ($c === false) { throw new RuntimeException('Chiffrement impossible.'); }
    return 'v1:' . base64_encode($iv . $tag . $c);
}
function momo_dec(string $v): string
{
    $raw = str_starts_with($v, 'v1:') ? base64_decode(substr($v, 3), true) : false;
    if ($raw === false || strlen($raw) < 29) { g_fail(500, 'Numéro enregistré illisible.'); }
    $r = openssl_decrypt(substr($raw, 28), 'aes-256-gcm', momo_dkey(), OPENSSL_RAW_DATA, substr($raw, 0, 12), substr($raw, 12, 16));
    if ($r === false) { g_fail(500, 'Numéro enregistré illisible.'); }
    return $r;
}
function momo_phash(string $phone): string { return hash_hmac('sha256', $phone, hash('sha256', 'gegiss-momo-hash|' . fed_secret(), true)); }

/** Préfixes nationaux par opérateur (RDC, valeurs par défaut À VALIDER avec chaque opérateur ; surchargeables : MOMO_PREFIXES_<OP>=81,82,83 ; « * » = pas de contrôle). */
function momo_prefix_ok(string $op, string $phone): bool
{
    $def = ['MPESA' => '81,82,83', 'ORANGE' => '80,84,85,89', 'AIRTEL' => '97,98,99'];
    $list = trim(g_env('MOMO_PREFIXES_' . $op, $def[$op] ?? '*'));
    if ($list === '*' || !str_starts_with($phone, '243')) { return true; }
    foreach (explode(',', $list) as $pre) { if (trim($pre) !== '' && str_starts_with(substr($phone, 3), trim($pre))) { return true; } }
    return false;
}

const MOMO_DEFAULT_CATEGORIES = ['don' => 'Don', 'contribution' => 'Contribution', 'construction' => 'Construction', 'activites' => 'Activités de l\'Église', 'cotisation' => 'Cotisations', 'evenement' => 'Événements', 'autre' => 'Autre paiement'];

function momo_categories(PDO $pdo, int $cid, bool $onlyActive = true): array
{
    $n = (int) g_query($pdo, 'SELECT COUNT(*) FROM momo_categories WHERE church_id = ?', [$cid])->fetchColumn();
    if ($n === 0) {
        $i = 10;
        foreach (MOMO_DEFAULT_CATEGORIES as $code => $label) {
            g_query($pdo, (g_is_pg($pdo) ? 'INSERT INTO momo_categories (church_id, code, label, sort_order) VALUES (?,?,?,?) ON CONFLICT DO NOTHING' : 'INSERT IGNORE INTO momo_categories (church_id, code, label, sort_order) VALUES (?,?,?,?)'), [$cid, $code, $label, $i]);
            $i += 10;
        }
    }
    $rows = g_query($pdo, 'SELECT code, label, active FROM momo_categories WHERE church_id = ?' . ($onlyActive ? ' AND active = ?' : '') . ' ORDER BY sort_order, id', $onlyActive ? [$cid, 1] : [$cid])->fetchAll();
    return array_map(fn ($r) => ['code' => $r['code'], 'label' => $r['label'], 'active' => (bool) $r['active']], $rows);
}
function momo_category_label(PDO $pdo, int $cid, string $code): string
{
    foreach (momo_categories($pdo, $cid, true) as $c) { if ($c['code'] === $code) { return $c['label']; } }
    g_fail(422, 'Catégorie de paiement inconnue ou désactivée.');
}
/** Administration : ajoute ou active/désactive une catégorie (jamais de suppression : l'historique la référence). */
function momo_category_save(PDO $pdo, array $U, array $in): array
{
    $cid = ua_church_scope($U, $in['church_id'] ?? null);
    if ($cid === null) { g_fail(422, 'church_id requis.'); }
    momo_categories($pdo, $cid);
    $code = strtolower(preg_replace('/[^a-z0-9_]+/i', '_', (string) ($in['code'] ?? '')) ?? '');
    $label = mb_substr(trim((string) ($in['label'] ?? '')), 0, 60);
    $active = !isset($in['active']) || (bool) $in['active'];
    $code = trim($code, '_');
    if ($code === '' || strlen($code) > 40) { g_fail(422, 'Code de catégorie invalide.'); }
    $ex = g_query($pdo, 'SELECT id FROM momo_categories WHERE church_id = ? AND code = ?', [$cid, $code])->fetchColumn();
    if ($ex) {
        g_query($pdo, 'UPDATE momo_categories SET active = ?' . ($label !== '' ? ', label = ?' : '') . ' WHERE id = ?', $label !== '' ? [$active ? 1 : 0, $label, $ex] : [$active ? 1 : 0, $ex]);
    } else {
        if ($label === '') { g_fail(422, 'Libellé requis pour une nouvelle catégorie.'); }
        g_query($pdo, 'INSERT INTO momo_categories (church_id, code, label, active, sort_order) VALUES (?,?,?,?,?)', [$cid, $code, $label, $active ? 1 : 0, 200]);
    }
    ua_audit($pdo, $U, 'momo_category_saved', 'momo_categories', $code, ['actif' => $active]);
    return momo_categories($pdo, $cid, false);
}

/* ───────────────────────────── Numéros Mobile Money du membre ───────────────────────────── */

function momo_wallet_view(array $w): array
{
    return ['id' => (int) $w['id'], 'operator' => $w['operator'], 'operator_label' => momo_label((string) $w['operator']), 'phone' => $w['phone_mask'], 'primary' => (bool) $w['is_primary'], 'verified' => $w['verified_at'] !== null, 'verified_at' => $w['verified_at']];
}
function momo_wallets(PDO $pdo, array $member): array
{
    return array_map('momo_wallet_view', g_query($pdo, 'SELECT * FROM momo_wallets WHERE member_id = ? AND church_id = ? ORDER BY is_primary DESC, id', [(int) $member['id'], (int) $member['church_id']])->fetchAll());
}
function momo_wallet_add(PDO $pdo, array $member, array $in): array
{
    $op = strtoupper((string) ($in['operator'] ?? ''));
    $mid = (int) $member['id']; $cid = (int) $member['church_id'];
    pay_all_ops($pdo);
    if (!isset(pay_all_ops($pdo)[$op])) { g_fail(422, 'Opérateur invalide.'); }
    $cty = pay_country_of_church($pdo, $cid);
    $phone = ($cty && empty($cty['inactive'])) ? pay_phone((string) ($in['phone'] ?? ''), $cty) : momo_phone((string) ($in['phone'] ?? ''));
    if ($cty && empty($cty['inactive'])) {
        $cops = pay_country_ops($pdo, (string) $cty['code']);
        if (!isset($cops[$op])) { g_fail(422, 'Cet opérateur n\'est pas disponible dans votre pays.'); }
        if (!pay_prefix_ok($cops[$op], $phone, $cty)) { g_fail(422, 'Ce numéro ne correspond pas à l\'opérateur ' . momo_label($op) . '.'); }
    } elseif (!momo_prefix_ok($op, $phone)) { g_fail(422, 'Ce numéro ne correspond pas à l\'opérateur ' . momo_label($op) . '.'); }
    return g_tx($pdo, function () use ($pdo, $mid, $cid, $op, $phone, $member) {
        g_query($pdo, 'SELECT id FROM members WHERE id = ? FOR UPDATE', [$mid])->fetchAll();      // sérialise les ajouts concurrents d'un même membre
        if ((int) g_query($pdo, 'SELECT COUNT(*) FROM momo_wallets WHERE member_id = ?', [$mid])->fetchColumn() >= 5) { g_fail(409, 'Maximum 5 numéros Mobile Money par membre.'); }
        $h = momo_phash($phone);
        if (g_query($pdo, 'SELECT 1 FROM momo_wallets WHERE member_id = ? AND phone_hash = ?', [$mid, $h])->fetchColumn()) { g_fail(409, 'Ce numéro est déjà enregistré.'); }
        $first = (int) g_query($pdo, 'SELECT COUNT(*) FROM momo_wallets WHERE member_id = ?', [$mid])->fetchColumn() === 0;
        g_query($pdo, 'INSERT INTO momo_wallets (church_id, member_id, operator, phone_enc, phone_hash, phone_mask, is_primary) VALUES (?,?,?,?,?,?,?)', [$cid, $mid, $op, momo_enc($phone), $h, momo_mask($phone), $first ? 1 : 0]);
        return momo_wallets($pdo, $member);
    });
}
function momo_wallet_primary(PDO $pdo, array $member, int $id): array
{
    return g_tx($pdo, function () use ($pdo, $member, $id) {
        if (!g_query($pdo, 'SELECT 1 FROM momo_wallets WHERE id = ? AND member_id = ?', [$id, (int) $member['id']])->fetchColumn()) { g_fail(404, 'Numéro introuvable.'); }
        g_query($pdo, 'UPDATE momo_wallets SET is_primary = ? WHERE member_id = ?', [0, (int) $member['id']]);
        g_query($pdo, 'UPDATE momo_wallets SET is_primary = ? WHERE id = ? AND member_id = ?', [1, $id, (int) $member['id']]);
        return momo_wallets($pdo, $member);
    });
}
function momo_wallet_remove(PDO $pdo, array $member, int $id): array
{
    return g_tx($pdo, function () use ($pdo, $member, $id) {
        $w = g_query($pdo, 'SELECT * FROM momo_wallets WHERE id = ? AND member_id = ? FOR UPDATE', [$id, (int) $member['id']])->fetch();
        if (!$w) { g_fail(404, 'Numéro introuvable.'); }
        g_query($pdo, 'DELETE FROM momo_wallets WHERE id = ? AND member_id = ?', [$id, (int) $member['id']]);       // les paiements passés gardent leur référence masquée (wallet_id → NULL)
        if ($w['is_primary']) {
            $n = g_query($pdo, 'SELECT id FROM momo_wallets WHERE member_id = ? ORDER BY id LIMIT 1', [(int) $member['id']])->fetchColumn();
            if ($n) { g_query($pdo, 'UPDATE momo_wallets SET is_primary = ? WHERE id = ?', [1, $n]); }
        }
        return momo_wallets($pdo, $member);
    });
}

/* ───────────────────────────── Historique, annulation, reçu (membre) ───────────────────────────── */

function momo_mine(PDO $pdo, array $member): array
{
    $rows = g_query($pdo, 'SELECT * FROM momo_payments WHERE member_id = ? AND church_id = ? ORDER BY id DESC LIMIT 100', [(int) $member['id'], (int) $member['church_id']])->fetchAll();
    $tot = [];
    foreach ($rows as $r) { if (in_array($r['status'], MOMO_FINAL_OK, true)) { $c = trim((string) $r['currency']); $tot[$c] = number_format(((float) ($tot[$c] ?? 0)) + (float) $r['amount'], 2, '.', ''); } }
    return ['payments' => array_map('momo_view', $rows), 'totals_confirmed' => $tot];
}
function momo_cancel(PDO $pdo, array $member, int $id): array
{
    return g_tx($pdo, function () use ($pdo, $member, $id) {
        $p = g_query($pdo, 'SELECT * FROM momo_payments WHERE id = ? AND member_id = ? AND church_id = ? FOR UPDATE', [$id, (int) $member['id'], (int) $member['church_id']])->fetch();
        if (!$p) { g_fail(404, 'Paiement introuvable.'); }
        if (!in_array($p['status'], ['INITIATED', 'PENDING'], true)) { g_fail(409, 'Ce paiement ne peut plus être annulé.'); }
        g_query($pdo, "UPDATE momo_payments SET status = 'CANCELLED', failure_reason = 'Annulé par le membre dans Gegiss (si l''opérateur confirme malgré tout le débit, le paiement sera enregistré).' WHERE id = ?", [$id]);
        $p['status'] = 'CANCELLED';
        return $p;
    });
}
/** Données du reçu (le navigateur le met en page : consulter, imprimer, enregistrer en PDF). Réservé aux paiements confirmés par l'opérateur. */
function momo_receipt(PDO $pdo, array $p): array
{
    if (!in_array($p['status'], MOMO_FINAL_OK, true)) { g_fail(409, 'Le reçu n\'existe qu\'après la confirmation officielle de l\'opérateur.'); }
    $ch = g_query($pdo, 'SELECT nom FROM churches WHERE id = ?', [(int) $p['church_id']])->fetchColumn();
    $nm = g_query($pdo, 'SELECT full_name, member_no FROM members WHERE id = ?', [(int) $p['member_id']])->fetch();
    $parts = [];
    foreach ([['Dîme', $p['amount_dime']], ['Offrande', $p['amount_offrande']], [(string) ($p['other_category'] ?: 'Autre'), $p['amount_other']]] as [$l, $a]) { if ((float) $a > 0) { $parts[] = ['label' => $l, 'amount' => $a]; } }
    return ['receipt_no' => $p['receipt_no'], 'church' => $ch, 'member' => $nm['full_name'] ?? '', 'member_no' => $nm['member_no'] ?? null, 'amount' => $p['amount'], 'currency' => trim((string) $p['currency']), 'fee' => $p['fee'],
        'parts' => $parts, 'operator' => momo_label((string) $p['operator']), 'phone' => momo_mask((string) $p['phone']), 'reference' => $p['client_ref'], 'operator_reference' => $p['provider_ref'], 'paid_at' => $p['paid_at'], 'status' => 'CONFIRMÉ', 'sandbox' => $p['provider'] === 'sandbox'];
}

/* ───────────────────────────── Trésorier / administration ───────────────────────────── */

function momo_list(PDO $pdo, int $cid, array $f): array
{
    $w = ['p.church_id = ?']; $a = [$cid];
    if (!empty($f['status'])) { $w[] = 'p.status = ?'; $a[] = strtoupper((string) $f['status']); }
    if (!empty($f['operator'])) { $w[] = 'p.operator = ?'; $a[] = strtoupper((string) $f['operator']); }
    if (!empty($f['from']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $f['from'])) { $w[] = 'p.created_at >= ?'; $a[] = $f['from'] . ' 00:00:00'; }
    if (!empty($f['to']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $f['to'])) { $w[] = 'p.created_at <= ?'; $a[] = $f['to'] . ' 23:59:59'; }
    if (!empty($f['q'])) {
        $q = '%' . mb_strtolower(str_replace(['%', '_'], ['\\%', '\\_'], mb_substr(trim((string) $f['q']), 0, 60))) . '%';
        $w[] = '(LOWER(m.full_name) LIKE ? OR LOWER(p.client_ref) LIKE ? OR LOWER(COALESCE(p.receipt_no, \'\')) LIKE ? OR p.phone LIKE ? OR LOWER(COALESCE(p.provider_ref, \'\')) LIKE ?)';
        array_push($a, $q, $q, $q, $q, $q);
    }
    $rows = g_query($pdo, 'SELECT p.*, m.full_name FROM momo_payments p JOIN members m ON m.id = p.member_id WHERE ' . implode(' AND ', $w) . ' ORDER BY p.id DESC LIMIT 300', $a)->fetchAll();
    return array_map(fn ($r) => momo_view($r, true) + ['provider' => $r['provider']], $rows);
}
/** Alertes en temps réel : paiements confirmés non encore accusés (+ à vérifier). */
function momo_alerts(PDO $pdo, int $cid, int $afterId = 0): array
{
    $rows = g_query($pdo, "SELECT p.*, m.full_name FROM momo_payments p JOIN members m ON m.id = p.member_id WHERE p.church_id = ? AND p.status IN ('PAID','REVIEW') ORDER BY p.id DESC LIMIT 50", [$cid])->fetchAll();
    $pending = array_map(fn ($r) => momo_view($r, true), $rows);
    return ['pending' => $pending, 'new' => array_values(array_filter($pending, fn ($v) => $v['id'] > $afterId && $v['status'] === 'PAID'))];
}
function momo_stats(PDO $pdo, int $cid, ?string $from, ?string $to): array
{
    $w = 'church_id = ?'; $a = [$cid];
    if ($from && preg_match('/^\d{4}-\d{2}-\d{2}$/', $from)) { $w .= ' AND created_at >= ?'; $a[] = $from . ' 00:00:00'; }
    if ($to && preg_match('/^\d{4}-\d{2}-\d{2}$/', $to)) { $w .= ' AND created_at <= ?'; $a[] = $to . ' 23:59:59'; }
    $rows = g_query($pdo, "SELECT operator, currency, status, amount, amount_dime, amount_offrande, amount_other, other_category, fee FROM momo_payments WHERE $w LIMIT 50000", $a)->fetchAll();
    $o = ['total' => count($rows), 'confirmed' => [], 'pending' => [], 'failed' => 0, 'review' => 0, 'by_operator' => [], 'by_category' => [], 'fees' => []];
    $add = function (array &$arr, string $k, string $cur, float $v) { $arr[$k][$cur] = round(($arr[$k][$cur] ?? 0) + $v, 2); };
    foreach ($rows as $r) {
        $cur = trim((string) $r['currency']); $amt = (float) $r['amount']; $st = $r['status'];
        if (in_array($st, MOMO_FINAL_OK, true)) {
            $o['confirmed'][$cur] = round(($o['confirmed'][$cur] ?? 0) + $amt, 2);
            $o['fees'][$cur] = round(($o['fees'][$cur] ?? 0) + (float) $r['fee'], 2);
            $add($o['by_operator'], $r['operator'], $cur, $amt);
            if ((float) $r['amount_dime'] > 0) { $add($o['by_category'], 'Dîme', $cur, (float) $r['amount_dime']); }
            if ((float) $r['amount_offrande'] > 0) { $add($o['by_category'], 'Offrande', $cur, (float) $r['amount_offrande']); }
            if ((float) $r['amount_other'] > 0) { $add($o['by_category'], (string) ($r['other_category'] ?: 'Autre'), $cur, (float) $r['amount_other']); }
        } elseif (in_array($st, ['INITIATED', 'PENDING'], true)) { $o['pending'][$cur] = round(($o['pending'][$cur] ?? 0) + $amt, 2); }
        elseif ($st === 'REVIEW') { $o['review']++; }
        else { $o['failed']++; }
    }
    $o['confirmed_count'] = count(array_filter($rows, fn ($r) => in_array($r['status'], MOMO_FINAL_OK, true)));
    return $o;
}
/** État des connexions (jamais de secret : seulement « configuré / absent »). */
function momo_overview(): array
{
    $mode = momo_mode(); $out = [];
    foreach (MOMO_OPERATORS as $op => $label) {
        $conf = $mode === 'sandbox' ? true : (g_env('MOMO_' . $op . '_INIT_URL') !== '' || $op === 'AIRTEL' && g_env('MOMO_AIRTEL_CLIENT_ID') !== '');
        $out[] = ['operator' => $op, 'label' => $label, 'enabled' => isset(momo_operators()[$op]), 'configured' => $conf, 'webhook_secret' => $mode === 'sandbox' ? g_env('MOMO_SANDBOX_SECRET') !== '' : g_env('MOMO_' . $op . '_WEBHOOK_SECRET') !== '',
                  'webhook_url' => rtrim(g_env('MOMO_PUBLIC_BASE'), '/') !== '' ? rtrim(g_env('MOMO_PUBLIC_BASE'), '/') . '/api/momo_webhook.php?op=' . $op : null];
    }
    return ['mode' => $mode, 'sandbox' => $mode === 'sandbox', 'operators' => $out];
}
function momo_review_close(PDO $pdo, array $U, int $id, string $note): array
{
    $cid = ua_church_scope($U, null);
    return g_tx($pdo, function () use ($pdo, $U, $id, $cid, $note) {
        $p = g_query($pdo, 'SELECT * FROM momo_payments WHERE id = ?' . ($cid !== null ? ' AND church_id = ?' : '') . ' FOR UPDATE', $cid !== null ? [$id, $cid] : [$id])->fetch();
        if (!$p) { g_fail(404, 'Paiement introuvable.'); }
        if ($p['status'] !== 'REVIEW') { g_fail(409, 'Seuls les paiements « à vérifier » peuvent être clôturés ici.'); }
        $note = mb_substr(trim($note), 0, 200);
        if ($note === '') { g_fail(422, 'Indiquez la raison de la clôture (vérification effectuée auprès de l\'opérateur).'); }
        g_query($pdo, "UPDATE momo_payments SET status = 'CANCELLED', failure_reason = ? WHERE id = ?", ['Clôturé après vérification : ' . $note, $id]);
        ua_audit($pdo, $U, 'momo_review_closed', 'momo_payments', (string) $id, ['note' => $note]);
        return ['id' => $id];
    });
}
function momo_settlement_add(PDO $pdo, array $U, array $in): array
{
    $cid = ua_church_scope($U, $in['church_id'] ?? null);
    if ($cid === null) { g_fail(422, 'church_id requis.'); }
    $op = strtoupper((string) ($in['operator'] ?? ''));
    $cur = strtoupper((string) ($in['currency'] ?? ''));
    if (!isset(pay_all_ops($pdo)[$op]) || !(in_array($cur, GEGISS_CURRENCIES, true) || (pay_tables_ok($pdo) && preg_match('/^[A-Z]{3}$/', $cur)))) { g_fail(422, 'Opérateur ou devise invalide.'); }
    $amt = momo_money($in['amount'] ?? 0, 'montant réglé');
    if ((float) $amt <= 0) { g_fail(422, 'Montant réglé invalide.'); }
    $ref = mb_substr(trim((string) ($in['reference'] ?? '')), 0, 100);
    if ($ref === '') { g_fail(422, 'Référence du règlement (relevé de l\'opérateur) requise.'); }
    try {
        g_query($pdo, 'INSERT INTO momo_settlements (church_id, operator, currency, amount, reference, note, created_by) VALUES (?,?,?,?,?,?,?)', [$cid, $op, $cur, $amt, $ref, mb_substr(trim((string) ($in['note'] ?? '')), 0, 250), $U['id']]);
    } catch (PDOException $e) { g_fail(409, 'Ce règlement est déjà enregistré (même référence).'); }
    ua_audit($pdo, $U, 'momo_settlement_added', 'momo_settlements', $ref, ['operateur' => $op, 'montant' => $amt, 'devise' => $cur]);
    return momo_reconcile($pdo, $cid);
}
/** Rapprochement cumulé par opérateur et devise : encaissements confirmés − frais − règlements reçus. */
function momo_reconcile(PDO $pdo, int $cid): array
{
    $rows = [];
    foreach (g_query($pdo, "SELECT operator, currency, COUNT(*) n, SUM(amount) amt, SUM(fee) fee FROM momo_payments WHERE church_id = ? AND status IN ('PAID','ACKNOWLEDGED','COMPLETED') GROUP BY operator, currency", [$cid])->fetchAll() as $r) {
        $rows[$r['operator'] . '|' . trim((string) $r['currency'])] = ['operator' => $r['operator'], 'currency' => trim((string) $r['currency']), 'confirmed_count' => (int) $r['n'], 'confirmed' => (float) $r['amt'], 'fees' => (float) $r['fee'], 'settled' => 0.0];
    }
    $sets = g_query($pdo, 'SELECT id, operator, currency, amount, reference, note, created_at FROM momo_settlements WHERE church_id = ? ORDER BY id DESC LIMIT 100', [$cid])->fetchAll();
    foreach (g_query($pdo, 'SELECT operator, currency, SUM(amount) amt FROM momo_settlements WHERE church_id = ? GROUP BY operator, currency', [$cid])->fetchAll() as $r) {
        $k = $r['operator'] . '|' . trim((string) $r['currency']);
        $rows[$k] ??= ['operator' => $r['operator'], 'currency' => trim((string) $r['currency']), 'confirmed_count' => 0, 'confirmed' => 0.0, 'fees' => 0.0, 'settled' => 0.0];
        $rows[$k]['settled'] = (float) $r['amt'];
    }
    foreach ($rows as &$r) { $r['expected'] = round($r['confirmed'] - $r['fees'], 2); $r['gap'] = round($r['expected'] - $r['settled'], 2); $r['label'] = momo_label($r['operator']); }
    unset($r);
    return ['rows' => array_values($rows), 'settlements' => $sets];
}
