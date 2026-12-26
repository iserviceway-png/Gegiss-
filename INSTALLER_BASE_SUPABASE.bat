@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PHPX=php
where php >nul 2>nul || set PHPX=C:\xampp\php\php.exe
set /p DB_HOST=Hote Supabase (pooler) :
set /p DB_USER=Utilisateur (postgres.xxxx) :
set /p DB_PASS=Mot de passe base :
set DB_PORT=5432
set DB_NAME=postgres
set DB_SSLMODE=require
echo.
echo 1/2 Installation de la base...
"%PHPX%" security\scripts\installer-base.php
if errorlevel 1 goto fin
echo.
echo 2/2 Creation du compte administrateur...
set /p LOGIN=Identifiant admin :
set /p NOM=Nom complet :
"%PHPX%" security\scripts\create-admin.php --login=%LOGIN% --name="%NOM%" --super
:fin
echo.
pause
