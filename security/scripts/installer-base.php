<?php
/**
 * GEGISS — installe la structure PostgreSQL (Supabase ou autre) dans le BON ORDRE, en une commande.
 *   Variables : DB_HOST DB_PORT DB_NAME DB_USER DB_PASS DB_SSLMODE   (ou saisie à l'écran si absentes)
 *   php security/scripts/installer-base.php            → installe
 *   php security/scripts/installer-base.php --liste    → affiche seulement l'ordre, sans toucher à la base
 * Ordre : gegiss_full (structure + données de base) → 04 audit → 06 … 39 (migrations additives, rejouables).
 * Non installés ici (facultatifs, rôles dédiés) : 03_security_roles et 05_row_level_security (isolation RLS) ; sur Supabase le compte
 * « postgres » est utilisé et l'isolation par église est assurée par l'application. PostgreSQL uniquement.
 */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
$dir = dirname(__DIR__, 2) . '/database/postgres';
$files = [];
foreach (glob($dir . '/*.sql') ?: [] as $f) {
    $b = basename($f);
    if (str_contains($b, '.down.') || !preg_match('/^(\d{2})_/', $b, $m)) { continue; }
    $n = (int) $m[1];
    if ($n <= 3 || $n === 5) { continue; }                          // 01/02 = inclus dans gegiss_full ; 03/05 = optionnels
    $files[$b] = $f;
}
ksort($files, SORT_NATURAL);
$order = array_merge(['gegiss_full.postgres.sql' => $dir . '/gegiss_full.postgres.sql'], $files);
if (in_array('--liste', $argv, true)) { $i = 0; foreach ($order as $b => $f) { printf("%2d. %s\n", ++$i, $b); } exit(0); }
$ask = function (string $k, string $q, string $def = '') {
    $v = getenv($k); if ($v !== false && $v !== '') { return $v; }
    echo $q . ($def !== '' ? " [$def]" : '') . ' : '; $r = trim((string) fgets(STDIN)); return $r !== '' ? $r : $def;
};
$host = $ask('DB_HOST', 'Hôte (ex. aws-0-xx.pooler.supabase.com)');
$port = $ask('DB_PORT', 'Port', '5432');
$name = $ask('DB_NAME', 'Base', 'postgres');
$user = $ask('DB_USER', 'Utilisateur (ex. postgres.abcdefgh)');
$pass = $ask('DB_PASS', 'Mot de passe');
$ssl  = $ask('DB_SSLMODE', 'sslmode', 'require');
try {
    $pdo = new PDO("pgsql:host=$host;port=$port;dbname=$name;sslmode=$ssl", $user, $pass, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
} catch (Throwable $e) { fwrite(STDERR, "Connexion impossible : " . $e->getMessage() . "\n"); exit(2); }
echo "Connecté à $name sur $host\n";
$bad = 0;
foreach ($order as $b => $f) {
    if (!is_file($f)) { echo "  ABSENT   $b\n"; $bad++; continue; }
    $sql = (string) file_get_contents($f);
    try { $pdo->exec($sql); echo "  OK       $b\n"; }
    catch (Throwable $e) {
        if ($pdo->inTransaction()) { $pdo->rollBack(); }
        echo "  ERREUR   $b : " . substr(preg_replace('/\s+/', ' ', $e->getMessage()), 0, 220) . "\n"; $bad++;
        if (!in_array('--continuer', $argv, true)) { echo "Arrêt. Corrigez puis relancez (les fichiers déjà passés sont rejouables).\n"; exit(1); }
    }
}
$n = (int) $pdo->query("SELECT count(*) FROM information_schema.tables WHERE table_schema='public'")->fetchColumn();
echo ($bad ? "Terminé avec $bad problème(s)" : 'Terminé sans erreur') . " — $n tables dans le schéma public.\n";
exit($bad ? 1 : 0);
