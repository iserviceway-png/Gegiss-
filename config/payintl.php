<?php
declare(strict_types=1);

/**
 * GEGISS PAY INTERNATIONAL (V1.110) — un seul GEGISS PAY pour le monde, configuré par pays.
 * Fichier HORS dossier web. Additif : si les tables pay_* n'existent pas (ou si l'église n'a pas de pays configuré), GEGISS PAY se comporte
 * EXACTEMENT comme avant (RDC : M-Pesa, Orange Money, Airtel Money ; USD / CDF / EUR).
 * Aucun secret ici : les clés API restent dans le fichier .env du serveur et ne sont jamais renvoyées au navigateur.
 */

function pay_tables_ok(PDO $pdo): bool
{
    static $ok = null;
    if ($ok === null) {
        try { $ok = (bool) g_query($pdo, "SELECT to_regclass('public.pay_countries')")->fetchColumn(); } catch (Throwable $e) { $ok = false; }
    }
    return $ok;
}

function pay_norm(string $s): string
{
    $s = mb_strtolower(trim($s), 'UTF-8');
    $s = strtr($s, ['é'=>'e','è'=>'e','ê'=>'e','ë'=>'e','à'=>'a','â'=>'a','î'=>'i','ï'=>'i','ô'=>'o','ö'=>'o','ù'=>'u','û'=>'u','ü'=>'u','ç'=>'c','’'=>"'"]);
    return trim((string) preg_replace('/[^a-z0-9]+/', ' ', $s));
}

/** Pays de paiement d'une église (d'après sa fiche « pays »). Retourne la ligne pay_countries ou null (→ comportement historique). */
function pay_country_of_church(PDO $pdo, int $churchId): ?array
{
    if (!pay_tables_ok($pdo)) { return null; }
    static $cache = [];
    if (array_key_exists($churchId, $cache)) { return $cache[$churchId]; }
    $pays = (string) g_query($pdo, 'SELECT COALESCE(pays, \'\') FROM churches WHERE id = ?', [$churchId])->fetchColumn();
    $found = null;
    if (trim($pays) !== '') {
        $n = pay_norm($pays);
        foreach (g_query($pdo, 'SELECT * FROM pay_countries')->fetchAll() as $c) {
            $names = array_merge([$c['name'], $c['code']], array_filter(array_map('trim', explode(',', (string) $c['aliases']))));
            foreach ($names as $x) { if ($n === pay_norm((string) $x)) { $found = $c; break 2; } }
        }
    }
    if ($found === null) { $found = g_query($pdo, "SELECT * FROM pay_countries WHERE code = 'CD' AND is_active = TRUE")->fetch() ?: null; }   // pays non renseigné : RDC (historique)
    return $cache[$churchId] = ($found && !empty($found['is_active'])) ? $found : ($found ? ['inactive' => true] + $found : null);
}

/** Opérateurs configurés pour un pays : code => ligne fusionnée (provider + country_provider). Suspendus ou désactivés exclus. */
function pay_country_ops(PDO $pdo, string $country): array
{
    $out = [];
    foreach (g_query($pdo, "SELECT cp.*, p.label, p.kind, p.status, p.validated_at FROM pay_country_providers cp JOIN pay_providers p ON p.code = cp.provider
                            WHERE cp.country = ? AND cp.is_active = TRUE AND p.status = 'actif' ORDER BY cp.sort, p.label", [$country])->fetchAll() as $r) { $out[(string) $r['provider']] = $r; }
    return $out;
}

/** Devises acceptées pour un pays (devise locale d'abord). */
function pay_country_currencies(array $c): array
{
    $l = [strtoupper((string) $c['currency'])];
    foreach (explode(',', (string) ($c['currencies_extra'] ?? '')) as $x) { $x = strtoupper(trim($x)); if (preg_match('/^[A-Z]{3}$/', $x) && !in_array($x, $l, true)) { $l[] = $x; } }
    return $l;
}

/** Numéro au format international (sans +) selon le pays. */
function pay_phone(string $raw, array $c): string
{
    $dial = (string) $c['dial_code'];
    $d = preg_replace('/\D+/', '', $raw) ?? '';
    if (str_starts_with($d, '00')) { $d = substr($d, 2); }
    $min = (int) $c['phone_min']; $max = (int) $c['phone_max'];
    if (str_starts_with($d, $dial) && strlen($d) >= strlen($dial) + $min && strlen($d) <= strlen($dial) + $max) { return $d; }
    $n = ($d !== '' && $d[0] === '0') ? substr($d, 1) : $d;
    if (strlen($n) >= $min && strlen($n) <= $max) { return $dial . $n; }
    g_fail(422, 'Numéro de téléphone invalide pour ' . $c['name'] . (($c['phone_example'] ?? '') !== '' ? ' (ex. ' . $c['phone_example'] . ' ou +' . $dial . '…).' : '.'));
}

function pay_prefix_ok(array $cp, string $phone, array $c): bool
{
    $list = trim((string) $cp['prefixes']);
    $dial = (string) $c['dial_code'];
    if ($list === '*' || $list === '' || !str_starts_with($phone, $dial)) { return true; }
    $rest = substr($phone, strlen($dial));
    foreach (explode(',', $list) as $pre) { $pre = trim($pre); if ($pre !== '' && str_starts_with($rest, $pre)) { return true; } }
    return false;
}

/** Frais estimés (information affichée, calculés côté serveur) pour un montant. */
function pay_fee(array $cp, float $amount): float
{
    return round($amount * ((float) $cp['fee_percent']) / 100 + (float) $cp['fee_fixed'], 2);
}

/** Montants min / max applicables (opérateur > pays). */
function pay_limits(array $cp, array $c): array
{
    $min = $cp['amount_min'] !== null ? (float) $cp['amount_min'] : (float) $c['amount_min'];
    $max = $cp['amount_max'] !== null ? (float) $cp['amount_max'] : (float) $c['amount_max'];
    return [$min, $max];
}

/** Tous les opérateurs connus (liste historique + catalogue). */
function pay_all_ops(PDO $pdo): array
{
    static $m = null;
    if ($m === null) {
        $m = MOMO_OPERATORS;
        if (pay_tables_ok($pdo)) { try { foreach (g_query($pdo, 'SELECT code, label FROM pay_providers')->fetchAll() as $r) { $m[(string) $r['code']] = (string) $r['label']; } } catch (Throwable $e) { } }
        $GLOBALS['__pay_labels'] = $m;
    }
    return $m;
}

function pay_audit(PDO $pdo, ?array $U, string $action, string $target, $detail = null): void
{
    try { g_query($pdo, 'INSERT INTO pay_audit (user_id, action, target, detail, ip) VALUES (?,?,?,?,?)', [$U['id'] ?? null, mb_substr($action, 0, 40), mb_substr($target, 0, 60), $detail === null ? null : json_encode($detail, JSON_UNESCAPED_UNICODE), g_client_ip()]); } catch (Throwable $e) { error_log('[GEGISS] pay_audit: ' . $e->getMessage()); }
}

/** Variables .env de l'opérateur renseignées ? (booléens seulement : les valeurs ne quittent JAMAIS le serveur.) */
function pay_env_status(string $op): array
{
    $keys = ['ENABLED', 'WEBHOOK_SECRET', 'INIT_URL', 'STATUS_URL', 'API_KEY', 'API_SECRET', 'AUTH_URL', 'CLIENT_ID', 'CLIENT_SECRET'];
    $o = [];
    foreach ($keys as $k) { $o['MOMO_' . $op . '_' . $k] = g_env('MOMO_' . $op . '_' . $k) !== ''; }
    return $o;
}

/** Vue « membre » : opérateurs, devises et plafonds de SON pays (ou comportement historique si le pays n'est pas configuré). */
function pay_member_cfg(PDO $pdo, int $churchId): array
{
    pay_all_ops($pdo);
    $ops = momo_operators(); $cur = GEGISS_CURRENCIES; $max = (float) g_env('MOMO_MAX_AMOUNT', '5000000'); $country = null; $info = [];
    $c = pay_country_of_church($pdo, $churchId);
    if ($c) {
        $country = ['code' => $c['code'], 'name' => $c['name'], 'dial' => $c['dial_code'], 'phone_example' => $c['phone_example'], 'instructions' => $c['instructions'], 'currency' => $c['currency'], 'inactive' => !empty($c['inactive'])];
        if (!empty($c['inactive'])) { $ops = []; }
        else {
            $f = [];
            foreach (pay_country_ops($pdo, (string) $c['code']) as $code => $r) {
                if (!isset($ops[$code])) { continue; }
                [$mn, $mx] = pay_limits($r, $c);
                $f[$code] = (string) $r['label'];
                $info[$code] = ['fee_percent' => (float) $r['fee_percent'], 'fee_fixed' => (float) $r['fee_fixed'], 'min' => $mn, 'max' => $mx, 'instructions' => (string) $r['instructions'], 'validated' => $r['validated_at'] !== null];
            }
            $ops = $f; $cur = pay_country_currencies($c); $max = min($max, (float) $c['amount_max']);
        }
    }
    $byCur = []; foreach ($cur as $x) { $byCur[$x] = ($c && strtoupper((string) $c['currency']) !== strtoupper((string) $x)) ? momo_max_for((string) $x) : min(momo_max_for((string) $x), $max); }
    return ['operators' => $ops, 'currencies' => $cur, 'max_amount' => $max, 'max_by_currency' => $byCur, 'country' => $country, 'ops_info' => (object) $info];
}
