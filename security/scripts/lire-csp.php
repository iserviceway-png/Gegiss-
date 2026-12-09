<?php
// Usage : php security/scripts/lire-csp.php [fichier]   — résume storage/logs/csp-report.log (directive, cible, nombre, eval).
$f = $argv[1] ?? __DIR__ . '/../../storage/logs/csp-report.log';
if (!is_file($f)) { echo "Aucun rapport (fichier absent : $f)\n"; exit(0); }
$agg = []; $eval = 0; $n = 0;
foreach (file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $l) {
    $r = json_decode($l, true); if (!is_array($r)) continue; $n++;
    $k = $r['dir'] . ' | ' . $r['blocked'] . ' | ' . ($r['src'] ?: $r['doc']);
    $agg[$k] = ($agg[$k] ?? 0) + 1; $eval += (int) ($r['eval'] ?? 0);
}
arsort($agg); echo "$n rapport(s) — dont unsafe-eval : $eval\n\n";
foreach (array_slice($agg, 0, 40, true) as $k => $c) printf("%5d  %s\n", $c, $k);
echo $eval ? "\n=> Une bibliothèque a besoin de unsafe-eval : voir les lignes « script-src | eval ».\n" : "\n=> Aucune demande unsafe-eval observée.\n";
