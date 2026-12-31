<?php
declare(strict_types=1);

/**
 * GEGISS PAY INTERNATIONAL (V1.110) — Configuration internationale (SUPER ADMINISTRATEUR uniquement).
 *   GET  a=overview                       → mode, pays, opérateurs (état des clés : booléens SEULEMENT), liaisons pays↔opérateur, taux, statistiques
 *   POST a=country_save {code,name,aliases,currency,currencies_extra,dial_code,phone_min,phone_max,phone_example,amount_min,amount_max,instructions,regulatory_note,is_active}
 *   POST a=provider_save {code,label,kind,status}                 (ajout / suspension d'un opérateur ou d'un agrégateur)
 *   POST a=link_save {country,provider,is_active,prefixes,fee_percent,fee_fixed,amount_min,amount_max,instructions,sort}   (ajouter / retirer un opérateur d'un pays)
 *   POST a=provider_validate {code,validated,note}               (le super admin atteste d'un test RÉEL concluant)
 *   POST a=test {code}                                            (contrôle de configuration + joignabilité ; n'envoie jamais d'argent)
 *   POST a=fx_save {from,to,rate,note}  · GET a=fx
 *   GET  a=tx_list&status=reussi|echoue|attente|rembourse&country=&operator=&limit=
 *   POST a=refund_create {payment_id,amount,reason} · POST a=refund_done {id,status,provider_ref}
 *   GET  a=audit
 * Les clés API, secrets et mots de passe restent dans le fichier .env du serveur : ils ne sont jamais lus ni renvoyés ici.
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/userauth.php';
require_once dirname(__DIR__, 2) . '/config/momo.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$U = ua_user($pdo);
if (!$U['is_super']) { g_security_log('payintl_denied', 'u=' . $U['id']); g_fail(403, 'Réservé au super administrateur.'); }
if (!pay_tables_ok($pdo)) { g_fail(503, 'Les tables GEGISS PAY international ne sont pas installées (relancez la mise à jour).'); }
$act = (string) ($_GET['a'] ?? 'overview');
$in = $method === 'POST' ? g_input() : [];
$W = ['country_save', 'provider_save', 'link_save', 'provider_validate', 'test', 'fx_save', 'refund_create', 'refund_done'];
if (in_array($act, $W, true) !== ($method === 'POST')) { g_fail(405, 'Méthode non autorisée pour cette action.'); }

$code2 = static function ($v, string $f): string { $c = strtoupper(trim((string) $v)); if (!preg_match('/^[A-Z]{2}$/', $c)) { g_fail(422, $f . ' : code pays à 2 lettres (ex. CD).'); } return $c; };
$cur3 = static function ($v, string $f): string { $c = strtoupper(trim((string) $v)); if (!preg_match('/^[A-Z]{3}$/', $c)) { g_fail(422, $f . ' : devise à 3 lettres (ex. XAF).'); } return $c; };
$opc = static function ($v, string $f = 'Opérateur'): string { $c = strtoupper(trim((string) $v)); if (!preg_match('/^[A-Z0-9_]{2,10}$/', $c)) { g_fail(422, $f . ' : code de 2 à 10 caractères (lettres, chiffres, _).'); } return $c; };
$num = static function ($v, string $f, float $min = 0, float $max = 1.0E12): float { if (!is_numeric($v) || (float) $v < $min || (float) $v > $max) { g_fail(422, $f . ' invalide.'); } return (float) $v; };
$txt = static fn ($v, int $n): string => mb_substr(trim(strip_tags((string) $v)), 0, $n);
$bool = static fn ($v): bool => $v === true || $v === 1 || $v === '1' || $v === 'true';

switch ($act) {
    case 'overview': {
        $mode = momo_mode();
        $provs = g_query($pdo, 'SELECT * FROM pay_providers ORDER BY kind DESC, label')->fetchAll();
        foreach ($provs as &$p) { $p['env'] = pay_env_status((string) $p['code']); $p['env_ready'] = $p['env']['MOMO_' . $p['code'] . '_ENABLED'] && $p['env']['MOMO_' . $p['code'] . '_WEBHOOK_SECRET']; } unset($p);
        $st = g_query($pdo, "SELECT CASE WHEN status IN ('PAID','ACKNOWLEDGED','COMPLETED') THEN 'reussi' WHEN status IN ('FAILED','EXPIRED','CANCELLED') THEN 'echoue' ELSE 'attente' END AS k, COUNT(*) AS n FROM momo_payments GROUP BY 1")->fetchAll();
        $stats = ['reussi' => 0, 'echoue' => 0, 'attente' => 0];
        foreach ($st as $r) { $stats[(string) $r['k']] = (int) $r['n']; }
        $stats['rembourse'] = (int) g_query($pdo, "SELECT COUNT(*) FROM pay_refunds WHERE status = 'rembourse'")->fetchColumn();
        g_json(200, ['ok' => true, 'mode' => $mode, 'countries' => g_query($pdo, 'SELECT * FROM pay_countries ORDER BY is_active DESC, name')->fetchAll(), 'providers' => $provs,
            'links' => g_query($pdo, 'SELECT * FROM pay_country_providers ORDER BY country, sort')->fetchAll(), 'fx' => g_query($pdo, 'SELECT * FROM pay_fx_rates ORDER BY id DESC LIMIT 30')->fetchAll(),
            'stats' => $stats, 'note' => 'Aucun opérateur n\'est « validé » tant que vous n\'avez pas effectué un test réel concluant avec vos identifiants marchands.']);
    }
    case 'country_save': {
        $c = $code2($in['code'] ?? '', 'Pays');
        $name = $txt($in['name'] ?? '', 80); if (mb_strlen($name) < 2) { g_fail(422, 'Nom du pays requis.'); }
        $cur = $cur3($in['currency'] ?? '', 'Devise');
        $extra = implode(',', array_filter(array_map(static fn ($x) => strtoupper(trim($x)), explode(',', (string) ($in['currencies_extra'] ?? ''))), static fn ($x) => preg_match('/^[A-Z]{3}$/', $x) && $x !== $cur));
        $dial = preg_replace('/\D+/', '', (string) ($in['dial_code'] ?? '')) ?? ''; if ($dial === '' || strlen($dial) > 4) { g_fail(422, 'Indicatif téléphonique invalide (ex. 243).'); }
        $pmin = (int) $num($in['phone_min'] ?? 8, 'Longueur min', 4, 15); $pmax = (int) $num($in['phone_max'] ?? 10, 'Longueur max', 4, 15); if ($pmin > $pmax) { g_fail(422, 'Longueur min > max.'); }
        $amin = $num($in['amount_min'] ?? 0, 'Montant minimum'); $amax = $num($in['amount_max'] ?? 5000000, 'Montant maximum'); if ($amax <= 0 || $amin > $amax) { g_fail(422, 'Montants min / max incohérents.'); }
        $old = g_query($pdo, 'SELECT * FROM pay_countries WHERE code = ?', [$c])->fetch();
        $vals = [$name, $txt($in['aliases'] ?? '', 255), $cur, $extra, $dial, $pmin, $pmax, $txt($in['phone_example'] ?? '', 30), $amin, $amax, $txt($in['instructions'] ?? '', 500), $txt($in['regulatory_note'] ?? '', 500), $bool($in['is_active'] ?? false) ? 'true' : 'false'];
        if ($old) { g_query($pdo, 'UPDATE pay_countries SET name=?, aliases=?, currency=?, currencies_extra=?, dial_code=?, phone_min=?, phone_max=?, phone_example=?, amount_min=?, amount_max=?, instructions=?, regulatory_note=?, is_active=?::boolean, updated_at=CURRENT_TIMESTAMP WHERE code=?', array_merge($vals, [$c])); }
        else { g_query($pdo, 'INSERT INTO pay_countries (name, aliases, currency, currencies_extra, dial_code, phone_min, phone_max, phone_example, amount_min, amount_max, instructions, regulatory_note, is_active, code) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?::boolean,?)', array_merge($vals, [$c])); }
        pay_audit($pdo, $U, $old ? 'country_update' : 'country_add', $c, ['avant' => $old ? ['active' => $old['is_active'], 'currency' => $old['currency']] : null, 'apres' => ['active' => $vals[12], 'currency' => $cur]]);
        g_json(200, ['ok' => true]);
    }
    case 'provider_save': {
        $c = $opc($in['code'] ?? '');
        $label = $txt($in['label'] ?? '', 80); if (mb_strlen($label) < 2) { g_fail(422, 'Nom de l\'opérateur requis.'); }
        $kind = ($in['kind'] ?? 'operator') === 'aggregator' ? 'aggregator' : 'operator';
        $status = ($in['status'] ?? 'actif') === 'suspendu' ? 'suspendu' : 'actif';
        $old = g_query($pdo, 'SELECT status FROM pay_providers WHERE code = ?', [$c])->fetchColumn();
        if ($old !== false) { g_query($pdo, 'UPDATE pay_providers SET label=?, kind=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE code=?', [$label, $kind, $status, $c]); }
        else { g_query($pdo, 'INSERT INTO pay_providers (code, label, kind, status) VALUES (?,?,?,?)', [$c, $label, $kind, $status]); }
        pay_audit($pdo, $U, $old === false ? 'provider_add' : ($old !== $status ? 'provider_' . $status : 'provider_update'), $c, ['label' => $label, 'status' => $status]);
        g_json(200, ['ok' => true]);
    }
    case 'link_save': {
        $ct = $code2($in['country'] ?? '', 'Pays'); $pr = $opc($in['provider'] ?? '');
        if (!g_query($pdo, 'SELECT 1 FROM pay_countries WHERE code = ?', [$ct])->fetchColumn()) { g_fail(404, 'Pays inconnu : ajoutez-le d\'abord.'); }
        if (!g_query($pdo, 'SELECT 1 FROM pay_providers WHERE code = ?', [$pr])->fetchColumn()) { g_fail(404, 'Opérateur inconnu : ajoutez-le d\'abord.'); }
        $pre = preg_replace('/[^0-9,*]/', '', (string) ($in['prefixes'] ?? '*')) ?? '*'; if ($pre === '') { $pre = '*'; }
        $fp = $num($in['fee_percent'] ?? 0, 'Frais %', 0, 50); $ff = $num($in['fee_fixed'] ?? 0, 'Frais fixes');
        $mn = ($in['amount_min'] ?? '') === '' || $in['amount_min'] === null ? null : $num($in['amount_min'], 'Montant minimum');
        $mx = ($in['amount_max'] ?? '') === '' || $in['amount_max'] === null ? null : $num($in['amount_max'], 'Montant maximum');
        if ($mn !== null && $mx !== null && $mn > $mx) { g_fail(422, 'Montants min / max incohérents.'); }
        $act1 = $bool($in['is_active'] ?? true) ? 'true' : 'false';
        $args = [$act1, mb_substr($pre, 0, 120), $fp, $ff, $mn, $mx, $txt($in['instructions'] ?? '', 500), (int) $num($in['sort'] ?? 0, 'Ordre', 0, 99), $ct, $pr];
        $ex = g_query($pdo, 'SELECT 1 FROM pay_country_providers WHERE country = ? AND provider = ?', [$ct, $pr])->fetchColumn();
        if ($ex) { g_query($pdo, 'UPDATE pay_country_providers SET is_active=?::boolean, prefixes=?, fee_percent=?, fee_fixed=?, amount_min=?, amount_max=?, instructions=?, sort=?, updated_at=CURRENT_TIMESTAMP WHERE country=? AND provider=?', $args); }
        else { g_query($pdo, 'INSERT INTO pay_country_providers (is_active, prefixes, fee_percent, fee_fixed, amount_min, amount_max, instructions, sort, country, provider) VALUES (?::boolean,?,?,?,?,?,?,?,?,?)', $args); }
        pay_audit($pdo, $U, $ex ? 'link_update' : 'link_add', $ct . '/' . $pr, ['active' => $act1, 'fee_percent' => $fp, 'fee_fixed' => $ff]);
        g_json(200, ['ok' => true]);
    }
    case 'provider_validate': {
        $c = $opc($in['code'] ?? '');
        if (!g_query($pdo, 'SELECT 1 FROM pay_providers WHERE code = ?', [$c])->fetchColumn()) { g_fail(404, 'Opérateur inconnu.'); }
        $v = $bool($in['validated'] ?? false);
        $note = $txt($in['note'] ?? '', 300);
        if ($v && mb_strlen($note) < 5) { g_fail(422, 'Indiquez la preuve du test réel (date, référence de transaction réelle).'); }
        g_query($pdo, 'UPDATE pay_providers SET validated_at = ' . ($v ? 'CURRENT_TIMESTAMP' : 'NULL') . ', validated_note = ?, updated_at = CURRENT_TIMESTAMP WHERE code = ?', [$v ? $note : null, $c]);
        pay_audit($pdo, $U, $v ? 'provider_validated' : 'provider_unvalidated', $c, ['note' => $note]);
        g_json(200, ['ok' => true]);
    }
    case 'test': {
        $c = $opc($in['code'] ?? '');
        if (!g_query($pdo, 'SELECT 1 FROM pay_providers WHERE code = ?', [$c])->fetchColumn()) { g_fail(404, 'Opérateur inconnu.'); }
        $mode = momo_mode(); $checks = []; $ok = true;
        $checks[] = ['Mode GEGISS PAY', $mode === 'off' ? 'inactif (MOMO_MODE=off)' : $mode, $mode !== 'off'];
        if ($mode === 'sandbox') { $checks[] = ['Simulateur', 'Aucun appel réseau : paiements fictifs uniquement', true]; }
        if ($mode === 'live') {
            $e = pay_env_status($c);
            foreach (['ENABLED' => 'Activé dans .env', 'WEBHOOK_SECRET' => 'Secret du webhook', 'INIT_URL' => 'URL de demande de paiement'] as $k => $l) { $checks[] = [$l, $e['MOMO_' . $c . '_' . $k] ? 'renseigné' : 'MANQUANT', $e['MOMO_' . $c . '_' . $k]]; }
            $url = g_env('MOMO_' . $c . '_INIT_URL');
            if ($url !== '' && preg_match('#^https://([^/]+)#i', $url, $m) && function_exists('curl_init')) {
                $ch = curl_init('https://' . $m[1]); curl_setopt_array($ch, [CURLOPT_NOBODY => true, CURLOPT_TIMEOUT => 6, CURLOPT_CONNECTTIMEOUT => 4, CURLOPT_RETURNTRANSFER => true, CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2]);
                curl_exec($ch); $err = curl_errno($ch); $http = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
                $checks[] = ['Serveur de l\'opérateur joignable (TLS valide)', $err === 0 ? 'oui (HTTP ' . $http . ')' : 'NON (erreur ' . $err . ')', $err === 0];
            }
            $checks[] = ['Test avec argent réel', 'À faire par vous : un petit paiement réel, puis « Valider »', false];
        }
        foreach ($checks as $ck) { if (!$ck[2] && $ck[0] !== 'Test avec argent réel') { $ok = false; } }
        $note = $txt(implode(' | ', array_map(static fn ($ck) => $ck[0] . ' : ' . $ck[1], $checks)), 300);
        g_query($pdo, 'UPDATE pay_providers SET last_test_at = CURRENT_TIMESTAMP, last_test_ok = ?::boolean, last_test_note = ? WHERE code = ?', [$ok ? 'true' : 'false', $note, $c]);
        pay_audit($pdo, $U, 'provider_test', $c, ['ok' => $ok]);
        g_json(200, ['ok' => true, 'passed' => $ok, 'checks' => $checks]);
    }
    case 'fx_save': {
        $f = $cur3($in['from'] ?? '', 'Devise source'); $t = $cur3($in['to'] ?? '', 'Devise cible'); if ($f === $t) { g_fail(422, 'Devises identiques.'); }
        $r = $num($in['rate'] ?? 0, 'Taux', 0.00000001, 1.0E9);
        // P-08 : un taux qui s'écarte de plus de 25 % du précédent (même paire) exige une confirmation explicite (faute de frappe, manipulation)
        $prev = g_query($pdo, 'SELECT rate FROM pay_fx_rates WHERE from_cur = ? AND to_cur = ? ORDER BY id DESC LIMIT 1', [$f, $t])->fetchColumn();
        if ($prev !== false && (float) $prev > 0 && ($r / (float) $prev > 1.25 || $r / (float) $prev < 0.75) && !$bool($in['confirm_large_change'] ?? false)) {
            pay_audit($pdo, $U, 'fx_refused_large_change', $f . '/' . $t, ['ancien' => (float) $prev, 'propose' => $r]);
            g_fail(409, 'Ce taux diffère de plus de 25 % du précédent (' . $prev . '). Vérifiez-le puis renvoyez avec confirm_large_change=true.');
        }
        g_query($pdo, 'INSERT INTO pay_fx_rates (from_cur, to_cur, rate, set_by, note) VALUES (?,?,?,?,?)', [$f, $t, $r, (int) $U['id'], $txt($in['note'] ?? '', 200)]);
        pay_audit($pdo, $U, 'fx_set', $f . '/' . $t, ['rate' => $r]);
        g_json(200, ['ok' => true]);
    }
    case 'fx': g_json(200, ['ok' => true, 'rates' => g_query($pdo, 'SELECT * FROM pay_fx_rates ORDER BY id DESC LIMIT 200')->fetchAll()]);
    case 'tx_list': {
        $w = ['1=1']; $a = [];
        $s = (string) ($_GET['status'] ?? '');
        if ($s === 'reussi') { $w[] = "p.status IN ('PAID','ACKNOWLEDGED','COMPLETED')"; }
        elseif ($s === 'echoue') { $w[] = "p.status IN ('FAILED','EXPIRED','CANCELLED')"; }
        elseif ($s === 'attente') { $w[] = "p.status IN ('INITIATED','PENDING')"; }
        elseif ($s === 'rembourse') { $w[] = "EXISTS (SELECT 1 FROM pay_refunds r WHERE r.payment_id = p.id AND r.status = 'rembourse')"; }
        if (!empty($_GET['country']) && preg_match('/^[A-Za-z]{2}$/', (string) $_GET['country'])) { $w[] = 'p.country = ?'; $a[] = strtoupper((string) $_GET['country']); }
        if (!empty($_GET['operator']) && preg_match('/^[A-Za-z0-9_]{2,10}$/', (string) $_GET['operator'])) { $w[] = 'p.operator = ?'; $a[] = strtoupper((string) $_GET['operator']); }
        $lim = max(1, min(500, (int) ($_GET['limit'] ?? 100)));
        $rows = g_query($pdo, 'SELECT p.id, p.church_id, c.nom AS church, p.country, p.operator, p.phone, p.currency, p.amount, p.status, p.client_ref, p.provider_ref, p.created_at,
            COALESCE((SELECT SUM(r.amount) FROM pay_refunds r WHERE r.payment_id = p.id AND r.status = \'rembourse\'), 0) AS refunded,
            (SELECT COUNT(*) FROM pay_refunds r WHERE r.payment_id = p.id AND r.status = \'demande\') AS refund_pending
            FROM momo_payments p JOIN churches c ON c.id = p.church_id WHERE ' . implode(' AND ', $w) . ' ORDER BY p.id DESC LIMIT ' . $lim, $a)->fetchAll();
        g_json(200, ['ok' => true, 'transactions' => $rows]);
    }
    case 'refund_create': {
        $id = g_int($in['payment_id'] ?? null, 'payment_id');
        $amt = $num($in['amount'] ?? 0, 'Montant', 0.01);
        $reason = $txt($in['reason'] ?? '', 300); if (mb_strlen($reason) < 5) { g_fail(422, 'Motif du remboursement requis.'); }
        // P-02 : le paiement est verrouillé le temps du contrôle du cumul : deux demandes simultanées ne peuvent plus dépasser le montant payé
        g_tx($pdo, function () use ($pdo, $id, $amt, $reason, $U) {
            $p = g_query($pdo, 'SELECT * FROM momo_payments WHERE id = ? FOR UPDATE', [$id])->fetch();
            if (!$p) { g_fail(404, 'Paiement introuvable.'); }
            if (!in_array((string) $p['status'], MOMO_FINAL_OK, true)) { g_fail(409, 'Seul un paiement confirmé par l\'opérateur peut être remboursé.'); }
            $done = (float) g_query($pdo, "SELECT COALESCE(SUM(amount),0) FROM pay_refunds WHERE payment_id = ? AND status IN ('demande','rembourse')", [$id])->fetchColumn();
            if ($amt + $done > (float) $p['amount'] + 0.0001) { g_fail(422, 'Le total des remboursements dépasserait le montant payé (' . $p['amount'] . ' ' . $p['currency'] . ').'); }
            g_query($pdo, 'INSERT INTO pay_refunds (payment_id, church_id, amount, currency, reason, requested_by) VALUES (?,?,?,?,?,?)', [$id, (int) $p['church_id'], $amt, (string) $p['currency'], $reason, (int) $U['id']]);
        });
        pay_audit($pdo, $U, 'refund_request', 'pay#' . $id, ['amount' => $amt]);
        g_json(200, ['ok' => true]);
    }
    case 'refund_done': {
        $id = g_int($in['id'] ?? null, 'id');
        $r = g_query($pdo, 'SELECT * FROM pay_refunds WHERE id = ?', [$id])->fetch();
        if (!$r) { g_fail(404, 'Remboursement introuvable.'); }
        if ($r['status'] !== 'demande') { g_fail(409, 'Déjà traité.'); }
        $st = ($in['status'] ?? '') === 'refuse' ? 'refuse' : 'rembourse';
        $ref = $txt($in['provider_ref'] ?? '', 80); if ($st === 'rembourse' && $ref === '') { g_fail(422, 'Référence du remboursement chez l\'opérateur requise.'); }
        // P-03 : PAY_REFUND_DUAL=1 → le remboursement doit être validé par un AUTRE super administrateur que celui qui l'a demandé
        if (g_env('PAY_REFUND_DUAL', '0') === '1' && (int) $r['requested_by'] === (int) $U['id']) { pay_audit($pdo, $U, 'refund_dual_refused', 'refund#' . $id); g_fail(403, 'Double validation requise : un autre super administrateur doit valider ce remboursement.'); }
        // atomique : changement d'état + contrepassation au grand livre dans la même transaction (tout ou rien)
        g_tx($pdo, function () use ($pdo, $st, $ref, $U, $id, $r) {
            $upd = g_query($pdo, 'UPDATE pay_refunds SET status = ?, provider_ref = ?, done_by = ?, done_at = CURRENT_TIMESTAMP WHERE id = ? AND status = \'demande\'', [$st, $ref !== '' ? $ref : null, (int) $U['id'], $id]);
            if ($upd->rowCount() < 1) { g_fail(409, 'Déjà traité.'); }
            if ($st === 'rembourse') {      // P-07 : contrepassation traçable au grand livre (aucune opération validée n'est effacée)
                $pp = g_query($pdo, 'SELECT * FROM momo_payments WHERE id = ?', [(int) $r['payment_id']])->fetch();
                if ($pp) { pay_ledger_post($pdo, $pp, 'REFUND', (string) $r['amount'], $id); }
            }
        });
        pay_audit($pdo, $U, 'refund_' . $st, 'refund#' . $id, ['ref' => $ref]);
        g_json(200, ['ok' => true, 'note' => $st === 'rembourse' ? 'Remboursement enregistré. Le solde de l\'église n\'est pas modifié automatiquement : passez l\'écriture de régularisation en finance.' : 'Demande refusée.']);
    }
    case 'audit': g_json(200, ['ok' => true, 'audit' => g_query($pdo, 'SELECT a.id, a.action, a.target, a.detail, a.created_at, u.login FROM pay_audit a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT 200')->fetchAll(), 'refunds' => g_query($pdo, 'SELECT * FROM pay_refunds ORDER BY id DESC LIMIT 100')->fetchAll()]);
    default: g_fail(404, 'Action inconnue.');
}
