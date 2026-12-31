<?php
declare(strict_types=1);
/* GEGISS — plan du site (public). Adresse de base : PUBLIC_URL (ex. https://gegiss.org) sinon l'hôte de la requête (validé). */
$base = rtrim((string) (getenv('PUBLIC_URL') ?: ''), '/');
if ($base === '' || !preg_match('#^https://[a-z0-9.-]+(:\d+)?$#i', $base)) {
    $h = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    $base = preg_match('/^[a-z0-9.-]+(:\d+)?$/', $h) ? 'https://' . $h : 'https://localhost';
}
$pages = ['' => '1.0', 'confidentialite.html' => '0.3'];
header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=3600');
header('Vary: Host');
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
foreach ($pages as $p => $prio) { echo '  <url><loc>' . htmlspecialchars($base . '/' . $p, ENT_XML1) . '</loc><priority>' . $prio . '</priority></url>' . "\n"; }
echo '</urlset>' . "\n";
