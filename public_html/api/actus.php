<?php
declare(strict_types=1);

/**
 * GEGISS - Actualités des institutions (Unions, fédérations, associations, missions…).
 *   GET  a=liste            PUBLIC  -> {ok, actus:[…publiées…]}   (portail : lisible par tous les visiteurs)
 *   GET  a=admin_liste      SUPERADMIN -> toutes (brouillons compris)
 *   POST a=save             SUPERADMIN {id?, titre, resume, contenu, org, orgType, lien, img, date, pub}
 *   POST a=publier          SUPERADMIN {id, pub:true|false}
 *   POST a=supprimer        SUPERADMIN {id}
 * Seul le super administrateur peut écrire. Le contenu est du texte brut (échappé à l'affichage côté portail).
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$act = (string) ($_GET['a'] ?? '');
if (g_is_pg($pdo)) { g_query($pdo, "SELECT set_config('app.scope', 'all', false)"); }

$pg = g_is_pg($pdo);
$tsc = $pg ? 'TIMESTAMPTZ' : 'TIMESTAMP';
try {
    $pdo->exec("CREATE TABLE IF NOT EXISTS portal_actus (ref VARCHAR(60) PRIMARY KEY, org_type VARCHAR(40) NOT NULL DEFAULT '', org VARCHAR(160) NOT NULL DEFAULT '', titre VARCHAR(200) NOT NULL, resume VARCHAR(400) NOT NULL DEFAULT '', contenu TEXT NOT NULL, lien VARCHAR(300) NOT NULL DEFAULT '', img TEXT NULL, pub SMALLINT NOT NULL DEFAULT 0, date_actu VARCHAR(10) NOT NULL DEFAULT '', pub_at VARCHAR(40) NOT NULL DEFAULT '', by_name VARCHAR(150) NOT NULL DEFAULT '', updated_at $tsc NOT NULL DEFAULT CURRENT_TIMESTAMP)");
} catch (Throwable $e) { g_fail(500, 'Stockage des actualités indisponible.'); }

function pa_row(array $r, bool $withImg = true): array
{
    return [
        'id' => (string) $r['ref'], 'orgType' => (string) $r['org_type'], 'org' => (string) $r['org'], 'titre' => (string) $r['titre'],
        'resume' => (string) $r['resume'], 'contenu' => (string) $r['contenu'], 'lien' => (string) $r['lien'],
        'img' => $withImg ? (string) ($r['img'] ?? '') : '', 'pub' => ((int) $r['pub']) === 1, 'date' => (string) $r['date_actu'],
        'pubAt' => (string) $r['pub_at'], 'by' => (string) $r['by_name'], 'u' => strtotime((string) $r['updated_at']) * 1000,
    ];
}
function pa_clean(string $s, int $max): string
{
    $s = str_replace("\0", '', $s);
    return mb_substr(trim($s), 0, $max, 'UTF-8');
}

/* ─────────── lecture publique ─────────── */
if ($method === 'GET' && ($act === 'liste' || $act === '')) {
    if (g_rate_count('actus_pub', 600, true) > 300) { g_fail(429, 'Trop de requêtes.'); }
    $rows = g_query($pdo, "SELECT * FROM portal_actus WHERE pub = 1 ORDER BY pub_at DESC, updated_at DESC LIMIT 200")->fetchAll();
    header('Cache-Control: public, max-age=60');
    g_json(200, ['ok' => true, 'actus' => array_map(static fn (array $r): array => pa_row($r), $rows)]);
}

/* ─────────── écriture : super administrateur uniquement ─────────── */
$U = ua_user($pdo);
if (empty($U['is_super'])) { g_security_log('right_denied', 'actus.' . $act); g_fail(403, 'Réservé au super administrateur.'); }

if ($method === 'GET' && $act === 'admin_liste') {
    $rows = g_query($pdo, 'SELECT * FROM portal_actus ORDER BY updated_at DESC LIMIT 500')->fetchAll();
    g_json(200, ['ok' => true, 'actus' => array_map(static fn (array $r): array => pa_row($r), $rows)]);
}
if ($method === 'POST' && $act === 'save') {
    $in = g_input(3 * 1024 * 1024);
    $ref = preg_replace('/[^A-Za-z0-9_\-]/', '', (string) ($in['id'] ?? ''));
    if ($ref === '' || strlen($ref) > 60) { $ref = 'ai' . base_convert((string) (int) (microtime(true) * 1000), 10, 36) . bin2hex(random_bytes(3)); }
    $titre = pa_clean((string) ($in['titre'] ?? ''), 200);
    $contenu = pa_clean((string) ($in['contenu'] ?? ''), 20000);
    if ($titre === '' || $contenu === '') { g_fail(422, 'Le titre et le contenu sont obligatoires.'); }
    $lien = pa_clean((string) ($in['lien'] ?? ''), 300);
    if ($lien !== '' && !preg_match('#^https?://[^\s<>"\']+$#i', $lien)) { g_fail(422, 'Le lien officiel doit commencer par http:// ou https://.'); }
    $img = (string) ($in['img'] ?? '');
    if ($img !== '' && (!preg_match('#^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$#', $img) || strlen($img) > 600000)) { $img = ''; }
    $date = (string) ($in['date'] ?? ''); if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) { $date = gmdate('Y-m-d'); }
    $pub = !empty($in['pub']) ? 1 : 0;
    $old = g_query($pdo, 'SELECT pub_at FROM portal_actus WHERE ref = ?', [$ref])->fetch();
    $pubAt = $old ? (string) $old['pub_at'] : '';
    if ($pub && $pubAt === '') { $pubAt = gmdate('c'); }
    $vals = [pa_clean((string) ($in['orgType'] ?? ''), 40), pa_clean((string) ($in['org'] ?? ''), 160), $titre, pa_clean((string) ($in['resume'] ?? ''), 400), $contenu, $lien, $img === '' ? null : $img, $pub, $date, $pubAt, mb_substr((string) ($U['full_name'] ?? ''), 0, 150)];
    if ($old) {
        g_query($pdo, 'UPDATE portal_actus SET org_type = ?, org = ?, titre = ?, resume = ?, contenu = ?, lien = ?, img = ?, pub = ?, date_actu = ?, pub_at = ?, by_name = ?, updated_at = CURRENT_TIMESTAMP WHERE ref = ?', array_merge($vals, [$ref]));
    } else {
        g_query($pdo, 'INSERT INTO portal_actus (org_type, org, titre, resume, contenu, lien, img, pub, date_actu, pub_at, by_name, ref) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', array_merge($vals, [$ref]));
    }
    ua_audit($pdo, $U, 'actus_save', 'portal_actus', $ref, ['pub' => $pub]);
    g_json(200, ['ok' => true, 'id' => $ref, 'pubAt' => $pubAt]);
}
if ($method === 'POST' && $act === 'publier') {
    $in = g_input();
    $ref = preg_replace('/[^A-Za-z0-9_\-]/', '', (string) ($in['id'] ?? ''));
    $pub = !empty($in['pub']) ? 1 : 0;
    $r = g_query($pdo, 'SELECT pub_at FROM portal_actus WHERE ref = ?', [$ref])->fetch();
    if (!$r) { g_fail(404, 'Actualité introuvable.'); }
    $pubAt = (string) $r['pub_at']; if ($pub && $pubAt === '') { $pubAt = gmdate('c'); }
    g_query($pdo, 'UPDATE portal_actus SET pub = ?, pub_at = ?, updated_at = CURRENT_TIMESTAMP WHERE ref = ?', [$pub, $pubAt, $ref]);
    ua_audit($pdo, $U, $pub ? 'actus_publish' : 'actus_unpublish', 'portal_actus', $ref, []);
    g_json(200, ['ok' => true, 'pubAt' => $pubAt]);
}
if ($method === 'POST' && $act === 'supprimer') {
    $in = g_input();
    $ref = preg_replace('/[^A-Za-z0-9_\-]/', '', (string) ($in['id'] ?? ''));
    g_query($pdo, 'DELETE FROM portal_actus WHERE ref = ?', [$ref]);
    ua_audit($pdo, $U, 'actus_delete', 'portal_actus', $ref, []);
    g_json(200, ['ok' => true]);
}
g_fail(404, 'Action inconnue.');
