# GEGISS PAY — assistant de configuration (V1.104). Écrit les clés dans le fichier .env (racine du projet), JAMAIS ailleurs.
# Saisie masquée pour les secrets. Sauvegarde .env avant modification. Ne remplace jamais une clé de chiffrement existante.
param([string]$EnvPath = "")
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
if (-not $EnvPath) { $EnvPath = Join-Path $root '.env' }
if (-not (Test-Path $EnvPath)) { Write-Host "Fichier .env introuvable : $EnvPath  (copiez .env.example.pgsql en .env d'abord)" -ForegroundColor Red; exit 1 }
$bak = "$EnvPath.avant-pay-$(Get-Date -Format yyyyMMdd-HHmmss)"; Copy-Item $EnvPath $bak
Write-Host "Sauvegarde du .env : $bak" -ForegroundColor DarkGray
$lines = New-Object System.Collections.Generic.List[string]; (Get-Content $EnvPath -Encoding UTF8) | ForEach-Object { $lines.Add($_) }
function Get-Val($k) { foreach ($l in $lines) { if ($l -match "^\s*$([regex]::Escape($k))=(.*)$") { return $Matches[1] } }; return '' }
function Set-Val($k, $v) {
  if ($v -match "[\r\n]") { throw "Valeur invalide pour $k" }
  for ($i = 0; $i -lt $lines.Count; $i++) { if ($lines[$i] -match "^\s*$([regex]::Escape($k))=") { $lines[$i] = "$k=$v"; return } }
  $lines.Add("$k=$v")
}
function Rnd($n) { $b = New-Object byte[] $n; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); -join ($b | ForEach-Object { $_.ToString('x2') }) }
function Ask($label, $cur = '') { $d = if ($cur) { " [$cur]" } else { '' }; $r = Read-Host "$label$d"; if ($r -eq '') { return $cur } else { return $r.Trim() } }
function AskSecret($label, $curSet) {
  $d = if ($curSet) { ' [déjà défini : Entrée = conserver]' } else { '' }
  $s = Read-Host "$label$d" -AsSecureString
  $p = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)); return $p
}
Write-Host "`n=== GEGISS PAY — configuration ===" -ForegroundColor Cyan
Write-Host "Mode : off (inactif) | sandbox (SIMULATEUR, aucun vrai argent) | live (vrais opérateurs : contrat marchand + essais requis)"
$mode = Ask 'Mode' (Get-Val 'MOMO_MODE'); if (-not $mode) { $mode = 'off' }
if ($mode -notin 'off', 'sandbox', 'live') { Write-Host 'Mode invalide.' -ForegroundColor Red; exit 1 }
if ($mode -eq 'live' -and (Get-Val 'APP_ENV') -eq 'local') { Write-Host "Attention : APP_ENV=local avec MOMO_MODE=live. Faites d'abord vos essais en sandbox." -ForegroundColor Yellow }
Set-Val 'MOMO_MODE' $mode
$pub = Ask "Adresse publique HTTPS du site (sans / final, ex. https://gegiss.exemple.org)" (Get-Val 'MOMO_PUBLIC_BASE'); Set-Val 'MOMO_PUBLIC_BASE' $pub.TrimEnd('/')
if (-not (Get-Val 'MOMO_DATA_KEY')) { Set-Val 'MOMO_DATA_KEY' (Rnd 32); Write-Host "Clé MOMO_DATA_KEY générée (ne jamais la perdre : elle chiffre les numéros enregistrés)." -ForegroundColor Green }
else { Write-Host 'MOMO_DATA_KEY existante conservée.' -ForegroundColor DarkGray }
if ($mode -eq 'sandbox' -and -not (Get-Val 'MOMO_SANDBOX_SECRET')) { Set-Val 'MOMO_SANDBOX_SECRET' (Rnd 24) }
$ops = @(@('MPESA', 'M-Pesa (Vodacom)'), @('ORANGE', 'Orange Money'), @('AIRTEL', 'Airtel Money'))
if ($mode -eq 'live') {
  foreach ($o in $ops) {
    $c = $o[0]; Write-Host "`n--- $($o[1]) ---" -ForegroundColor Cyan
    $en = Ask "Activer $c ? (o/n)" $(if ((Get-Val "MOMO_${c}_ENABLED") -eq '1') { 'o' } else { 'n' })
    if ($en -notmatch '^[oOyY]') { Set-Val "MOMO_${c}_ENABLED" '0'; continue }
    Set-Val "MOMO_${c}_ENABLED" '1'
    if ($c -eq 'AIRTEL') { Set-Val 'MOMO_AIRTEL_BASE_URL' (Ask 'URL de base API Airtel' (Get-Val 'MOMO_AIRTEL_BASE_URL')) }
    Set-Val "MOMO_${c}_INIT_URL" (Ask 'URL d''initiation du paiement (fournie par l''opérateur/agrégateur)' (Get-Val "MOMO_${c}_INIT_URL"))
    Set-Val "MOMO_${c}_STATUS_URL" (Ask 'URL de statut (avec {ref}, contre-vérification serveur à serveur)' (Get-Val "MOMO_${c}_STATUS_URL"))
    $mth = Ask 'Authentification : 1 = clé API (token), 2 = OAuth2 (client id / secret)' '1'
    if ($mth -eq '2') {
      Set-Val "MOMO_${c}_AUTH_URL" (Ask 'URL du jeton OAuth2' (Get-Val "MOMO_${c}_AUTH_URL"))
      Set-Val "MOMO_${c}_CLIENT_ID" (Ask 'Client ID' (Get-Val "MOMO_${c}_CLIENT_ID"))
      $cs = AskSecret 'Client secret' ((Get-Val "MOMO_${c}_CLIENT_SECRET") -ne ''); if ($cs) { Set-Val "MOMO_${c}_CLIENT_SECRET" $cs }
    } else {
      $k = AskSecret 'Clé API / token' ((Get-Val "MOMO_${c}_API_KEY") -ne ''); if ($k) { Set-Val "MOMO_${c}_API_KEY" $k }
    }
    $ws = AskSecret 'Secret de signature des notifications (webhook) — vide = en générer un' ((Get-Val "MOMO_${c}_WEBHOOK_SECRET") -ne '')
    if ($ws) { Set-Val "MOMO_${c}_WEBHOOK_SECRET" $ws } elseif (-not (Get-Val "MOMO_${c}_WEBHOOK_SECRET")) { Set-Val "MOMO_${c}_WEBHOOK_SECRET" (Rnd 24); Write-Host '   Secret webhook généré : communiquez-le à l''opérateur (il est dans le .env).' -ForegroundColor Green }
    Set-Val "MOMO_PREFIXES_${c}" (Ask 'Préfixes de numéros acceptés (ex. 81,82,83 ; * = aucun contrôle)' $(if (Get-Val "MOMO_PREFIXES_${c}") { Get-Val "MOMO_PREFIXES_${c}" } else { '*' }))
    if ($pub) { Write-Host "   URL de rappel à déclarer chez l'opérateur : $pub/api/momo_webhook.php?op=$c" -ForegroundColor Yellow }
  }
} else { foreach ($o in $ops) { if ((Get-Val "MOMO_$($o[0])_ENABLED") -eq '') { Set-Val "MOMO_$($o[0])_ENABLED" '0' } } }
[IO.File]::WriteAllLines($EnvPath, $lines, (New-Object Text.UTF8Encoding($false)))
Write-Host "`n.env mis à jour. Redémarrez le serveur PHP (fermez puis relancez local-serve), puis ouvrez Finance > Gegiss Pay > Connexions : l'état de chaque opérateur s'y affiche." -ForegroundColor Green
Write-Host "Aucun secret n'a été affiché ni envoyé nulle part. Sauvegarde : $bak"
