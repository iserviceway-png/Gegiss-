<?php
declare(strict_types=1);

/**
 * GEGISS PAY (V1.71) — Réception des notifications (webhooks) des opérateurs Mobile Money.
 * POST /api/momo_webhook.php?op=MPESA|ORANGE|AIRTEL
 * Pas de jeton d'application ici : l'opérateur ne peut pas en porter. L'authenticité est prouvée par la signature (HMAC) ou le jeton d'URL
 * secret propre à l'opérateur, puis — en production — par une contre-vérification serveur à serveur auprès de l'opérateur.
 * Réponses : 200 traité/ignoré · 401 signature fausse · 404 module inactif · 429 trop de requêtes · 503 contre-vérification indisponible (l'opérateur réessaiera).
 */
require __DIR__ . '/_init.php';
require_once dirname(__DIR__, 2) . '/config/momo.php';

g_boot(['POST']);
if (g_rate_count('momo_wh_' . g_client_ip(), 60, true) > 300) { header('Retry-After: 60'); g_fail(429, 'Trop de requêtes.'); }
$raw = file_get_contents('php://input', false, null, 0, 65537);
if ($raw === false || $raw === '' || strlen($raw) > 65536) { g_fail(400, 'Corps invalide.'); }
$headers = function_exists('getallheaders') ? (getallheaders() ?: []) : [];
if (!$headers) { foreach ($_SERVER as $k => $v) { if (str_starts_with($k, 'HTTP_')) { $headers[str_replace('_', '-', substr($k, 5))] = $v; } } }
$op = strtoupper(preg_replace('/[^A-Za-z]/', '', (string) ($_GET['op'] ?? '')) ?? '');
$pdo = g_db();
$r = momo_handle_webhook($pdo, $op, $raw, $headers, $_GET);
g_json($r['http'], ['ok' => $r['http'] === 200, 'outcome' => $r['outcome']]);
