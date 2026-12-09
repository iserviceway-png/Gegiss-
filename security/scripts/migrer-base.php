<?php
declare(strict_types=1);

/**
 * GEGISS — état et mise à jour de la structure PostgreSQL (ligne de commande uniquement).
 *   php security/scripts/migrer-base.php                 → VÉRIFIE seulement (lecture seule) : liste ce qui manque
 *   php security/scripts/migrer-base.php --appliquer     → applique, dans l'ordre, les migrations 06 à 19 encore nécessaires
 * Les migrations sont ADDITIVES (IF NOT EXISTS, colonnes NULLABLES) : aucune ligne ni colonne existante n'est supprimée ou modifiée,
 * et rejouer une migration déjà appliquée est sans effet. Chaque fichier s'exécute dans sa propre transaction (BEGIN/COMMIT du fichier).
 * Faites une SAUVEGARDE avant --appliquer : php security/scripts/... ou pg_dump (voir docs/INSTALLATION.md).
 * Droits : la modification de structure exige un compte propriétaire des tables. Si le compte du .env (gegiss_app) est refusé :
 *   définissez GEGISS_MIGRATION_USER et GEGISS_MIGRATION_PW (variables d'environnement, jamais dans un fichier) avec le compte propriétaire.
 * PostgreSQL seulement : MySQL n'est PAS pris en charge par cet outil (scripts MySQL jamais exécutés ici).
 */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require dirname(__DIR__, 2) . '/config/db.php';

$apply = in_array('--appliquer', $argv, true);
if (strtolower(g_env('DB_DRIVER', 'mysql')) !== 'pgsql') { fwrite(STDERR, "Cet outil ne gère que PostgreSQL (DB_DRIVER=pgsql).\n"); exit(1); }

$pdo = g_db();
echo 'Base vérifiée : ' . g_env('DB_NAME') . ' sur ' . g_env('DB_HOST', 'localhost') . "\n";
$mu = getenv('GEGISS_MIGRATION_USER') ?: ''; $mp = getenv('GEGISS_MIGRATION_PW') ?: '';
if ($mu !== '' && $mp !== '') {
    $dsn = sprintf('pgsql:host=%s;port=%d;dbname=%s;sslmode=%s', g_env('DB_HOST', 'localhost'), (int) g_env('DB_PORT', '5432'), g_env('DB_NAME'), g_env('DB_SSLMODE', 'prefer'));
    $pdo = new PDO($dsn, $mu, $mp, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    echo "Compte de migration : $mu (variables d'environnement)\n";
}

/* Pour chaque migration : un témoin (table ou colonne) qui prouve qu'elle est appliquée. */
$M = [
    '06_courrier_circuit'              => ['t', 'courrier_missions'],
    '07_courrier_roles_delegations'    => ['t', 'courrier_delegations'],
    '09_courrier_fonctions_supervision' => null,
    '10_members_legacy_par_eglise'     => ['c', 'members', 'legacy_id'],
    '11_espace_membre'                 => ['t', 'member_access'],
    '12_relais_session_sauvegardes'    => ['c', 'relay_items', 'recipient_church_id'],
    '13_bapteme_dossier'               => ['c', 'baptisms', 'dossier_status'],
    '14_paiements_mobile_money'        => ['t', 'momo_payments'],
    '15_gegiss_pay'                    => ['t', 'momo_wallets'],
    '16_transfert_membre_idempotent'   => ['c', 'member_transfers', 'idem_key'],
    '17_visiteurs_serveur'             => ['c', 'visitors', 'extra'],
    '18_finance_serveur'               => ['i', 'uq_finance_entries_church_legacy'],
    '19_enseignements_serveur'         => ['c', 'teaching_documents', 'sha256'],
    '20_tresorerie_serveur'           => ['i', 'uq_finance_transfers_church_legacy'],
    '21_soldes_serveur'               => ['t', 'finance_openings'],
    '22_comptes_depts_serveur'        => ['i', 'uq_department_finance_entries_church_legacy'],
    '23_donnees_serveur'              => ['t', 'app_records'],
    '24_verrou_financier'             => ['c', 'user_sessions', 'fin_unlocked_at'],
    '25_hymnes_serveur'               => ['t', 'hymn_packages'],
    '26_listes_systeme'               => ['t', 'app_global_records'],
];
$has = static function (PDO $pdo, string $t, ?string $c = null, bool $idx = false): bool {
    if ($idx) { $st = $pdo->prepare('SELECT 1 FROM pg_indexes WHERE schemaname = current_schema() AND indexname = ?'); $st->execute([$t]); return (bool) $st->fetchColumn(); }
    $q = $c === null ? "SELECT 1 FROM information_schema.tables WHERE table_schema = current_schema() AND table_name = ?"
                     : "SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = ? AND column_name = ?";
    $st = $pdo->prepare($q); $st->execute($c === null ? [$t] : [$t, $c]);
    return (bool) $st->fetchColumn();
};
$dir = dirname(__DIR__, 2) . '/database/postgres/';
$todo = [];
foreach ($M as $name => $w) {
    $file = $dir . $name . '.postgres.sql';
    if (!is_file($file)) { echo "[ ?? ] $name : fichier introuvable\n"; continue; }
    if ($w === null) { echo "[ ~~ ] $name : pas de témoin simple — rejouée sans risque (idempotente) avec --appliquer\n"; $todo[$name] = $file; continue; }
    $ok = $w[0] === 'i' ? $has($pdo, $w[1], null, true) : ($w[0] === 't' ? $has($pdo, $w[1]) : $has($pdo, $w[1], $w[2]));
    echo ($ok ? '[ OK ] ' : '[ KO ] ') . $name . ' : ' . ($w[0] === 'i' ? 'index ' . $w[1] : ($w[0] === 't' ? 'table ' . $w[1] : 'colonne ' . $w[1] . '.' . $w[2])) . ($ok ? ' présente' : ' ABSENTE') . "\n";
    if (!$ok) { $todo[$name] = $file; }
}
$missing = count(array_filter($todo, fn ($f, $n) => ($M[$n] ?? null) !== null, ARRAY_FILTER_USE_BOTH));
if (!$apply) {
    echo "\nLecture seule : rien n'a été modifié. " . ($missing ? "$missing migration(s) manquante(s). Après sauvegarde : php security/scripts/migrer-base.php --appliquer\n" : "Les témoins sont tous présents.\n");
    exit($missing ? 2 : 0);
}
if (!$todo) { echo "\nRien à appliquer.\n"; exit(0); }
echo "\nApplication (ordre croissant) :\n";
foreach ($M as $name => $_) {
    if (!isset($todo[$name]) && $M[$name] !== null) { continue; }
    if (!isset($todo[$name])) { continue; }
    try { $pdo->exec((string) file_get_contents($todo[$name])); echo "[ OK ] $name appliquée\n"; }
    catch (Throwable $e) {
        try { if ($pdo->inTransaction()) { $pdo->rollBack(); } } catch (Throwable $x) {}
        fwrite(STDERR, "[ KO ] $name : " . preg_replace('/\s+/', ' ', $e->getMessage()) . "\nArrêt : les migrations suivantes ne sont pas appliquées. Si le message parle de droits (permission denied / must be owner), utilisez le compte propriétaire (GEGISS_MIGRATION_USER / GEGISS_MIGRATION_PW).\n");
        exit(1);
    }
}
echo "\nTerminé. Relancez sans option pour vérifier, puis redémarrez le serveur PHP.\n";
