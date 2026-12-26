@echo off
title GEGISS SERVEUR
cd /d "%~dp0"
set MANQUE=0
for %%F in (auth donnees tresorerie finances visiteurs baptemes relay) do if not exist "public_html\api\%%F.php" (
  echo MANQUANT : public_html\api\%%F.php
  set MANQUE=1
)
if "%MANQUE%"=="0" goto demarre
echo.
echo Dossier actuel : %CD%
echo Recherche des autres copies sur le disque D, patientez...
where /r D:\ tresorerie.php
echo.
echo PRENEZ UNE PHOTO de cette fenetre, puis appuyez sur une touche.
pause
:demarre
rem Ferme les anciens serveurs PHP
taskkill /F /IM php.exe >nul 2>&1
echo.
if "%MANQUE%"=="0" echo TOUS LES FICHIERS SONT PRESENTS.
echo Dossier servi : %CD%\public_html
echo Laissez cette fenetre ouverte. Adresse : http://localhost:8000
start "" cmd /c "timeout /t 3 >nul & start http://localhost:8000"
"C:\xampp\php\php.exe" -S localhost:8000 -t "%~dp0public_html"
pause
exit /b
