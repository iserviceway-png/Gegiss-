<?php
declare(strict_types=1);

/**
 * GEGISS — contrôle de déploiement.
 *   GET /api/health.php            → {"ok":true}            (public, sans détail)
 *   GET /api/health.php?deep=1     → teste la base MySQL     (jeton requis)
 *   GET /api/health.php?schema=1   → liste les migrations/tables manquantes (jeton requis ; lecture seule)
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

g_boot(['GET']);
if (isset($_GET['schema'])) {
    g_require_auth();
    $pdo = g_db();
    ua_user($pdo);   // compte connecté exigé (le jeton d'application seul ne suffit pas)
    $pg = strtolower(g_env('DB_DRIVER', 'mysql')) === 'pgsql';
    $sch = $pg ? 'current_schema()' : 'DATABASE()';
    $have = [];
    foreach (g_query($pdo, "SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = $sch")->fetchAll(PDO::FETCH_NUM) as $r) {
        $have[strtolower((string) $r[0])][strtolower((string) $r[1])] = 1;
    }
    // [migration, table, colonne|null, fonction rendue indisponible]
    $need = [
        [11, 'member_access', null, 'Espace membre (connexion des membres, codes, cartes QR)'],
        [11, 'member_requests', null, 'Espace membre (demandes au secrétariat)'],
        [12, 'server_backups', null, 'Sauvegardes serveur'],
        [14, 'momo_payments', null, 'Gegiss Pay (paiements Mobile Money)'],
        [15, 'momo_wallets', null, 'Gegiss Pay (portefeuilles, catégories, règlements)'],
        [15, 'momo_settlements', null, 'Gegiss Pay (règlements)'],
        [36, 'pay_countries', null, 'Gegiss Pay international (pays, opérateurs, taux, remboursements)'],
        [20, 'finance_transfers', null, 'Trésorerie'],
        [21, 'sabbath_transfers', 'extra', 'Soldes / École du Sabbat (transferts)'],
        [21, 'development_transfers', 'extra', 'Développement (transferts)'],
        [22, 'department_finance_entries', null, 'Comptes des départements'],
        [23, 'app_records', null, 'Musique, École du Sabbat, J.A., Secrétariat, Administration… (magasin de données)'],
        [24, 'user_sessions', 'fin_unlocked_at', 'Verrouillage financier'],
        [25, 'hymn_packages', null, 'Hymnes'],
        [26, 'app_global_records', null, 'Listes du système (départements ajoutés, fédérations/unions)'],
        [27, 'user_sessions', 'last_seen', 'Tableau de bord en direct (présence des connectés)'],
        [27, 'member_access', 'is_active', 'Activer / désactiver un membre'],
    ];
    $miss = [];
    foreach ($need as [$mig, $t, $col, $fn]) {
        if (!isset($have[$t]) || ($col !== null && !isset($have[$t][$col]))) {
            $miss[] = ['migration' => $mig, 'table' => $t . ($col !== null ? '.' . $col : ''), 'fonction' => $fn];
        }
    }
    // V1.105 : empreinte des fichiers de l'API réellement servis (détecte un fichier api/ resté ancien après une copie incomplète)
    $api = [];
    foreach (['donnees.php', 'tableau.php', 'auth.php', 'users.php', 'eglises.php', 'health.php', 'espace_membre.php', 'hymnes.php', 'relay.php', 'finances.php', 'tresorerie.php', 'visiteurs.php', 'baptemes.php', 'enseignements.php', 'sauvegardes.php', 'paiements.php', 'appels.php', 'finlock.php', 'membres.php', 'rapports.php', 'courrier.php', 'transactions.php', 'audit.php'] as $f) {
        $fp = __DIR__ . '/' . $f;
        $api[$f] = is_file($fp) ? substr((string) md5_file($fp), 0, 8) . ' · ' . gmdate('Y-m-d H:i', (int) filemtime($fp)) : 'ABSENT';
    }
    g_json(200, ['ok' => true, 'complet' => !$miss, 'manquant' => $miss, 'pilote' => $pg ? 'pgsql' : 'mysql', 'build' => 'V1.105', 'api' => $api, 'dossier_api' => basename(dirname(__DIR__, 2)), 'absents' => array_keys(array_filter($api, static fn ($v) => $v === 'ABSENT'))]);
}
if (isset($_GET['deep'])) {
    g_require_auth();
    g_query(g_db(), 'SELECT 1')->fetchColumn();
    g_json(200, ['ok' => true, 'db' => true]);
}
g_json(200, ['ok' => true]);
