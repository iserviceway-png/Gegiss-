@echo off
REM Crée la base LOCALE gegiss_local avec MySQL (XAMPP/Laragon). Usage : outils\local-creer-base.bat   (mot de passe root : variable MYSQL_PWD)
cd /d "%~dp0.."
set DB=gegiss_local
mysql -uroot -e "DROP DATABASE IF EXISTS %DB%; CREATE DATABASE %DB% CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci" || goto :err
for %%f in (gegiss_full 04_audit_triggers 06_courrier_circuit 07_courrier_roles_delegations 09_courrier_fonctions_supervision 10_members_legacy_par_eglise) do (
  echo   %%f & mysql -uroot %DB% < database\mysql\%%f.mysql.sql || goto :err )
echo Base locale %DB% prete. Creez l'administrateur : php security\scripts\create-admin.php
exit /b 0
:err
echo ECHEC & exit /b 1
