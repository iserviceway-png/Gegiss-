<?php
declare(strict_types=1);

/**
 * GEGISS — vérifie, SANS RIEN CONSERVER, que la base accepte les enregistrements des modules (ligne de commande uniquement) :
 *   php security/scripts/verifier-ecriture.php
 * Pour chaque module (membres, baptêmes, visiteurs, finance) : une écriture d'essai est tentée dans une transaction puis ANNULÉE (ROLLBACK).
 * Rien n'est conservé. Un échec indique le motif exact (colonne absente, droit refusé, contrainte…). PostgreSQL seulement.
 */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require dirname(__DIR__, 2) . '/config/db.php';
if (strtolower(g_env('DB_DRIVER', 'mysql')) !== 'pgsql') { fwrite(STDERR, "Cet outil ne gère que PostgreSQL (DB_DRIVER=pgsql).\n"); exit(1); }
$pdo = g_db();
echo 'Base : ' . g_env('DB_NAME') . ' sur ' . g_env('DB_HOST', 'localhost') . ' — compte : ' . (string) $pdo->query('SELECT current_user')->fetchColumn() . "\n";
$church = $pdo->query('SELECT id, nom FROM churches ORDER BY id LIMIT 1')->fetch(PDO::FETCH_ASSOC);
if (!$church) { echo "Aucune église en base : rien à tester.\n"; exit(2); }
echo 'Église d\'essai : #' . $church['id'] . ' ' . $church['nom'] . "\n\n";
$cid = (int) $church['id'];
$tests = [
    'Baptêmes (baptisms)' => ["INSERT INTO baptisms (church_id, full_name, baptism_date, reference, baptism_type, dossier_status, legacy_id) VALUES ($cid, 'ESSAI', '2026-01-01', 'ESSAI-REF', 'Immersion', 'Enregistré', 'essai_diag')"],
    'Visiteurs (visitors)' => ["INSERT INTO visitors (church_id, full_name, extra, legacy_id) VALUES ($cid, 'ESSAI', '{}'::jsonb, 'essai_diag')"],
    'Développement (activités)' => ["INSERT INTO development_activities (church_id, title, budget, currency, extra, legacy_id) VALUES ($cid, 'essai', 1.00, 'USD', '{}'::jsonb, 'essai_diag')"],
    'Développement (transferts)' => ["INSERT INTO development_transfers (church_id, amount, currency, extra, legacy_id) VALUES ($cid, 1.00, 'USD', '{}'::jsonb, 'essai_diag')"],
    'École du Sabbat (cotisations)' => ["INSERT INTO sabbath_contributions (church_id, amount, currency, extra, legacy_id) VALUES ($cid, 1.00, 'USD', '{}'::jsonb, 'essai_diag')"],
    'École du Sabbat (transferts)' => ["INSERT INTO sabbath_transfers (church_id, amount, currency, extra, legacy_id) VALUES ($cid, 1.00, 'USD', '{}'::jsonb, 'essai_diag')"],
    'Nos Hymnes (hymn_packages)' => ["INSERT INTO hymn_packages (church_id, kind, file_name, storage_path, mime, size_bytes, sha256, public_id) VALUES ($cid, 'html', 'essai_diag.html', '/essai', 'text/html', 1, '" . str_repeat('0', 64) . "', 'essaidiag" . str_repeat('0', 23) . "')"],
    'Listes du système (app_global_records)' => ["INSERT INTO app_global_records (coll, rid, data) VALUES ('essai_diag', 'x', '{}')"],
    'Magasin de données (app_records)' => ["INSERT INTO app_records (church_id, coll, rid, data) VALUES ($cid, 'essai_diag', 'x', '{}')"],
    'Soldes d\'ouverture (finance_openings)' => ["INSERT INTO finance_openings (church_id, currency, label, balance) VALUES ($cid, 'USD', 'essai_diag', 1.00)"],
    'Trésorerie (transferts)' => ["INSERT INTO finance_transfers (church_id, direction, amount, currency, label, extra, legacy_id) VALUES ($cid, 'E', 1.00, 'USD', 'essai', '{}'::jsonb, 'essai_diag')"],
    'Trésorerie (clôtures)' => ["INSERT INTO fiscal_closings (church_id, fiscal_year, closed_on, closed_by, legacy_id) VALUES ($cid, 1999, '2026-01-01', 'essai', 'essai_diag')"],
    'Trésorerie (archives)' => ["INSERT INTO treasury_archives (church_id, record_type, name, snapshot, legacy_id) VALUES ($cid, 'essai', 'essai', '{}'::jsonb, 'essai_diag')"],
    'Finance (finance_entries)' => ["INSERT INTO finance_entries (church_id, entry_type, category, amount, currency, entry_date, extra, legacy_id) VALUES ($cid, 'ENTREE', 'Dîme', 1.00, 'USD', '2026-01-01', '{}'::jsonb, 'essai_diag')"],
    'Membres (members)' => ["INSERT INTO members (church_id, full_name, legacy_id) VALUES ($cid, 'ESSAI', 'essai_diag')"],
];
$ko = 0;
foreach ($tests as $name => $sqls) {
    try {
        $pdo->beginTransaction();
        foreach ($sqls as $q) { $pdo->exec($q); }
        $pdo->rollBack();
        echo "[ OK ] $name : écriture acceptée (puis annulée)\n";
    } catch (Throwable $e) {
        try { if ($pdo->inTransaction()) { $pdo->rollBack(); } } catch (Throwable $x) {}
        $ko++;
        echo "[ KO ] $name : " . preg_replace('/\s+/', ' ', $e->getMessage()) . "\n";
    }
}
echo "\n" . ($ko ? "$ko module(s) en échec : envoyez-moi ces lignes." : 'Tout est accepté par la base. Rien n\'a été conservé.') . "\n";
exit($ko ? 1 : 0);
