<?php
declare(strict_types=1);

/**
 * GEGISS — configuration (.env) et connexion MySQL / PostgreSQL + garde-fou des environnements.
 *
 * Fichier HORS dossier web. Fournit g_env() et g_db(), utilisés par bootstrap.php.
 * Le fichier .env est cherché dans : GEGISS_ENV_FILE (variable d'environnement), puis à la racine
 * du projet (dossier parent de config/). Les vraies variables d'environnement ont priorité.
 */

/** Lit une variable de configuration (valeur par défaut si absente). */
function g_env(string $key, string $default = ''): string
{
    static $file = null;
    if ($file === null) {
        $file = [];
        $path = getenv('GEGISS_ENV_FILE') ?: dirname(__DIR__) . '/.env';
        if (is_file($path) && is_readable($path)) {
            foreach (file($path, FILE_IGNORE_NEW_LINES) ?: [] as $line) {
                $line = trim($line);
                if ($line === '' || $line[0] === '#' || !str_contains($line, '=')) {
                    continue;
                }
                [$k, $v] = explode('=', $line, 2);
                $k = trim($k);
                $v = trim($v);
                if (strlen($v) >= 2 && ($v[0] === '"' || $v[0] === "'") && substr($v, -1) === $v[0]) {
                    $v = substr($v, 1, -1);
                }
                if (preg_match('/^[A-Z][A-Z0-9_]*$/', $k)) {
                    $file[$k] = $v;
                }
            }
        }
    }
    $env = getenv($key);
    if ($env !== false && $env !== '') {
        return $env;
    }
    return $file[$key] ?? $default;
}

/**
 * Garde-fou « environnements » : un même code, deux environnements étanches.
 *  - APP_ENV=production : refuse une base ou des secrets de test/démonstration, et l'envoi de courriers « log ».
 *  - APP_ENV=local (ou development/test) : refuse toute base qui n'est pas sur CETTE machine (localhost, 127.x, ::1,
 *    socket) et toute base dont le nom ne se termine pas par local/test/dev/demo/_t. Une configuration locale ne peut donc
 *    jamais écrire dans la base de production, même par erreur de copier-coller du .env.
 * Lève une RuntimeException mentionnant « .env » (journalisée, jamais affichée) ; appelée avant toute connexion.
 */
function g_env_guard(): void
{
    $env  = strtolower(g_env('APP_ENV', 'production'));
    $name = strtolower(g_env('DB_NAME'));
    $host = strtolower(trim(g_env('DB_HOST', 'localhost')));
    if (!in_array($env, ['production', 'local', 'development', 'test'], true)) {
        throw new RuntimeException('APP_ENV invalide dans .env (production ou local).');
    }
    if ($env === 'production') {
        if (preg_match('/(local|test|dev|demo|_t)$/', $name)) {
            throw new RuntimeException('Garde-fou .env : base de test/démonstration refusée en production (DB_NAME=' . $name . ').');
        }
        foreach (['API_TOKEN', 'FED_TOKEN_SECRET', 'RELAY_KEY'] as $k) {
            if (preg_match('/^(test|exemple|example|changez|remplacez)/i', g_env($k))) {
                throw new RuntimeException('Garde-fou .env : secret de test/exemple refusé en production (' . $k . ').');
            }
        }
        if (g_env('BACKUP_TEST_FAULT') !== '') {
            throw new RuntimeException('Garde-fou .env : BACKUP_TEST_FAULT (injection de panne) est interdit en production.');
        }
        if (preg_match('/^(test|exemple|example|changez|remplacez)/i', g_env('BACKUP_ENC_KEY'))) {
            throw new RuntimeException('Garde-fou .env : secret de test/exemple refusé en production (BACKUP_ENC_KEY).');
        }
        if (strtolower(g_env('COURRIER_MAIL_TRANSPORT')) === 'log') {
            throw new RuntimeException('Garde-fou .env : COURRIER_MAIL_TRANSPORT=log est réservé aux tests.');
        }
        return;
    }
    $loopback = $host === 'localhost' || $host === '::1' || $host === '[::1]' || $host === '' || str_starts_with($host, '127.') || str_starts_with($host, '/');
    if (!$loopback) {
        throw new RuntimeException('Garde-fou .env : un environnement local ne peut se connecter qu\'à une base de cette machine (DB_HOST=' . $host . ').');
    }
    if (!preg_match('/(local|test|dev|demo|_t)$/', $name)) {
        throw new RuntimeException('Garde-fou .env : le nom de la base locale doit se terminer par _local, _test, _dev ou _demo (DB_NAME=' . $name . ').');
    }
}

/** Connexion PDO MySQL unique (créée à la demande). Les erreurs sont journalisées, jamais affichées. */
function g_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }
    $name = g_env('DB_NAME');
    $user = g_env('DB_USER');
    if ($name === '' || $user === '') {
        throw new RuntimeException('Configuration .env incomplète (DB_NAME / DB_USER).');
    }
    g_env_guard();
    $driver = strtolower(g_env('DB_DRIVER', 'mysql'));
    if (!in_array($driver, ['mysql', 'pgsql'], true)) {
        throw new RuntimeException('DB_DRIVER invalide dans .env (mysql ou pgsql).');
    }
    $port = (int) g_env('DB_PORT', $driver === 'pgsql' ? '5432' : '3306');
    $host = g_env('DB_HOST', 'localhost');
    $dsn  = $driver === 'pgsql'
        ? sprintf('pgsql:host=%s;port=%d;dbname=%s;sslmode=%s', $host, $port, $name, g_env('DB_SSLMODE', 'prefer'))
        : sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $host, $port, $name);
    $pdo = new PDO($dsn, $user, g_env('DB_PASS'), [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
        PDO::ATTR_TIMEOUT            => 5,
    ]);
    if ($driver === 'pgsql') {
        $pdo->exec("SET client_encoding = 'UTF8'");
        $pdo->exec("SET TIME ZONE 'UTC'");
    } else {
        $pdo->exec("SET time_zone = '+00:00'");
        /* V1.68 : mode SQL déterministe (MySQL 8 / MariaDB). Surchargeable par DB_SQL_MODE. ONLY_FULL_GROUP_BY + STRICT : toute requête non conforme échoue franchement au lieu de renvoyer un résultat arbitraire ; NO_ENGINE_SUBSTITUTION : jamais de repli silencieux hors InnoDB. */
        $mode = g_env('DB_SQL_MODE', 'STRICT_ALL_TABLES,ONLY_FULL_GROUP_BY,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION');
        if (!preg_match('/^[A-Z_,]{0,300}$/', $mode)) { throw new RuntimeException('DB_SQL_MODE invalide.'); }
        $pdo->exec("SET SESSION sql_mode = '" . $mode . "'");
    }
    return $pdo;
}

/** Vrai si la base est PostgreSQL. */
function g_is_pg(PDO $pdo): bool
{
    return $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'pgsql';
}

/** Identifiant de la dernière ligne insérée (MySQL : AUTO_INCREMENT ; PostgreSQL : séquence IDENTITY de la table). */
function g_insert_id(PDO $pdo, string $table): int
{
    return (int) (g_is_pg($pdo) ? $pdo->lastInsertId($table . '_id_seq') : $pdo->lastInsertId());
}

/** Exécute $fn dans une transaction (validation si tout va bien, annulation sinon). */
function g_tx(PDO $pdo, callable $fn): mixed
{
    if ($pdo->inTransaction()) { return $fn(); }   // imbrication : la transaction extérieure décide
    $pdo->beginTransaction();
    try { $r = $fn(); $pdo->commit(); return $r; }
    catch (Throwable $e) { if ($pdo->inTransaction()) { $pdo->rollBack(); } throw $e; }
}
