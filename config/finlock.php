<?php
declare(strict_types=1);

/**
 * GEGISS V1.92 — Verrouillage financier côté SERVEUR.
 * Configuration (administrateur) : collection « finlock » du magasin de données : {on, reauth, idle, roles:{finance:{role:niveau}}}.
 * Niveaux : none (refus) · view (lecture) · valid (lecture + modification/validation, ni ajout ni suppression) · full.
 * Mêmes règles que le navigateur : rôle « admin » = full ; « on » faux = aucune restriction supplémentaire.
 * Ré-authentification : si « reauth », la session doit avoir été déverrouillée (mot de passe vérifié PAR LE SERVEUR) depuis moins de « idle » minutes ; chaque accès autorisé prolonge.
 * Les comptes globaux (super) ne sont pas concernés (pas d'église imposée). Tables/colonnes absentes (migrations 23/24 non appliquées) : aucune restriction (sinon l'application serait bloquée).
 */
const FL_MODS = ['finance', 'sorties', 'budget', 'statsFin'];
const FL_DEF = ['finance' => ['tresorier' => 'full', 'pasteur' => 'view', 'ancien1' => 'view'], 'sorties' => ['tresorier' => 'full', 'pasteur' => 'valid', 'ancien1' => 'valid'],
    'budget' => ['tresorier' => 'full', 'pasteur' => 'valid'], 'statsFin' => ['tresorier' => 'view', 'pasteur' => 'view']];

function fl_cfg(PDO $pdo, int $church): ?array
{
    try {
        $j = g_query($pdo, "SELECT data FROM app_records WHERE church_id = ? AND coll = 'finlock' AND rid = 'main'", [$church])->fetchColumn();
    } catch (Throwable $e) { return null; }
    if ($j === false || $j === null) { return null; }
    $c = is_array($j) ? $j : json_decode((string) $j, true);
    if (!is_array($c)) { return null; }
    $idle = (int) ($c['idle'] ?? 10); if ($idle < 2 || $idle > 60) { $idle = 10; }
    $roles = is_array($c['roles'] ?? null) ? $c['roles'] : [];
    foreach (FL_MODS as $m) { if (!isset($roles[$m]) || !is_array($roles[$m])) { $roles[$m] = FL_DEF[$m]; } }
    return ['on' => !empty($c['on']), 'reauth' => !empty($c['reauth']), 'idle' => $idle, 'roles' => $roles];
}

function fl_level(array $c, array $U, string $mod): string
{
    if (($U['role'] ?? '') === 'admin') { return 'full'; }
    $l = (string) (($c['roles'][$mod] ?? [])[$U['role'] ?? ''] ?? 'none');
    return in_array($l, ['none', 'view', 'valid', 'full'], true) ? $l : 'none';
}

/** Retourne null si autorisé, sinon [code HTTP, message]. */
function fl_check(PDO $pdo, array $U, string $mod, string $action): ?array
{
    if (!in_array($mod, FL_MODS, true) || !empty($U['is_super']) || ($U['church_id'] ?? null) === null) { return null; }
    $c = fl_cfg($pdo, (int) $U['church_id']);
    if (!$c || !$c['on']) { return null; }
    $l = fl_level($c, $U, $mod);
    if ($l === 'none') { return [403, 'Section financière réservée aux rôles habilités (verrouillage financier).']; }
    if ($l === 'view' && $action !== 'view') { return [403, 'Verrouillage financier : lecture seule pour votre rôle.']; }
    if ($l === 'valid' && in_array($action, ['add', 'delete'], true)) { return [403, 'Verrouillage financier : saisie et suppression réservées au Trésorier.']; }
    if ($c['reauth']) {
        try {
            $t = g_query($pdo, 'SELECT fin_unlocked_at FROM user_sessions WHERE id = ?', [(int) ($U['sid_row'] ?? 0)])->fetchColumn();
        } catch (Throwable $e) { return null; }
        $ts = $t ? strtotime((string) $t) : 0;
        if (!$ts || time() - $ts > $c['idle'] * 60) { return [423, 'Zone financière verrouillée : confirmez votre mot de passe pour continuer.']; }
        try { g_query($pdo, 'UPDATE user_sessions SET fin_unlocked_at = CURRENT_TIMESTAMP WHERE id = ?', [(int) $U['sid_row']]); } catch (Throwable $e) {}
    }
    return null;
}

function fl_guard(PDO $pdo, array $U, string $mod, string $action): void
{
    $r = fl_check($pdo, $U, $mod, $action);
    if ($r) { g_security_log('finlock_denied', 'u=' . (int) $U['id'] . ' ' . $mod . '.' . $action . ' ' . $r[0]); g_fail($r[0], $r[1]); }
}
