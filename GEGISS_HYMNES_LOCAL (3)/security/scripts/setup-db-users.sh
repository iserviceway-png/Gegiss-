#!/usr/bin/env bash
# Crée les comptes de base de données à moindres privilèges (gegiss_app = API, gegiss_ro = lecture seule).
# Usage :
#   MySQL      : setup-db-users.sh mysql    NOM_BASE      (exécuter avec un compte ayant le droit GRANT, ex. root)
#   PostgreSQL : setup-db-users.sh postgres NOM_BASE      (exécuter en superutilisateur, ex. sudo -u postgres)
# Les mots de passe sont générés aléatoirement et affichés UNE seule fois : reportez gegiss_app dans .env (DB_USER / DB_PASS).
set -euo pipefail
KIND="${1:-}"; DB="${2:-}"
[ -n "$KIND" ] && [ -n "$DB" ] || { echo "Usage : $0 mysql|postgres NOM_BASE" >&2; exit 1; }
[[ "$DB" =~ ^[A-Za-z0-9_]+$ ]] || { echo "Nom de base invalide." >&2; exit 1; }
HERE="$(cd "$(dirname "$0")/../../database" && pwd)"
APP_PW=$(openssl rand -hex 18); RO_PW=$(openssl rand -hex 18)
case "$KIND" in
  mysql)
    sed -e "s/__APP_PASSWORD__/$APP_PW/g" -e "s/__RO_PASSWORD__/$RO_PW/g" -e "s/__DB__/$DB/g" "$HERE/mysql/03_security_roles.mysql.sql" | mysql
    ;;
  postgres)
    psql -v ON_ERROR_STOP=1 -d "$DB" -v app_pw="'$APP_PW'" -v ro_pw="'$RO_PW'" -f "$HERE/postgres/03_security_roles.postgres.sql"
    ;;
  *) echo "Type inconnu : $KIND" >&2; exit 1;;
esac
echo
echo "Comptes créés. À noter MAINTENANT (non réaffichés) :"
echo "  gegiss_app : $APP_PW   → .env : DB_USER=gegiss_app  DB_PASS=$APP_PW"
echo "  gegiss_ro  : $RO_PW    → sauvegardes / rapports en lecture seule"
