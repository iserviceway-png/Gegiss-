@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PHPX=php
where php >nul 2>nul || set PHPX=C:\xampp\php\php.exe
"%PHPX%" security\scripts\preparer-ressources.php
echo.
echo Termine. Envoyez ensuite sur le serveur : public_html\assets\js\face-sri.js et le dossier public_html\assets\fonts\
pause
