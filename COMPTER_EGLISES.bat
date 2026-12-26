@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PHPX=php
where php >nul 2>nul || set PHPX=C:\xampp\php\php.exe
echo === GEGISS : compter les eglises et les fiches membres de la base (lecture seule) ===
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
"%PHPX%" security\scripts\reset-password.php --eglises
echo.
pause
