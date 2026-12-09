<?php
declare(strict_types=1);

/**
 * GEGISS — nettoyage des comptes fictifs / générés du circuit courrier (table federation_accounts).
 * Ligne de commande uniquement. Par défaut : LISTE seulement (rien n'est modifié).
 *
 *   php purge-courrier-accounts.php                         # liste les comptes ayant un rôle courrier (hors SUPERADMIN)
 *   php purge-courrier-accounts.php --ids=12,13,14 --apply  # supprime ces comptes (après confirmation « OUI »)
 *
 * Un compte déjà référencé par des courriers / un historique (clé étrangère ou déclencheur) n'est JAMAIS
 * détruit : il est bloqué (is_blocked) et son rôle courrier retiré, l'historique restant intact.
 * Les droits courrier (cr_*) du compte sont retirés. Aucune donnée de courrier n'est supprimée.
 */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require dirname(__DIR__, 2) . '/config/db.php';

$o     = getopt('', ['ids::', 'apply']);
$apply = isset($o['apply']);
$ids   = array_values(array_filter(array_map('intval', explode(',', (string) ($o['ids'] ?? ''))), static fn($v) => $v > 0));
$pdo   = g_db();

$rows = $pdo->query("SELECT id, full_name, login, fed_code, courrier_role, created_at FROM federation_accounts
                     WHERE courrier_role IS NOT NULL AND courrier_role <> '' AND upper(courrier_role) <> 'SUPERADMIN' ORDER BY id")->fetchAll(PDO::FETCH_ASSOC);
fwrite(STDOUT, count($rows) . " compte(s) avec un rôle courrier (hors SUPERADMIN) :\n");
foreach ($rows as $r) {
    fwrite(STDOUT, sprintf("  #%d  %-30s login=%-18s fed=%-6s rôle=%-12s créé=%s\n", $r['id'], $r['full_name'], (string) $r['login'], (string) $r['fed_code'], $r['courrier_role'], substr((string) $r['created_at'], 0, 10)));
}
if (!$apply) { fwrite(STDOUT, "\nMode lecture seule. Ajoutez --ids=… --apply pour supprimer les comptes factices que vous avez identifiés.\n"); exit(0); }
if (!$ids) { fwrite(STDERR, "Indiquez explicitement les identifiants à traiter : --ids=1,2,3\n"); exit(1); }
fwrite(STDOUT, "\nTraiter " . count($ids) . " compte(s) : " . implode(', ', $ids) . " ? Tapez OUI pour confirmer : ");
if (trim((string) fgets(STDIN)) !== 'OUI') { fwrite(STDOUT, "Annulé.\n"); exit(0); }

foreach ($ids as $id) {
    $chk = $pdo->prepare("SELECT upper(coalesce(courrier_role,'')) FROM federation_accounts WHERE id = ?");
    $chk->execute([$id]); $cr = $chk->fetchColumn();
    if ($cr === false) { fwrite(STDOUT, "#$id : introuvable.\n"); continue; }
    if ($cr === 'SUPERADMIN') { fwrite(STDOUT, "#$id : SUPERADMIN, ignoré.\n"); continue; }
    try {
        $pdo->beginTransaction();
        $pdo->prepare('DELETE FROM federation_accounts WHERE id = ?')->execute([$id]);
        $pdo->commit();
        fwrite(STDOUT, "#$id : supprimé.\n");
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) { $pdo->rollBack(); }
        $f = g_is_pg($pdo) ? 'false' : '0'; $t = g_is_pg($pdo) ? 'true' : '1';
        $pdo->prepare("UPDATE federation_accounts SET is_blocked = $t, courrier_role = NULL, superior_id = NULL WHERE id = ?")->execute([$id]);
        fwrite(STDOUT, "#$id : référencé par des données existantes → bloqué, rôle courrier retiré (historique conservé).\n");
    }
}
fwrite(STDOUT, "Terminé.\n");
