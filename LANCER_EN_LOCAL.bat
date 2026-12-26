@echo off
REM GEGISS - test en LOCAL (http://localhost:8080). Ne touche jamais a la base de production.
cd /d "%~dp0"
if not exist ".env" (
  copy "env-templates\local.pgsql.env.example" ".env" >nul
  echo Fichier .env LOCAL cree : APP_ENV=local, base gegiss_local sur cette machine.
  echo Modifiez DB_USER / DB_PASS dans .env si votre PostgreSQL local a un mot de passe.
  pause
)
findstr /b /c:"APP_ENV=local" ".env" >nul || (echo ATTENTION : ce .env n est pas un .env LOCAL ^(APP_ENV=local absent^). Renommez-le puis relancez. & pause & exit /b 1)
echo Ouvrez http://localhost:8080  ^(http, pas https^)
php -S localhost:8080 -t public_html
