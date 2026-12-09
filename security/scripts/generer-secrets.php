<?php
// Usage : php security/scripts/generer-secrets.php  — affiche des secrets neufs (à coller dans .env). N'écrit rien.
foreach (['API_TOKEN' => 48, 'FED_TOKEN_SECRET' => 48, 'BACKUP_ENC_KEY' => 32, 'DB_PASSWORD' => 24, 'TURN_SECRET' => 32] as $k => $n) {
    echo $k . '=' . rtrim(strtr(base64_encode(random_bytes($n)), '+/', '-_'), '=') . "\n";
}
