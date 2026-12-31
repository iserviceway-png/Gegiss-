# GEGISS - configuration du serveur TURN (relais audio pour reunions et appels). Les identifiants restent sur cet ordinateur (config\turn.ini).
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Write-Host ''
Write-Host '=== GEGISS : serveur TURN (son des reunions en ligne) ===' -ForegroundColor Cyan
Write-Host 'Il faut un service TURN (ex. Metered, Twilio, Cloudflare) ou votre propre coturn.'
Write-Host 'Le fournisseur vous donne : des adresses turn:..., un nom d utilisateur et un mot de passe.'
Write-Host ''
$u = Read-Host 'Adresses TURN separees par des virgules (ex. turn:global.relay.metered.ca:80,turns:global.relay.metered.ca:443?transport=tcp)'
$n = Read-Host 'Nom d utilisateur TURN'
$sec = Read-Host 'Mot de passe TURN (saisie masquee)' -AsSecureString
$pw = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))
if (-not $u -or -not $n -or -not $pw) { Write-Host 'Il manque une information : rien n a ete ecrit.' -ForegroundColor Yellow; exit 1 }
$ini = "TURN_URLS=$u`r`nTURN_USERNAME=$n`r`nTURN_PASSWORD=$pw`r`n"
$dest = Join-Path $root 'config\turn.ini'
[IO.File]::WriteAllText($dest, $ini, (New-Object Text.UTF8Encoding($false)))
Write-Host "Ecrit : $dest" -ForegroundColor Green
Write-Host 'Sur Render : ajoutez TURN_URLS, TURN_USERNAME, TURN_PASSWORD dans Environment (et CALLS_ENABLED=1).' -ForegroundColor Cyan
