<?php
declare(strict_types=1);

/**
 * GEGISS - Annuaire PUBLIC des églises actives (page « Trouver une église »).
 *   GET  -> {ok, eglises:[{nom, adresse, ville, pays, tel, pasteur}]}
 * N'expose que ce qu'une église affiche déjà publiquement (nom, adresse, ville, pays, téléphone de l'église, pasteur principal).
 * Aucun e-mail, aucun identifiant interne, aucune donnée de membre.
 */
require __DIR__ . '/_init.php';
g_boot(['GET']);
g_require_auth();
if (g_rate_count('egpub', 600, true) > 120) { g_fail(429, 'Trop de requêtes.'); }
$pdo = g_db();
if (g_is_pg($pdo)) { g_query($pdo, "SELECT set_config('app.scope', 'all', false)"); }
$rows = g_query($pdo, 'SELECT nom, adresse, ville, pays, telephone, pasteur_principal FROM churches WHERE is_active = TRUE ORDER BY nom LIMIT 1000')->fetchAll();
header('Cache-Control: public, max-age=300');
g_json(200, ['ok' => true, 'eglises' => array_map(static fn (array $r): array => [
    'nom' => (string) $r['nom'], 'adresse' => (string) ($r['adresse'] ?? ''), 'ville' => (string) ($r['ville'] ?? ''),
    'pays' => (string) ($r['pays'] ?? ''), 'tel' => (string) ($r['telephone'] ?? ''), 'pasteur' => (string) ($r['pasteur_principal'] ?? ''),
], $rows)]);
