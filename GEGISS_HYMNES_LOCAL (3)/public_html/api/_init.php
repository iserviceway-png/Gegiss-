<?php
declare(strict_types=1);

/**
 * Localise et charge config/bootstrap.php (hors dossier web), quelle que soit la profondeur
 * d'installation (public_html/api, public_html/domaine/api, …). Variable d'environnement
 * GEGISS_CONFIG_DIR acceptée pour forcer un emplacement.
 */
(static function (): void {
    $forced = getenv('GEGISS_CONFIG_DIR');
    $dirs = $forced ? [$forced] : [];
    $d = __DIR__;
    for ($i = 0; $i < 5; $i++) {
        $d = dirname($d);
        $dirs[] = $d . '/config';
    }
    foreach ($dirs as $dir) {
        if (is_file($dir . '/bootstrap.php')) {
            require_once $dir . '/bootstrap.php';
            return;
        }
    }
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    error_log('[GEGISS] config/bootstrap.php introuvable depuis ' . __DIR__);
    echo '{"ok":false,"error":"Configuration serveur introuvable."}';
    exit;
})();
