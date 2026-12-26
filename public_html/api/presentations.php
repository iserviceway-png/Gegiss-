<?php
declare(strict_types=1);

/**
 * GEGISS — API « Gereg P » : enregistrement des présentations sur le serveur (nouveau fichier, n'altère aucun module existant).
 * Authentification : en-tête X-User-Token (session du personnel) ou Bearer API_TOKEN ; chaque présentation appartient à une église.
 *   GET  a=list                       mes présentations (église du compte) : id, titre, date, taille
 *   GET  a=get&id=                    une présentation complète
 *   POST a=save {id?, title, data}    crée ou remplace (data = JSON de la présentation, 14 Mo max)
 *   POST a=delete {id}                supprime
 * Table créée au besoin : gp_decks.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
$act = (string) ($_GET['a'] ?? '');
const GP_MAX = 14680064;

function gp_schema(PDO $pdo): void
{
    $pg = g_is_pg($pdo);
    $id = $pg ? 'BIGSERIAL PRIMARY KEY' : 'BIGINT AUTO_INCREMENT PRIMARY KEY';
    $ts = $pg ? 'TIMESTAMPTZ' : 'TIMESTAMP';
    $pdo->exec("CREATE TABLE IF NOT EXISTS gp_decks (id $id, church_id BIGINT NULL, owner_id BIGINT NOT NULL, title VARCHAR(160) NOT NULL, data TEXT NOT NULL, size_bytes BIGINT NOT NULL DEFAULT 0, updated_at $ts NOT NULL)");
}
gp_schema($pdo);

function gp_church(PDO $pdo, array $U): ?int
{
    $c = ua_church_scope($U, $_GET['church_id'] ?? null);
    return $c !== null ? $c : (!empty($U['church_id']) ? (int) $U['church_id'] : null);
}
function gp_row(PDO $pdo, array $U, int $id): array
{
    $r = g_query($pdo, 'SELECT * FROM gp_decks WHERE id = ?', [$id])->fetch();
    if (!$r) { g_fail(404, 'Présentation introuvable.'); }
    if (!$U['is_super'] && (int) $r['church_id'] !== (int) ($U['church_id'] ?? -1)) {
        g_security_log('gp_scope_denied', 'u=' . (int) $U['id'] . ' deck=' . $id);
        g_fail(403, 'Accès refusé : cette présentation appartient à une autre église.');
    }
    return $r;
}

if ($method === 'GET') {
    if ($act === 'list') {
        $c = gp_church($pdo, $U);
        $rows = $U['is_super'] && $c === null
            ? g_query($pdo, 'SELECT id, title, size_bytes, updated_at, church_id FROM gp_decks ORDER BY updated_at DESC LIMIT 200')->fetchAll()
            : g_query($pdo, 'SELECT id, title, size_bytes, updated_at, church_id FROM gp_decks WHERE church_id = ? ORDER BY updated_at DESC LIMIT 200', [$c])->fetchAll();
        g_json(200, ['ok' => true, 'items' => array_map(static fn($r) => ['id' => (int) $r['id'], 'title' => (string) $r['title'], 'size' => (int) $r['size_bytes'], 'date' => substr((string) $r['updated_at'], 0, 16)], $rows)]);
    }
    if ($act === 'get') {
        $r = gp_row($pdo, $U, g_int($_GET['id'] ?? 0, 'id'));
        g_json(200, ['ok' => true, 'id' => (int) $r['id'], 'title' => (string) $r['title'], 'data' => (string) $r['data']]);
    }
    g_fail(400, 'Action inconnue.');
}

$in = g_input(GP_MAX + 4096);
if ($act === 'save') {
    $title = g_str($in['title'] ?? '', 'title', 1, 160);
    $data = $in['data'] ?? null;
    if (!is_string($data) || $data === '' || strlen($data) > GP_MAX) { g_fail(413, 'Présentation trop volumineuse (14 Mo maximum).'); }
    if (json_decode($data, true) === null) { g_fail(400, 'Données invalides.'); }
    $now = gmdate('Y-m-d H:i:s');
    $c = gp_church($pdo, $U);
    if (!empty($in['id'])) {
        $r = gp_row($pdo, $U, g_int($in['id'], 'id'));
        g_query($pdo, 'UPDATE gp_decks SET title = ?, data = ?, size_bytes = ?, updated_at = ?, owner_id = ? WHERE id = ?', [$title, $data, strlen($data), $now, (int) $U['id'], (int) $r['id']]);
        g_json(200, ['ok' => true, 'id' => (int) $r['id']]);
    }
    if ($c === null && !$U['is_super']) { g_fail(403, 'Votre compte n\'est rattaché à aucune église.'); }
    $pdo->prepare('INSERT INTO gp_decks (church_id, owner_id, title, data, size_bytes, updated_at) VALUES (?, ?, ?, ?, ?, ?)')->execute([$c, (int) $U['id'], $title, $data, strlen($data), $now]);
    g_json(200, ['ok' => true, 'id' => (int) $pdo->lastInsertId(g_is_pg($pdo) ? 'gp_decks_id_seq' : null)]);
}
if ($act === 'delete') {
    $r = gp_row($pdo, $U, g_int($in['id'] ?? 0, 'id'));
    g_query($pdo, 'DELETE FROM gp_decks WHERE id = ?', [(int) $r['id']]);
    g_json(200, ['ok' => true]);
}
g_fail(400, 'Action inconnue.');
