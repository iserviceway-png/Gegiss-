@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PHPX=php
where php >nul 2>nul || set PHPX=C:\xampp\php\php.exe
echo === GEGISS : reinitialiser le mot de passe d'un compte existant ===
echo.
set /p DB_HOST=Hote Supabase (pooler) :
set /p DB_USER=Utilisateur (postgres.xxxx) :
set /p DB_PASS=Mot de passe base :
set DB_DRIVER=pgsql
set APP_ENV=production
set DB_PORT=5432
set DB_NAME=postgres
set DB_SSLMODE=require
echo.
set LOGIN=admin.gegiss
set /p LOGIN=Identifiant du compte [admin.gegiss] :
echo.
echo Nouveau mot de passe : 12 caracteres minimum, avec au moins UNE minuscule,
echo UNE MAJUSCULE et UN chiffre. Il s'affiche pendant la saisie : c'est normal.
set /p GEGISS_ADMIN_PW=Nouveau mot de passe :
"%PHPX%" security\scripts\reset-password.php --login=%LOGIN%
set GEGISS_ADMIN_PW=
echo.
pause
