#!/usr/bin/env bash
# Lecture minimale du fichier .env (sans l'exécuter). Usage : . _env.sh /chemin/.env ; envget DB_NAME
envget() { local v; v=$(grep -E "^$1=" "$ENV_FILE" | tail -n1 | cut -d= -f2-); v="${v%\"}"; v="${v#\"}"; v="${v%\'}"; v="${v#\'}"; printf '%s' "$v"; }
