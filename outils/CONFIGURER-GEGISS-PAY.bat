@echo off
REM Lance l'assistant de configuration Gegiss Pay (saisie masquée des clés API / tokens, écriture dans .env).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0gegiss-pay-config.ps1"
pause
