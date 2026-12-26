<?php
declare(strict_types=1);

/**
 * GEGISS — MAJ 06/12 : membre transféré (d'office) = désactivé dans son église d'origine.
 * Plus aucune action possible depuis son espace membre ni ses paiements ; seules les informations
 * restent consultables par l'église d'origine (aucune donnée n'est supprimée).
 */
function tl_info(PDO $pdo, int $memberId): ?array
{
    if ($memberId < 1) { return null; }
    try {
        $s = (string) g_query($pdo, 'SELECT status FROM members WHERE id = ?', [$memberId])->fetchColumn();
        $n = strtolower(strtr($s, ['É' => 'é', 'é' => 'e', 'è' => 'e']));
        if ($n !== 'transfere') { return null; }
        $to = (string) g_query($pdo, 'SELECT c.nom FROM member_transfers t JOIN churches c ON c.id = t.to_church_id WHERE t.member_id = ? ORDER BY t.id DESC LIMIT 1', [$memberId])->fetchColumn();
        return ['to' => $to];
    } catch (Throwable $e) { return null; }
}
/** Refuse (403) si le membre a été transféré vers une autre église. */
function tl_guard(PDO $pdo, int $memberId): void
{
    $i = tl_info($pdo, $memberId);
    if ($i === null) { return; }
    if (function_exists('g_security_log')) { g_security_log('member_transferred_blocked'); }
    g_fail(403, 'Vous avez été transféré(e)' . ($i['to'] !== '' ? ' vers « ' . $i['to'] . ' »' : '') . ' : votre accès dans cette église est désactivé. Utilisez l\'accès de votre nouvelle église.');
}
/** Coupe l'accès membre de l'église d'origine (jamais supprimé : réactivable si le transfert est annulé). */
function tl_deactivate(PDO $pdo, int $memberId): void
{
    try {
        g_query($pdo, 'UPDATE member_access SET is_active = ?, qr_active = ? WHERE member_id = ?', [false, false, $memberId]);
    } catch (Throwable $e) { error_log('[GEGISS] tl_deactivate: ' . $e->getMessage()); }
}
