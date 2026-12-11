<?php
declare(strict_types=1);

/**
 * GEGISS PAY (V1.71) — Paiements Mobile Money : API du module (M-Pesa, Orange Money, Airtel Money).
 * Toutes les requêtes portent le jeton d'application (Bearer). Puis :
 *
 * Côté MEMBRE (X-Member-Token) :
 *   GET  a=config                       → mode, opérateurs, devises, catégories, numéros enregistrés
 *   POST a=wallet_add {operator,phone} / wallet_primary {id} / wallet_remove {id}
 *   POST a=initiate {wallet_id|operator+phone, currency, dime, offrande, other, other_category, label, idempotency_key}
 *   GET  a=status&id=  · GET a=mine · POST a=cancel {id}
 *   GET  a=declaration_form&id=  · POST a=declare {id, dime, offrande, other, note, certify}
 *   GET  a=receipt&id=  · GET a=notifs · POST a=notifs_read
 *   POST a=sandbox_complete {id, outcome}   (SIMULATEUR uniquement : refusé hors MOMO_MODE=sandbox)
 * Côté TRÉSORERIE (X-User-Token, droit « finance », église imposée) :
 *   GET  a=staff_overview · staff_list · staff_alerts · staff_stats · staff_reconcile · staff_receipt&id=
 *   POST a=staff_ack {id} · staff_settlement {…} · staff_review_close {id,note} · staff_category {code,label,active}
 * Le webhook des opérateurs est dans momo_webhook.php (authentifié par signature, pas par jeton d'application).
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/memberauth.php';
require_once dirname(__DIR__, 2) . '/config/momo.php';

$method = g_boot(['GET', 'POST']);
g_require_auth();
$pdo = g_db();
$act = (string) ($_GET['a'] ?? '');
$in = $method === 'POST' ? g_input() : [];
$qid = static fn (): int => ctype_digit((string) ($_GET['id'] ?? ($GLOBALS['in']['id'] ?? ''))) ? (int) ($_GET['id'] ?? $GLOBALS['in']['id']) : g_fail(422, 'Identifiant invalide.');

/* ───────────── Côté TRÉSORERIE ───────────── */
if (str_starts_with($act, 'staff_')) {
    $U = ua_user($pdo);
    $write = in_array($act, ['staff_ack', 'staff_settlement', 'staff_review_close', 'staff_category'], true);
    if ($write !== ($method === 'POST')) { g_fail(405, 'Méthode non autorisée pour cette action.'); }
    ua_require($U, 'finance', $write ? 'add' : 'view');
    $cid = ua_church_scope($U, $_GET['church_id'] ?? ($in['church_id'] ?? null));
    if ($cid === null) { g_fail(422, 'church_id requis.'); }
    $in['church_id'] = $cid;
    momo_sweep($pdo, $cid);
    switch ($act) {
        case 'staff_overview': g_json(200, ['ok' => true, 'overview' => momo_overview(), 'categories' => momo_categories($pdo, $cid, false), 'currencies' => GEGISS_CURRENCIES]);
        case 'staff_list':     g_json(200, ['ok' => true, 'payments' => momo_list($pdo, $cid, $_GET)]);
        case 'staff_alerts':   g_json(200, ['ok' => true] + momo_alerts($pdo, $cid, (int) ($_GET['after'] ?? 0)));
        case 'staff_stats':    g_json(200, ['ok' => true, 'stats' => momo_stats($pdo, $cid, $_GET['from'] ?? null, $_GET['to'] ?? null)]);
        case 'staff_reconcile': g_json(200, ['ok' => true] + momo_reconcile($pdo, $cid));
        case 'staff_receipt':
            $p = g_query($pdo, 'SELECT * FROM momo_payments WHERE id = ? AND church_id = ?', [$qid(), $cid])->fetch();
            if (!$p) { g_fail(404, 'Paiement introuvable.'); }
            g_json(200, ['ok' => true, 'receipt' => momo_receipt($pdo, $p)]);
        case 'staff_ack':
            $r = momo_acknowledge($pdo, $U, g_int($in['id'] ?? null, 'id'));
            g_json(200, ['ok' => true, 'already' => $r['already'], 'status' => $r['payment']['status']]);
        case 'staff_settlement': g_json(200, ['ok' => true] + momo_settlement_add($pdo, $U, $in));
        case 'staff_review_close': g_json(200, ['ok' => true] + momo_review_close($pdo, $U, g_int($in['id'] ?? null, 'id'), (string) ($in['note'] ?? '')));
        case 'staff_category': g_json(200, ['ok' => true, 'categories' => momo_category_save($pdo, $U, $in)]);
    }
    g_fail(404, 'Action inconnue.');
}

/* ───────────── Côté MEMBRE ───────────── */
$M = ma_member($pdo);
require_once dirname(__DIR__, 2) . '/config/transferlock.php';
if (!in_array($act, ['mine', 'receipt'], true)) { tl_guard($pdo, (int) $M['id']); }   // MAJ 06/12 : transféré = aucun paiement ; reçus passés consultables
if (momo_mode() === 'off' && !in_array($act, ['config', 'mine', 'notifs', 'notifs_read', 'receipt'], true)) { g_fail(503, 'Ce service n\'est pas encore configuré, merci d\'entrer en contact avec l\'administrateur système.'); }
momo_sweep($pdo, (int) $M['church_id']);

$own = function (int $id) use ($pdo, $M): array {
    $p = g_query($pdo, 'SELECT * FROM momo_payments WHERE id = ? AND member_id = ? AND church_id = ?', [$id, (int) $M['id'], (int) $M['church_id']])->fetch();
    if (!$p) { g_fail(404, 'Paiement introuvable.'); }       // jamais de fuite : un paiement d'un autre membre est « introuvable »
    return $p;
};

switch ($act) {
    case 'config':
        g_json(200, ['ok' => true, 'mode' => momo_mode(), 'sandbox' => momo_mode() === 'sandbox', 'operators' => ($pc = pay_member_cfg($pdo, (int) $M['church_id']))['operators'], 'currencies' => $pc['currencies'], 'country' => $pc['country'], 'ops_info' => $pc['ops_info'],
            'categories' => momo_categories($pdo, (int) $M['church_id']), 'wallets' => momo_wallets($pdo, $M), 'max_amount' => $pc['max_amount'], 'ttl' => momo_ttl()]);
    case 'wallet_add':     g_json(200, ['ok' => true, 'wallets' => momo_wallet_add($pdo, $M, $in)]);
    case 'wallet_primary': g_json(200, ['ok' => true, 'wallets' => momo_wallet_primary($pdo, $M, g_int($in['id'] ?? null, 'id'))]);
    case 'wallet_remove':  g_json(200, ['ok' => true, 'wallets' => momo_wallet_remove($pdo, $M, g_int($in['id'] ?? null, 'id'))]);
    case 'initiate':
        if ($method !== 'POST') { g_fail(405, 'POST requis.'); }
        $r = momo_initiate($pdo, $M, $in);
        g_json(200, ['ok' => true] + $r);
    case 'status':
        $p = $own($qid());
        $o = ['ok' => true, 'payment' => momo_view($p)];
        if ($p['status'] === 'ACKNOWLEDGED') { $o['form'] = momo_declaration_form($pdo, $M, $p); }
        g_json(200, $o);
    case 'mine':           g_json(200, ['ok' => true] + momo_mine($pdo, $M));
    case 'cancel':         g_json(200, ['ok' => true, 'payment' => momo_view(momo_cancel($pdo, $M, g_int($in['id'] ?? null, 'id')))]);
    case 'declaration_form':
        $p = $own($qid());
        if ($p['status'] !== 'ACKNOWLEDGED') { g_fail(409, 'Le formulaire est disponible après l\'accusé de réception du trésorier.'); }
        g_json(200, ['ok' => true, 'form' => momo_declaration_form($pdo, $M, $p), 'categories' => momo_categories($pdo, (int) $M['church_id'], false)]);
    case 'declare':
        $r = momo_declare($pdo, $M, g_int($in['id'] ?? null, 'id'), $in);
        g_json(200, ['ok' => true, 'already' => $r['already'], 'payment' => momo_view($r['payment'])]);
    case 'receipt':        g_json(200, ['ok' => true, 'receipt' => momo_receipt($pdo, $own($qid()))]);
    case 'notifs':
        $rows = g_query($pdo, "SELECT id, type, title, message, is_read, created_at, detail FROM member_notifications WHERE member_id = ? AND source = 'momo' ORDER BY id DESC LIMIT 30", [(int) $M['id']])->fetchAll();
        g_json(200, ['ok' => true, 'notifications' => array_map(fn ($r) => ['id' => (int) $r['id'], 'type' => $r['type'], 'title' => $r['title'], 'message' => $r['message'], 'read' => (bool) $r['is_read'], 'at' => $r['created_at'], 'payment_id' => (json_decode((string) $r['detail'], true)['payment_id'] ?? null)], $rows)]);
    case 'notifs_read':
        g_query($pdo, "UPDATE member_notifications SET is_read = " . (g_is_pg($pdo) ? 'TRUE' : '1') . " WHERE member_id = ? AND source = 'momo'", [(int) $M['id']]);
        g_json(200, ['ok' => true]);
    case 'sandbox_complete':
        if (momo_mode() !== 'sandbox') { g_security_log('momo_sandbox_refused'); g_fail(403, 'Simulateur indisponible : seul l\'opérateur peut confirmer un paiement réel.'); }
        $p = $own(g_int($in['id'] ?? null, 'id'));
        $out = (string) ($in['outcome'] ?? 'success');
        $sw = MomoSandbox::signedWebhook(['event_id' => 'sbx-' . bin2hex(random_bytes(8)), 'reference' => $p['client_ref'], 'provider_ref' => $p['provider_ref'], 'status' => $out === 'success' ? 'PAID' : 'FAILED',
            'amount' => $p['amount'], 'currency' => trim((string) $p['currency']), 'fee' => $out === 'success' ? number_format((float) $p['amount'] * 0.01, 2, '.', '') : null]);
        $r = momo_handle_webhook($pdo, (string) $p['operator'], $sw['raw'], $sw['headers'], []);
        g_json(200, ['ok' => true, 'outcome' => $r['outcome'], 'simulated' => true]);
}
g_fail(404, 'Action inconnue.');
