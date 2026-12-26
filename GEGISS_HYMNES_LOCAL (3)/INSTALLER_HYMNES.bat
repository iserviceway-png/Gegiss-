@echo off
title GEGISS - Installer Gegiss Hymnes (local)
cd /d "%~dp0"
if not exist "%~dp0installer.ps1" goto manque
if not exist "%~dp0fichiers\gegiss-hymnes.html" goto manque
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0installer.ps1"
echo.
pause
exit /b 0
:manque
echo Extrayez d'abord TOUT le ZIP, puis relancez ce fichier.
pause
exit /b 1
