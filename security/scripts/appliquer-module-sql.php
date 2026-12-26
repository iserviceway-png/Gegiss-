<?php
declare(strict_types=1);
/**
 * GEGISS — applique UN fichier SQL de module (tables du module) sur la base configurée. Additif et rejouable (CREATE TABLE IF NOT EXISTS).
 *   php security/scripts/appliquer-module-sql.php database/postgres/43_pasteurs.postgres.sql
 * Ne bloque jamais l'installation : en cas d'échec (base non joignable, droits…), le module crée ses tables au premier usage.
 */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
$f = $argv[1] ?? '';
if ($f === '' || !is_file($f)) { echo "Fichier SQL introuvable.\n"; exit(0); }
try {
    require dirname(__DIR__, 2) . '/config/db.php';
    $pdo = g_db();
    $pdo->exec((string) file_get_contents($f));
    echo 'OK  tables creees / verifiees dans la base « ' . g_env('DB_NAME') . ' » : ' . basename($f) . "\n";
} catch (Throwable $e) {
    echo 'Base non modifiee maintenant (' . substr(preg_replace('/\s+/', ' ', $e->getMessage()), 0, 140) . ")\n";
    exit(1);
}
