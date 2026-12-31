<?php
declare(strict_types=1);

/**
 * GEGISS — Espace membre autonome (étape 1, V1.66) : authentification personnelle des MEMBRES, côté serveur.
 *  - code personnel à 6 chiffres généré par le SERVEUR, jamais stocké en clair (password_hash), jamais renvoyé sauf à la génération ;
 *  - verrouillage par membre (5 échecs → 15 min) + limite par adresse IP ;
 *  - jeton de membre signé HMAC avec une clé DISTINCTE (jamais accepté comme session du personnel, et inversement), en-tête X-Member-Token ;
 *  - le jeton devient invalide si le code change (empreinte `pv`) ou si l'accès est supprimé ;
 *  - carte QR : signature HMAC calculée par le serveur (secret jamais envoyé au navigateur), révocable par version.
 * Fichier HORS dossier web.
 */
require_once __DIR__ . '/userauth.php';

const MA_TTL = 86400;           // 24 h
const MA_MAX_FAILS = 5;
const MA_LOCK_SECONDS = 900;

function ma_key(): string { return hash_hmac('sha256', 'gegiss-member-session-v1', fed_secret(), true); }
function ma_qr_key(): string { return hash_hmac('sha256', 'gegiss-member-qr-v1', fed_secret(), true); }

function ma_digits(?string $s): string { return preg_replace('/\D+/', '', (string) $s) ?? ''; }

/** Choisit la porte de cloisonnement de la base pour une requête de membre (RLS PostgreSQL) : cette église seulement, jamais « all ». */
function ma_scope(PDO $pdo, int $churchId): void
{
    if (g_is_pg($pdo)) {
        g_query($pdo, "SELECT set_config('app.user_id', '', false), set_config('app.ip', ?, false), set_config('app.scope', 'church', false), set_config('app.church_id', ?, false)", [g_client_ip(), (string) $churchId]);
    }
}

function ma_new_pin(): string { return str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT); }
function ma_pin_ok(string $p): bool { return (bool) preg_match('/^\d{6}$/', $p) && !preg_match('/^(\d)\1{5}$/', $p) && $p !== '123456' && $p !== '654321'; }

function ma_issue(array $acc): array
{
    $exp = time() + MA_TTL;
    $p = fed_b64e(json_encode(['typ' => 'm', 'sub' => (int) $acc['member_id'], 'ch' => (int) $acc['church_id'], 'exp' => $exp, 'pv' => ma_pv($acc)]));
    return ['token' => $p . '.' . fed_b64e(hash_hmac('sha256', $p, ma_key(), true)), 'exp' => $exp];
}

/** Empreinte de version du code : change quand le code change (invalide les jetons déjà émis). */
function ma_pv(array $acc): string { return substr(hash('sha256', (string) ($acc['pin_hash'] ?? '')), 0, 12); }

/** Membre connecté (jeton X-Member-Token) — recharge tout depuis la base ; échoue en 401/403 sinon. */
/** V1.105 : compte membre actif ? (désactivé par l'administration → connexion et session refusées). Sans la migration 27 : actif. */
function ma_active(PDO $pdo, int $memberId): bool
{
    try {
        $v = g_query($pdo, 'SELECT is_active FROM member_access WHERE member_id = ?', [$memberId])->fetchColumn();
        return $v === false || $v === null || filter_var($v, FILTER_VALIDATE_BOOLEAN);
    } catch (Throwable $e) { return true; }
}

function ma_member(PDO $pdo): array
{
    $parts = explode('.', trim((string) ($_SERVER['HTTP_X_MEMBER_TOKEN'] ?? '')));
    $d = null;
    if (count($parts) === 2 && hash_equals(fed_b64e(hash_hmac('sha256', $parts[0], ma_key(), true)), $parts[1])) { $d = json_decode(fed_b64d($parts[0]), true); }
    if (!is_array($d) || ($d['typ'] ?? '') !== 'm' || (int) ($d['exp'] ?? 0) < time()) {
        g_security_log('membertoken_fail');
        g_fail(401, 'Session membre requise ou expirée : reconnectez-vous.');
    }
    ma_scope($pdo, (int) $d['ch']);
    $r = g_query($pdo, 'SELECT m.id, m.church_id, m.full_name, m.member_no, m.phone, m.status, m.legacy_id, a.pin_hash, a.qr_version, a.qr_active, a.member_id
        FROM members m JOIN member_access a ON a.member_id = m.id WHERE m.id = ? AND m.church_id = ?', [(int) $d['sub'], (int) $d['ch']])->fetch();
    if (!$r || (string) $r['pin_hash'] === '' || !hash_equals(ma_pv($r), (string) ($d['pv'] ?? ''))) {
        g_security_log('membertoken_revoked_use', 'm=' . (int) $d['sub']);
        g_fail(401, 'Session membre terminée : reconnectez-vous.');
    }
    if (!ma_active($pdo, (int) $r['id'])) { g_security_log('member_inactive_use', 'm=' . (int) $r['id']); g_fail(403, 'Votre compte membre est désactivé par l\'administration.'); }
    return $r;
}

/** Contenu du QR : version 2 (signature serveur). */
function ma_qr_code(int $church, int $memberId, int $ver): string
{
    return 'GEG2|' . $church . '|' . $memberId . '|' . $ver . '|' . substr(hash_hmac('sha256', $church . '|' . $memberId . '|' . $ver, ma_qr_key()), 0, 20);
}

/** Vérifie un code QR ; renvoie [church, member, version] ou null (signature fausse / format invalide). */
function ma_qr_parse(string $code): ?array
{
    if (!preg_match('/^GEG2\|(\d{1,18})\|(\d{1,18})\|(\d{1,9})\|([0-9a-f]{20})$/', trim($code), $m)) { return null; }
    $exp = substr(hash_hmac('sha256', $m[1] . '|' . $m[2] . '|' . $m[3], ma_qr_key()), 0, 20);
    return hash_equals($exp, $m[4]) ? [(int) $m[1], (int) $m[2], (int) $m[3]] : null;
}
