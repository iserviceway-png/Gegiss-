#!/usr/bin/env bash
# Lance GEGISS LOCAL sur http://localhost:8080 (PHP intégré). Prérequis : php 8.1+, .env créé depuis .env.example.pgsql|mysql
cd "$(dirname "$0")/.." || exit 1
[ -f .env ] || { echo "Créez d'abord .env (copie de .env.example.pgsql ou .env.example.mysql)"; exit 1; }
exec php -S localhost:8080 -t public_html
