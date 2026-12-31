<?php
declare(strict_types=1);

/**
 * GEGISS — suivi des visites respectueux de la vie privée.
 *   POST /api/visites.php {"page":"accueil"}  → +1 sur le compteur du jour (public, appelé par le navigateur UNIQUEMENT après consentement)
 *   GET  /api/visites.php?jours=30            → totaux par jour/page (compte connecté, rôle d'administration)
 * Aucune adresse IP, aucun cookie, aucun identifiant n'est enregistré : seulement (jour, page, nombre).
 * Si la migration 73 n'est pas appliquée, le service répond « non configuré » sans rien casser.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
$pg = strtolower(g_env('DB_DRIVER', 'mysql')) === 'pgsql';

if ($method === 'POST') {
    if (g_rate_count('visites', 300) > 30) { http_response_code(204); exit; }    // 30 / 5 min / IP
    $in = g_input(2048);
    $page = isset($in['page']) && is_string($in['page']) ? strtolower(trim($in['page'])) : '';
    // Liste blanche : seules les pages réelles du site sont comptées (évite de gonfler la table avec des valeurs inventées)
    if (!in_array($page, ['index', 'confidentialite', 'annonces', 'espace-membre-pro', 'espace-membre-pro-v2', 'jeton', 'reunion'], true)) { g_fail(422, 'Page invalide.'); }
    try {
        $pdo = g_db();
        $sql = $pg
            ? 'INSERT INTO site_visits (day, page, hits) VALUES (CURRENT_DATE, ?, 1) ON CONFLICT (day, page) DO UPDATE SET hits = site_visits.hits + 1'
            : 'INSERT INTO site_visits (day, page, hits) VALUES (CURDATE(), ?, 1) ON DUPLICATE KEY UPDATE hits = hits + 1';
        g_query($pdo, $sql, [$page]);
    } catch (PDOException $e) {
        error_log('GEGISS visites: ' . $e->getMessage());
        g_fail(503, "Ce service n'est pas encore configuré, merci d'entrer en contact avec l'administrateur système.");
    }
    g_json(200, ['ok' => true]);
}

/* GET : réservé aux comptes d'administration */
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
if (empty($U['is_super'])) {
    g_fail(403, 'Accès refusé.');
}
$jours = max(1, min(365, (int) ($_GET['jours'] ?? 30)));
try {
    $from = $pg ? "CURRENT_DATE - ($jours * INTERVAL '1 day')" : "DATE_SUB(CURDATE(), INTERVAL $jours DAY)";
    $rows = g_query($pdo, "SELECT day, page, hits FROM site_visits WHERE day >= $from ORDER BY day DESC, page")->fetchAll(PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    g_fail(503, "Ce service n'est pas encore configuré, merci d'entrer en contact avec l'administrateur système.");
}
g_json(200, ['ok' => true, 'jours' => $jours, 'visites' => $rows]);
