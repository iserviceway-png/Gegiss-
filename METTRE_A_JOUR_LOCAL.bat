@echo off
setlocal enableextensions
REM ============================================================================
REM  GEGISS - MISE A JOUR LOCALE (sans GitHub, sans Git, aucune question)
REM  A placer dans le dossier local de l'application (n'importe quel dossier, meme vide).
REM  Double-clic : il cherche le zip GEGISS*.zip le plus recent (dans ce dossier, sinon dans Telechargements),
REM  garde une copie de securite de l'ancienne version, puis met a jour les fichiers ici.
REM  JAMAIS touches : votre .env, vos donnees, vos fichiers qui ne sont pas dans le zip. Rien n'est supprime.
REM ============================================================================
cd /d "%~dp0"
echo.
echo === GEGISS : mise a jour locale ===
set "ZIP="
for /f "delims=" %%Z in ('powershell -NoProfile -Command "$s=[datetime]'2000-01-01'; if(Test-Path '.derniere_maj'){$s=(Get-Item '.derniere_maj').LastWriteTime}; Get-ChildItem -LiteralPath '.',(Join-Path $env:USERPROFILE 'Downloads') -Filter 'GEGISS*.zip' -ErrorAction SilentlyContinue ^| Where-Object {$_.LastWriteTime -gt $s} ^| Sort-Object LastWriteTime -Descending ^| Select-Object -First 1 -ExpandProperty FullName"') do set "ZIP=%%Z"
if not defined ZIP (
  echo.
  echo Aucun nouveau zip GEGISS*.zip trouve ^(ni dans ce dossier, ni dans Telechargements^), ou il est deja applique.
  echo Placez le nouveau zip a cote de ce fichier puis relancez.
  pause
  exit /b 0
)
echo Nouvelle version : %ZIP%

REM --- copie de securite de l'ancienne version (dossiers de l'application uniquement) ---
for /f "delims=" %%T in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd_HHmm"') do set "STAMP=%%T"
if exist "public_html" (
  echo Sauvegarde de l'ancienne version dans _sauvegardes_maj\%STAMP% ...
  robocopy "public_html" "_sauvegardes_maj\%STAMP%\public_html" /E /R:1 /W:1 /NFL /NDL /NP >nul
  if exist "config" robocopy "config" "_sauvegardes_maj\%STAMP%\config" /E /R:1 /W:1 /NFL /NDL /NP >nul
)

REM --- decompression ---
if exist "%TEMP%\gegiss_maj" rmdir /s /q "%TEMP%\gegiss_maj"
powershell -NoProfile -Command "Expand-Archive -LiteralPath '%ZIP%' -DestinationPath '%TEMP%\gegiss_maj' -Force"
if errorlevel 1 ( echo ERREUR : zip illisible. Rien n'a ete modifie. & pause & exit /b 1 )
set "SRC=%TEMP%\gegiss_maj\GEGISS_VERSION_STABLE_SECURISEE"
if not exist "%SRC%\public_html" set "SRC=%TEMP%\gegiss_maj"
if not exist "%SRC%\public_html" ( echo ERREUR : ce zip ne contient pas l'application GEGISS. Rien n'a ete modifie. & pause & exit /b 1 )

REM --- mise a jour (copie par-dessus ; .env, donnees, sauvegardes et ce fichier sont exclus) ---
robocopy "%SRC%" "%CD%" /E /XD .git node_modules _sauvegardes_maj /XF .env .env.* METTRE_A_JOUR_LOCAL.bat METTRE_A_JOUR_GITHUB.bat .derniere_maj portail-public.json *.zip /R:1 /W:1 /NFL /NDL /NP >nul
if errorlevel 8 ( echo ERREUR pendant la copie. Restaurez au besoin depuis _sauvegardes_maj\%STAMP%. & pause & exit /b 1 )
if not exist "public_html\portail-public.json" if exist "%SRC%\public_html\portail-public.json" copy "%SRC%\public_html\portail-public.json" "public_html\portail-public.json" >nul
>".derniere_maj" echo %date% %time%
rmdir /s /q "%TEMP%\gegiss_maj"

REM --- preparation face-api / police (une fois ; internet requis) ---
if exist "PREPARER_RESSOURCES.bat" (
  findstr /c:"sha384" "public_html\assets\js\face-sri.js" >nul 2>&1 || call PREPARER_RESSOURCES.bat
)

REM --- premier usage : cree le .env LOCAL s'il n'existe pas ---
if not exist ".env" if exist "env-templates\local.pgsql.env.example" (
  copy "env-templates\local.pgsql.env.example" ".env" >nul
  echo Fichier .env LOCAL cree ^(APP_ENV=local^). Verifiez DB_USER / DB_PASS dans .env si besoin.
)

echo.
echo TERMINE : l'application de ce dossier est a jour.
echo Pour la lancer : LANCER_EN_LOCAL.bat, puis ouvrez http://localhost:8080
echo Ancienne version conservee dans _sauvegardes_maj\%STAMP%
pause
