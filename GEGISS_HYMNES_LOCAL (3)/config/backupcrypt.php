<?php
declare(strict_types=1);

/**
 * GEGISS — sauvegardes serveur chiffrées (V1.67, R2). Fichier HORS dossier web.
 *  - AES-256-GCM (chiffrement authentifié) ; la clé vient de BACKUP_ENC_KEY (.env), DISTINCTE de tous les autres secrets,
 *    puis dérivée (HKDF-SHA256) : jamais écrite dans un fichier de sauvegarde, une réponse, un journal ou un rapport ;
 *  - les données associées (AAD) lient chaque fichier à son identifiant, son église, son type, son auteur et sa date :
 *    déplacer/modifier un fichier ou changer ces champs en base fait échouer le déchiffrement (authenticité + église + auteur) ;
 *  - stockage hors de public_html, dossier 0700, fichiers 0600, création exclusive (jamais d'écrasement).
 * Format du fichier : "GBK1" | nonce(12) | étiquette(16) | texte chiffré.
 */
const BK_MAGIC = 'GBK1';
const BK_MAX_PLAIN = 26214400;   // 25 Mo de données (avant compression côté client)

function bk_master(): string
{
    $k = g_env('BACKUP_ENC_KEY');
    if (strlen($k) < 32) {
        g_fail(503, 'Sauvegardes serveur non configurées : définissez BACKUP_ENC_KEY (32 caractères minimum, secret distinct des autres) dans .env.');
    }
    foreach (['API_TOKEN', 'FED_TOKEN_SECRET', 'RELAY_KEY'] as $o) {
        if ($k === g_env($o)) { g_fail(503, 'BACKUP_ENC_KEY doit être différente des autres secrets.'); }
    }
    return $k;
}
function bk_key(string $purpose): string { return hash_hkdf('sha256', bk_master(), 32, 'gegiss-backup-v1|' . $purpose); }

function bk_dir(): string
{
    $d = g_env('SERVER_BACKUP_DIR');
    if ($d === '') { $d = dirname(__DIR__) . '/storage/backups/serveur'; }
    if (!is_dir($d) && !@mkdir($d, 0700, true) && !is_dir($d)) { g_fail(503, 'Dossier de sauvegardes inaccessible.'); }
    @chmod($d, 0700);
    $real = realpath($d) ?: $d;
    $web = realpath(dirname(__DIR__) . '/public_html');
    if ($web !== false && ($real === $web || str_starts_with($real . '/', $web . '/'))) {
        g_fail(503, 'Le dossier de sauvegardes ne doit JAMAIS être dans le dossier web.');
    }
    return $real;
}

/** Données authentifiées : liées au fichier ; toute différence = échec du déchiffrement. */
function bk_aad(string $uid, int $church, string $kind, int $author, int $ts): string
{
    return json_encode(['v' => 1, 'uid' => $uid, 'church' => $church, 'kind' => $kind, 'author' => $author, 'ts' => $ts], JSON_UNESCAPED_SLASHES);
}

function bk_encrypt(string $plain, string $aad): string
{
    $nonce = random_bytes(12);
    $tag = '';
    $ct = openssl_encrypt($plain, 'aes-256-gcm', bk_key('aes'), OPENSSL_RAW_DATA, $nonce, $tag, $aad, 16);
    if ($ct === false || strlen($tag) !== 16) { throw new RuntimeException('Chiffrement impossible.'); }
    return BK_MAGIC . $nonce . $tag . $ct;
}

/** Texte clair, ou null si le fichier est altéré / la clé est mauvaise / les données associées ne correspondent pas. */
function bk_decrypt(string $blob, string $aad): ?string
{
    if (strlen($blob) < 4 + 12 + 16 || substr($blob, 0, 4) !== BK_MAGIC) { return null; }
    $p = openssl_decrypt(substr($blob, 32), 'aes-256-gcm', bk_key('aes'), OPENSSL_RAW_DATA, substr($blob, 4, 12), substr($blob, 16, 16), $aad);
    return $p === false ? null : $p;
}

/** Écrit un fichier chiffré en création EXCLUSIVE (jamais d'écrasement) ; renvoie [chemin, sha256]. */
function bk_store(int $church, string $uid, string $blob): array
{
    $dir = bk_dir() . '/' . $church;
    if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) { throw new RuntimeException('Dossier église inaccessible.'); }
    $path = $dir . '/' . $uid . '.gbk';
    $f = @fopen($path, 'xb');
    if ($f === false) { throw new RuntimeException('Fichier déjà existant : aucun écrasement.'); }
    $ok = fwrite($f, $blob) === strlen($blob) && fflush($f);
    fclose($f);
    if (!$ok) { @unlink($path); throw new RuntimeException('Écriture incomplète.'); }
    @chmod($path, 0600);
    return [$path, hash('sha256', $blob)];
}
function bk_path(int $church, string $uid): string { return bk_dir() . '/' . $church . '/' . preg_replace('/[^a-f0-9]/', '', $uid) . '.gbk'; }

/** Billet de restauration : lié à l'utilisateur, à la sauvegarde et à l'église, valable 10 min. */
function bk_ticket(int $user, string $uid, int $church, int $iat): string
{
    return $iat . '.' . hash_hmac('sha256', $user . '|' . $uid . '|' . $church . '|' . $iat, bk_key('ticket'));
}
function bk_ticket_ok(string $t, int $user, string $uid, int $church): ?int
{
    $p = explode('.', $t);
    if (count($p) !== 2 || !ctype_digit($p[0]) || (int) $p[0] < time() - 600 || (int) $p[0] > time() + 5) { return null; }
    return hash_equals(bk_ticket($user, $uid, $church, (int) $p[0]), $t) ? (int) $p[0] : null;
}
