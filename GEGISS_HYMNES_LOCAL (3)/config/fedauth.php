<?php
declare(strict_types=1);

/**
 * GEGISS — authentification des responsables fédéraux et contrôle des droits de rapports CÔTÉ SERVEUR.
 * Le rôle et les droits sont relus en base à chaque requête : cacher un bouton ne suffit jamais.
 * Fichier HORS dossier web.
 */

const FED_TOKEN_TTL = 28800; // 8 h

function fed_b64e(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function fed_b64d(string $s): string { return (string) base64_decode(strtr($s, '-_', '+/'), true); }

function fed_secret(): string
{
    $s = g_env('FED_TOKEN_SECRET');
    if (strlen($s) < 32) {
        g_fail(503, 'API non configurée : définissez FED_TOKEN_SECRET (32 caractères minimum) dans .env.');
    }
    return $s;
}

function fed_issue_token(int $accountId): string
{
    $sid = bin2hex(random_bytes(8));
    $exp = time() + FED_TOKEN_TTL;
    // Registre de sessions côté serveur (migration 09) : permet la déconnexion forcée et la supervision. Absent => comportement d'origine.
    try {
        $pdo = g_db();
        g_query($pdo, 'INSERT INTO courrier_sessions (sid, account_id, started_at, expires_at, last_seen_at, ip, user_agent) VALUES (?,?,?,?,?,?,?)',
            [$sid, $accountId, gmdate('Y-m-d H:i:s'), gmdate('Y-m-d H:i:s', $exp), gmdate('Y-m-d H:i:s'), g_client_ip(), mb_substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 160)]);
    } catch (Throwable $e) {
        g_security_log('session_registry_unavailable', 'issue');
    }
    $p = fed_b64e(json_encode(['sub' => $accountId, 'exp' => $exp, 'jti' => $sid, 'sid' => $sid]));
    return $p . '.' . fed_b64e(hash_hmac('sha256', $p, fed_secret(), true));
}

/** Charge les données du jeton si la signature et la date sont valides, sinon null. */
function fed_token_claims(string $t): ?array
{
    $parts = explode('.', $t);
    if (count($parts) !== 2) { return null; }
    if (!hash_equals(fed_b64e(hash_hmac('sha256', $parts[0], fed_secret(), true)), $parts[1])) { return null; }
    $d = json_decode(fed_b64d($parts[0]), true);
    return is_array($d) && (int) ($d['exp'] ?? 0) >= time() ? $d : null;
}

/** Vérifie la session enregistrée (non révoquée, non terminée) et l'état d'accès du compte ; met à jour la présence. */
function fed_session_check(PDO $pdo, int $accountId, string $sid): void
{
    try {
        $r = g_query($pdo, 'SELECT id, ended_at, revoked_at, expires_at, last_seen_at FROM courrier_sessions WHERE sid = ? AND account_id = ?', [$sid, $accountId])->fetch();
        $acc = g_query($pdo, 'SELECT courrier_access FROM federation_accounts WHERE id = ?', [$accountId])->fetchColumn();
    } catch (Throwable $e) {
        g_security_log('session_registry_unavailable', 'check');   // migration 09 non appliquée : contrôle de session non disponible
        return;
    }
    if (!$r || $r['ended_at'] || $r['revoked_at'] || strtotime((string) $r['expires_at'] . ' UTC') < time()) {
        g_security_log('session_revoked_use', 'acct=' . $accountId);
        g_fail(401, 'Session terminée ou révoquée : reconnectez-vous.');
    }
    if ((string) $acc !== '' && (string) $acc !== 'actif') {
        g_security_log('access_not_active', 'acct=' . $accountId . ' state=' . preg_replace('/[^a-z]/', '', (string) $acc));
        g_fail(403, $acc === 'suspendu' ? 'Accès suspendu par l\'administration.' : 'Accès désactivé par l\'administration.');
    }
    $GLOBALS['FED_SID'] = $sid;
    if (strtotime((string) $r['last_seen_at'] . ' UTC') < time() - 30) {   // présence : au plus une écriture / 30 s
        g_query($pdo, 'UPDATE courrier_sessions SET last_seen_at = ? WHERE id = ?', [gmdate('Y-m-d H:i:s'), (int) $r['id']]);
    }
}

/** Retourne l'id du compte si le jeton est valide et non expiré, sinon 0. */
function fed_verify_token(string $t): int
{
    $parts = explode('.', $t);
    if (count($parts) !== 2) { return 0; }
    $calc = fed_b64e(hash_hmac('sha256', $parts[0], fed_secret(), true));
    if (!hash_equals($calc, $parts[1])) { return 0; }
    $d = json_decode(fed_b64d($parts[0]), true);
    if (!is_array($d) || (int) ($d['exp'] ?? 0) < time()) { return 0; }
    return (int) ($d['sub'] ?? 0);
}

/** Droits de rapports par défaut selon la fonction (identiques à l'application). */
function fed_default_rights(string $role): array
{
    $all = ['view' => true, 'add' => true, 'edit' => true, 'delete' => true];
    $v   = ['view' => true, 'add' => true, 'edit' => false, 'delete' => false];
    $o   = [];
    $give = function (array $ks, array $x) use (&$o) { foreach ($ks as $k) { $o['rap_' . $k] = $x; } };
    if (preg_match('/pr[ée]sident/iu', $role)) {
        $give(['tresorier', 'secretaire', 'compiler', 'generer', 'donateurs', 'baptises', 'comparaison', 'presidents', 'export', 'historique'], $all);
    } elseif (preg_match('/tr[ée]sor/iu', $role)) {
        $give(['tresorier', 'donateurs', 'comparaison', 'export', 'historique'], $v);
    } elseif (preg_match('/secr[ée]taire/iu', $role)) {
        $give(['secretaire', 'compiler', 'generer', 'baptises', 'comparaison', 'export', 'historique'], $v);
    }
    return $o;
}

/** Charge le compte authentifié par le jeton X-Fed-Token ; 401 sinon. */
function fed_account(PDO $pdo): array
{
    $tok = trim((string) ($_SERVER['HTTP_X_FED_TOKEN'] ?? ''));
    $cl  = $tok === '' ? null : fed_token_claims($tok);
    $id  = $cl ? (int) ($cl['sub'] ?? 0) : 0;
    if ($id < 1) {
        g_security_log('fedtoken_fail');
        g_fail(401, 'Session fédérale requise ou expirée.');
    }
    fed_session_check($pdo, $id, (string) ($cl['sid'] ?? ''));
    $a = g_query($pdo, 'SELECT id, federation_id, fed_code, full_name, fed_role, tasks, is_blocked FROM federation_accounts WHERE id = ?', [$id])->fetch();
    if (!$a || filter_var($a['is_blocked'], FILTER_VALIDATE_BOOLEAN)) {
        g_security_log('fedaccount_blocked');
        g_fail(403, 'Compte fédéral introuvable ou bloqué.');
    }
    $tasks = is_string($a['tasks']) ? (json_decode($a['tasks'], true) ?: []) : ((array) $a['tasks']);
    $def   = [];   // aucun droit par défaut : uniquement ce que l'administrateur a coché
    $a['rights'] = [];
    foreach (array_unique(array_merge(array_keys($def), array_keys($tasks))) as $k) {
        $a['rights'][$k] = isset($tasks[$k]) && is_array($tasks[$k]) ? !empty($tasks[$k]['view']) : !empty($def[$k]['view']);
    }
    // Les droits rap_* absents des « tasks » suivent la fonction ; jamais « tout autorisé » par défaut.
    return $a;
}

function fed_can(array $acct, string $right): bool
{
    return !empty($acct['rights'][$right]);
}

function fed_require(array $acct, string ...$rights): void
{
    foreach ($rights as $r) {
        if (!fed_can($acct, $r)) {
            g_security_log('rapport_denied', 'right=' . preg_replace('/[^a-z_]/', '', $r) . ' acct=' . (int) $acct['id']);
            g_fail(403, 'Accès refusé : droit « ' . $r . ' » non accordé à ce compte.');
        }
    }
}

/** IDs des fédérations accessibles : sa fédération, ou toutes celles de l'Union pour un compte UCO. */
function fed_scope_federations(PDO $pdo, array $acct): array
{
    $isUco = strtoupper((string) $acct['fed_code']) === 'UCO';
    if ($isUco) {
        $uid = $acct['federation_id']
            ? g_query($pdo, 'SELECT union_id FROM federations WHERE id = ?', [(int) $acct['federation_id']])->fetchColumn()
            : false;
        if ($uid) {
            return array_map('intval', g_query($pdo, 'SELECT id FROM federations WHERE union_id = ?', [(int) $uid])->fetchAll(PDO::FETCH_COLUMN));
        }
        return array_map('intval', g_query($pdo, 'SELECT id FROM federations')->fetchAll(PDO::FETCH_COLUMN));
    }
    return $acct['federation_id'] ? [(int) $acct['federation_id']] : [];
}
