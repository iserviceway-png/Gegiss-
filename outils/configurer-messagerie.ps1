# GEGISS - configuration de la messagerie (SMTP, TLS). Le mot de passe est saisi ICI, sur votre ordinateur : il n'est jamais envoye ailleurs.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Write-Host ''
Write-Host '=== GEGISS : messagerie (envoi des codes et e-mails) ===' -ForegroundColor Cyan
Write-Host 'Exemple Brevo : serveur smtp-relay.brevo.com, port 587, securite tls.'
Write-Host "Identifiant et cle SMTP : Brevo > SMTP et API > SMTP (pas votre mot de passe de compte)."
Write-Host ''
$h = Read-Host 'Serveur SMTP [smtp-relay.brevo.com]'; if (-not $h) { $h = 'smtp-relay.brevo.com' }
$p = Read-Host 'Port [587]'; if (-not $p) { $p = '587' }
$s = Read-Host 'Securite tls (port 587) ou ssl (port 465) [tls]'; if (-not $s) { $s = 'tls' }
$u = Read-Host 'Identifiant SMTP'
$sec = Read-Host 'Cle / mot de passe SMTP (saisie masquee)' -AsSecureString
$pw = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))
$f = Read-Host 'Adresse expediteur (celle validee chez Brevo)'
if (-not $h -or -not $u -or -not $pw -or -not $f) { Write-Host 'Il manque une information : rien n''a ete ecrit.' -ForegroundColor Yellow; exit 1 }
if ($pw -match '[\r\n]') { Write-Host 'Mot de passe invalide.' -ForegroundColor Red; exit 1 }
$ini = "COURRIER_MAIL_TRANSPORT=smtp`r`nSMTP_HOST=$h`r`nSMTP_PORT=$p`r`nSMTP_SECURE=$s`r`nSMTP_USER=$u`r`nSMTP_PASS=$pw`r`nCOURRIER_MAIL_FROM=$f`r`n"
$dest = Join-Path $root 'config\messagerie.ini'
[IO.File]::WriteAllText($dest, $ini, (New-Object Text.UTF8Encoding($false)))
Write-Host "Ecrit : $dest" -ForegroundColor Green
$t = Read-Host 'Adresse e-mail pour recevoir un TEST (laisser vide pour passer)'
if ($t) {
  $php = 'php'; if (-not (Get-Command php -ErrorAction SilentlyContinue)) { $php = 'C:\xampp\php\php.exe' }
  & $php (Join-Path $root 'outils\test-messagerie.php') $t
}
Write-Host ''
Write-Host 'Sur Render : ajoutez les memes valeurs dans Environment (SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, COURRIER_MAIL_FROM, COURRIER_MAIL_TRANSPORT=smtp).' -ForegroundColor Cyan
