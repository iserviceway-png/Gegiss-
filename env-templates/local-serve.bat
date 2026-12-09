@echo off
REM Lance GEGISS LOCAL sur http://localhost:8080 (PHP intégré). Prérequis : PHP 8.1+ (XAMPP : C:\xampp\php ; Laragon : C:\laragon\bin\php\...) dans le PATH,
REM extensions pdo_pgsql et/ou pdo_mysql activées dans php.ini, fichier ..\.env créé depuis .env.example.pgsql ou .env.example.mysql.
cd /d "%~dp0.."
if not exist ".env" (echo Créez d'abord .env : copiez .env.example.pgsql ou .env.example.mysql & pause & exit /b 1)
php -S localhost:8080 -t public_html
