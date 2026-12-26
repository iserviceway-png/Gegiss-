#!/usr/bin/env bash
# Crée la base LOCALE de développement « gegiss_local » (jamais la production) et applique les scripts dans l'ordre.
# Usage : bash outils/local-creer-base.sh pgsql|mysql      (PostgreSQL : variables PGUSER/PGHOST ; MySQL : MYSQL_USER, MYSQL_PWD)
set -euo pipefail; cd "$(dirname "$0")/.."; DB=gegiss_local; M="${1:-}"
case "$M" in
 pgsql) psql -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS $DB" -c "CREATE DATABASE $DB"
   for f in gegiss_full 04_audit_triggers 05_row_level_security 06_courrier_circuit 07_courrier_roles_delegations 08_courrier_fk_indexes 09_courrier_fonctions_supervision 10_members_legacy_par_eglise; do
     psql -d $DB -q -v ON_ERROR_STOP=1 -f database/postgres/$f.postgres.sql >/dev/null; echo "  ok $f"; done;;
 mysql) mysql -u"${MYSQL_USER:-root}" -e "DROP DATABASE IF EXISTS $DB; CREATE DATABASE $DB CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
   for f in gegiss_full 04_audit_triggers 06_courrier_circuit 07_courrier_roles_delegations 09_courrier_fonctions_supervision 10_members_legacy_par_eglise; do
     mysql -u"${MYSQL_USER:-root}" $DB < database/mysql/$f.mysql.sql; echo "  ok $f"; done;;
 *) echo "Usage : $0 pgsql|mysql"; exit 2;;
esac
echo "Base locale $DB prête. Compte administrateur : php security/scripts/create-admin.php"
