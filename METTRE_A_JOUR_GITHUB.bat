@echo off
setlocal enableextensions
REM ============================================================================
REM  GEGISS - MISE A JOUR AUTOMATIQUE DE GITHUB (un seul double-clic, aucune question)
REM  A placer DANS LE DOSSIER GITHUB du projet (celui qui contient .git, config, public_html).
REM  Il fait tout seul :
REM    1) s'il trouve un nouveau zip GEGISS*.zip (dans ce dossier ou dans Telechargements),
REM       il le decompresse et copie les fichiers ici (rien n'est supprime, .env jamais touche)
REM    2) prepare face-api / police si besoin
REM    3) enregistre (commit) et envoie (push) sur GitHub  ->  Render redeploie ensuite
REM ============================================================================
cd /d "%~dp0"
if not exist ".git" (
  echo.
  echo ERREUR : ce fichier doit etre place DANS le dossier GitHub du projet ^(celui qui contient le dossier cache .git^).
  echo Dans GitHub Desktop : menu Repository ^> Show in Explorer, puis collez ce fichier la.
  pause
  exit /b 1
)

echo.
echo === 1/3  Recherche d'une nouvelle version ===
set "ZIP="
for /f "delims=" %%Z in ('powershell -NoProfile -Command "$s=[datetime]'2000-01-01'; if(Test-Path '.derniere_maj'){$s=(Get-Item '.derniere_maj').LastWriteTime}; Get-ChildItem -LiteralPath '.',(Join-Path $env:USERPROFILE 'Downloads') -Filter 'GEGISS*.zip' -ErrorAction SilentlyContinue ^| Where-Object {$_.LastWriteTime -gt $s} ^| Sort-Object LastWriteTime -Descending ^| Select-Object -First 1 -ExpandProperty FullName"') do set "ZIP=%%Z"
if defined ZIP (
  echo Nouvelle version trouvee : %ZIP%
  set "TMPD=%TEMP%\gegiss_maj"
  if exist "%TEMP%\gegiss_maj" rmdir /s /q "%TEMP%\gegiss_maj"
  powershell -NoProfile -Command "Expand-Archive -LiteralPath '%ZIP%' -DestinationPath '%TEMP%\gegiss_maj' -Force"
  if errorlevel 1 ( echo ERREUR : zip illisible. & pause & exit /b 1 )
  set "SRC=%TEMP%\gegiss_maj\GEGISS_VERSION_STABLE_SECURISEE"
  if not exist "%TEMP%\gegiss_maj\GEGISS_VERSION_STABLE_SECURISEE\public_html" set "SRC=%TEMP%\gegiss_maj"
  robocopy "%TEMP%\gegiss_maj\GEGISS_VERSION_STABLE_SECURISEE" "%CD%" /E /XD .git node_modules /XF .env .env.* METTRE_A_JOUR_GITHUB.bat .derniere_maj /R:1 /W:1 /NFL /NDL /NP >nul
  if errorlevel 8 ( echo ERREUR pendant la copie. Rien n'a ete envoye. & pause & exit /b 1 )
  >".derniere_maj" echo %date% %time%
  findstr /x /c:".derniere_maj" ".git\info\exclude" >nul 2>&1 || >>".git\info\exclude" echo .derniere_maj
  rmdir /s /q "%TEMP%\gegiss_maj"
  echo Fichiers mis a jour.
) else (
  echo Aucun nouveau zip : on envoie les modifications deja presentes dans ce dossier.
)

echo.
echo === 2/3  Preparation face-api / police ===
if exist "PREPARER_RESSOURCES.bat" (
  findstr /c:"sha384" "public_html\assets\js\face-sri.js" >nul 2>&1 || call PREPARER_RESSOURCES.bat
)

echo.
echo === 3/3  Envoi sur GitHub ===
set "GIT="
where git >nul 2>&1 && set "GIT=git"
if not defined GIT (
  for /d %%D in ("%LOCALAPPDATA%\GitHubDesktop\app-*") do (
    if exist "%%D\resources\app\git\cmd\git.exe" set "GIT=%%D\resources\app\git\cmd\git.exe"
  )
)
if not defined GIT (
  echo Git introuvable. Les fichiers sont a jour ici : ouvrez GitHub Desktop, ecrivez un titre dans "Summary",
  echo cliquez "Commit to main" puis "Push origin".
  pause
  exit /b 0
)
"%GIT%" add -A
"%GIT%" commit -m "Mise a jour GEGISS %date% %time%"
if errorlevel 1 (
  echo Rien de nouveau a envoyer : GitHub est deja a jour.
  pause
  exit /b 0
)
"%GIT%" push
if errorlevel 1 (
  echo.
  echo L'envoi automatique a echoue ^(connexion GitHub demandee ?^). Ouvrez GitHub Desktop :
  echo les changements y sont, cliquez "Push origin" ^(ou "Fetch origin" puis "Push origin"^).
) else (
  echo.
  echo TERMINE : GitHub est a jour. Render va redeployer ^(onglet Events de votre service^).
)
pause
