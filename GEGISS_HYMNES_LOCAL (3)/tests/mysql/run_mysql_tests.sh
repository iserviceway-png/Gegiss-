#!/usr/bin/env bash
# GEGISS V1.68 — Batterie MySQL/MariaDB « prête à lancer » (JAMAIS exécutée sur MySQL lors du développement : aucun serveur disponible).
# Mode de contrôle : DB_KIND=pg rejoue la MÊME batterie sur PostgreSQL pour valider les scripts eux-mêmes (c'est ce qui a été fait).
#
# Utilisation (MySQL 8 / MariaDB 10.6+, serveur de TEST local, jamais la production) :
#   export DB_KIND=mysql MYSQL_TEST_HOST=127.0.0.1 MYSQL_TEST_PORT=3306 MYSQL_TEST_USER=root MYSQL_TEST_PASS='…'
#   bash tests/mysql/run_mysql_tests.sh
# Le compte doit pouvoir CREATE/DROP DATABASE sur « gegiss_mysql_test » et « gegiss_mysql_test_restore » (noms imposés : « test » obligatoire).
set -uo pipefail
cd "$(dirname "$0")"; HERE="$PWD"; ROOT="$(cd ../.. && pwd)"
KIND="${DB_KIND:-mysql}"; PORT="${PORT:-8097}"
DB="${TEST_DB:-gegiss_mysql_test}"; DB2="${DB}_restore"
case "$DB" in *test*) ;; *) echo "REFUS : la base de test doit contenir « test » dans son nom." >&2; exit 2;; esac
FAIL=0; step() { echo; echo "=== $*"; }; bad() { echo "  ✗ $*"; FAIL=$((FAIL+1)); }; good() { echo "  ✓ $*"; }
TMP=$(mktemp -d); trap 'kill $PHP 2>/dev/null; rm -rf "$TMP"' EXIT
if [ "$KIND" = mysql ]; then
  HOSTM="${MYSQL_TEST_HOST:-127.0.0.1}"; case "$HOSTM" in 127.0.0.1|localhost|::1) ;; *) [ "${MYSQL_TEST_ALLOW_REMOTE:-0}" = 1 ] || { echo "REFUS : serveur MySQL non local (MYSQL_TEST_ALLOW_REMOTE=1 pour forcer, base de TEST seulement)." >&2; exit 2; };; esac
  export MY_CNF="$TMP/my.cnf"; umask 077; printf '[client]\nhost=%s\nport=%s\nuser=%s\npassword=%s\n' "$HOSTM" "${MYSQL_TEST_PORT:-3306}" "${MYSQL_TEST_USER:-root}" "${MYSQL_TEST_PASS:-}" > "$MY_CNF"
  M() { mysql --defaults-extra-file="$MY_CNF" --default-character-set=utf8mb4 "$@"; }
  step "0. Serveur"; M -N -e "select version(), @@sql_mode" || { echo "Connexion impossible"; exit 2; }
  M -e "DROP DATABASE IF EXISTS \`$DB\`; CREATE DATABASE \`$DB\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; DROP DATABASE IF EXISTS \`$DB2\`; CREATE DATABASE \`$DB2\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" || exit 2
  FILES="01_schema 02_seed 03_security_roles 04_audit_triggers 06_courrier_circuit 07_courrier_roles_delegations 09_courrier_fonctions_supervision 10_members_legacy_par_eglise 11_espace_membre 12_relais_session_sauvegardes"
  apply() { M "$DB" < "$ROOT/database/mysql/$1.mysql.sql"; }
  DRV=mysql; DBHOST="$HOSTM"; DBPORT="${MYSQL_TEST_PORT:-3306}"; DBUSER="${MYSQL_TEST_USER:-root}"; DBPASS="${MYSQL_TEST_PASS:-}"
else
  export PGHOST="${PGHOST:-/tmp}" PGPORT="${PGPORT:-5544}" PGUSER="${PGUSER:-postgres}"
  step "0. Serveur (PostgreSQL : MODE DE CONTRÔLE de la batterie, pas une validation MySQL)"; psql -At -d postgres -c "select version()" | head -1
  psql -q -d postgres -c "DROP DATABASE IF EXISTS \"$DB\"" -c "CREATE DATABASE \"$DB\"" -c "DROP DATABASE IF EXISTS \"$DB2\"" -c "CREATE DATABASE \"$DB2\"" || exit 2
  FILES="01_schema 02_seed 04_audit_triggers 06_courrier_circuit 07_courrier_roles_delegations 08_courrier_fk_indexes 09_courrier_fonctions_supervision 10_members_legacy_par_eglise 11_espace_membre 12_relais_session_sauvegardes"
  apply() { psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$ROOT/database/postgres/$1.postgres.sql" >/dev/null; }
  DRV=pgsql; DBHOST="$PGHOST"; DBPORT="$PGPORT"; DBUSER="$PGUSER"; DBPASS=""
fi
step "1. Migrations : première application"
for f in $FILES; do apply "$f" 2>"$TMP/err" && good "$f" || { bad "$f : $(head -c 300 "$TMP/err")"; }; done
step "2. Migrations : seconde application (idempotence, sans erreur ni doublon)"
for f in $FILES; do apply "$f" 2>"$TMP/err" && good "$f rejouée" || { bad "$f rejouée : $(head -c 300 "$TMP/err")"; }; done
step "3. Contrôles de structure"
if [ "$KIND" = mysql ]; then
  NI=$(M -N "$DB" -e "select count(*) from information_schema.tables where table_schema=DATABASE() and table_type='BASE TABLE' and engine<>'InnoDB'"); [ "$NI" = 0 ] && good "toutes les tables sont InnoDB" || bad "$NI table(s) non InnoDB"
  NC=$(M -N "$DB" -e "select count(*) from information_schema.tables where table_schema=DATABASE() and table_type='BASE TABLE' and table_collation not like 'utf8mb4%'"); [ "$NC" = 0 ] && good "toutes les tables en utf8mb4" || bad "$NC table(s) hors utf8mb4"
  NB=$(M -N "$DB" -e "select count(*) from information_schema.columns where table_schema=DATABASE() and column_name in ('is_super','is_active','must_change_pw','qr_active') and column_type<>'tinyint(1)'"); [ "$NB" = 0 ] && good "booléens = TINYINT(1)" || bad "$NB booléen(s) mal typé(s)"
  NA=$(M -N "$DB" -e "select count(*) from information_schema.columns where table_schema=DATABASE() and table_name in ('users','churches','members','server_backups') and column_name='id' and extra not like '%auto_increment%'"); [ "$NA" = 0 ] && good "id AUTO_INCREMENT (users, churches, members, server_backups)" || bad "$NA id sans AUTO_INCREMENT"
  NT=$(M -N "$DB" -e "select count(*) from information_schema.tables where table_schema=DATABASE() and table_type='BASE TABLE'"); [ "$NT" = 179 ] && good "179 tables (parité avec PostgreSQL)" || bad "$NT tables (179 attendues)"
  NF=$(M -N "$DB" -e "select count(*) from information_schema.table_constraints where table_schema=DATABASE() and table_name='relay_items' and constraint_type='FOREIGN KEY'"); [ "$NF" = 2 ] && good "2 clés étrangères sur relay_items" || bad "relay_items : $NF clé(s) étrangère(s) au lieu de 2"
  M -N "$DB" -e "select @@sql_mode" | grep -q ONLY_FULL_GROUP_BY && good "ONLY_FULL_GROUP_BY actif sur le serveur (global)" || echo "  · info : ONLY_FULL_GROUP_BY non global ; l'application l'impose par session (config/db.php)"
else
  NT=$(psql -At -d "$DB" -c "select count(*) from information_schema.tables where table_schema='public' and table_type='BASE TABLE'"); [ "$NT" = 179 ] && good "179 tables" || bad "$NT tables"
fi
step "4. Environnement de l'application de test"
mkdir -p "$TMP/st" "$TMP/bk"; chmod 700 "$TMP/bk"
cat > "$TMP/app.env" <<EOF
APP_ENV=development
DB_DRIVER=$DRV
DB_HOST=$DBHOST
DB_PORT=$DBPORT
DB_NAME=$DB
DB_USER=$DBUSER
DB_PASS=$DBPASS
API_TOKEN=testtoken1234567890testtoken1234567890
FED_TOKEN_SECRET=fedsecret_test_0123456789abcdef0123456789
RELAY_KEY=
COURRIER_STORAGE=$TMP/st
COURRIER_MAIL_TRANSPORT=log
BACKUP_ENC_KEY=portable-test-key-0123456789abcdef0123456789abc
SERVER_BACKUP_DIR=$TMP/bk
EOF
export GEGISS_ENV_FILE="$TMP/app.env" TEST_DB="$DB" DB_KIND="$KIND" PORT
rm -rf /tmp/gegiss_rl
php -S 127.0.0.1:$PORT -t "$ROOT/public_html" >"$TMP/php.log" 2>&1 & PHP=$!; sleep 1
step "5. Batterie portable (relais R1/R3/R5, sauvegardes R2, booléens)"
if node "$HERE/portable.test.js" > "$TMP/portable.out" 2>&1; then tail -1 "$TMP/portable.out"; good "batterie portable réussie"; else cat "$TMP/portable.out" | grep -E "✗|rror" | head -20; tail -1 "$TMP/portable.out"; bad "batterie portable en échec (voir $TMP/php.log)"; cp "$TMP/php.log" /tmp/gegiss_mysql_php.log 2>/dev/null; fi
cp "$TMP/portable.out" "$HERE/dernier_resultat_${KIND}.txt" 2>/dev/null
step "6. Retour arrière puis réapplication de la migration 12"
if [ "$KIND" = mysql ]; then
  M "$DB" < "$ROOT/database/mysql/12_relais_session_sauvegardes.down.mysql.sql" 2>"$TMP/err" && good "down 12" || bad "down 12 : $(head -c 300 "$TMP/err")"
  NCOL=$(M -N "$DB" -e "select count(*) from information_schema.columns where table_schema=DATABASE() and table_name='relay_items' and column_name='owner_church_id'"); [ "$NCOL" = 0 ] && good "colonnes de propriété retirées" || bad "colonne encore présente"
  M "$DB" < "$ROOT/database/mysql/12_relais_session_sauvegardes.down.mysql.sql" 2>"$TMP/err" && good "down 12 rejoué (idempotent)" || bad "down 12 rejoué : $(head -c 300 "$TMP/err")"
  apply 12_relais_session_sauvegardes 2>"$TMP/err" && good "up 12 après down" || bad "up 12 après down : $(head -c 300 "$TMP/err")"
else
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$ROOT/database/postgres/12_relais_session_sauvegardes.down.postgres.sql" >/dev/null 2>&1 && good "down 12" || bad "down 12"; apply 12_relais_session_sauvegardes && good "up 12 après down" || bad "up 12 après down"
fi
step "7. Sauvegarde / restauration de base avec les scripts réels (base séparée) + compteurs d'identité"
cat > "$TMP/bk.env" <<EOF
APP_ENV=development
DB_DRIVER=$DRV
DB_HOST=$DBHOST
DB_PORT=$DBPORT
DB_NAME=$DB
DB_USER=$DBUSER
DB_PASS=$DBPASS
BACKUP_PASSPHRASE=phrase-de-test-portable-0123456789
BACKUP_DIR=$TMP/bkdb
EOF
sed "s/^DB_NAME=.*/DB_NAME=$DB2/" "$TMP/bk.env" > "$TMP/bk2.env"
if GEGISS_ENV_FILE="$TMP/bk.env" bash "$ROOT/security/scripts/backup-db.sh" >"$TMP/b.out" 2>&1; then good "backup-db.sh"; else bad "backup-db.sh : $(tail -3 "$TMP/b.out")"; fi
BK=$(ls -1 "$TMP"/bkdb/gegiss-2*.sql.gz.enc 2>/dev/null | tail -1)
if [ -n "$BK" ]; then
  GEGISS_ENV_FILE="$TMP/bk2.env" bash "$ROOT/security/scripts/restore-db.sh" --yes "$BK" >"$TMP/r.out" 2>&1 && good "restore-db.sh dans une base séparée vide (compteurs d'identité vérifiés)" || bad "restore-db.sh : $(tail -4 "$TMP/r.out")"
  if [ "$KIND" = mysql ]; then
    DIFF=0; for t in $(M -N "$DB" -e "select table_name from information_schema.tables where table_schema=DATABASE() and table_type='BASE TABLE'"); do
      a=$(M -N -e "CHECKSUM TABLE \`$DB\`.\`$t\`" | awk '{print $2}'); b=$(M -N -e "CHECKSUM TABLE \`$DB2\`.\`$t\`" | awk '{print $2}'); [ "$a" = "$b" ] || { echo "  ✗ table $t différente"; DIFF=$((DIFF+1)); }; done
    [ $DIFF = 0 ] && good "PREUVE : toutes les tables sont identiques (CHECKSUM TABLE) après restauration" || bad "$DIFF table(s) différente(s)"
    GEGISS_ENV_FILE="$TMP/bk2.env" bash "$ROOT/security/scripts/restore-db.sh" --yes "$BK" >/dev/null 2>&1 && bad "restauration dans une base non vide ACCEPTÉE" || good "base non vide → refusée (MySQL non transactionnel : jamais de restauration par-dessus)"
  else
    echo "  · (contrôle PostgreSQL : l'identité des tables est déjà prouvée par tests/tools/test_restauration_base.sh)"
  fi
fi
echo; [ $FAIL = 0 ] && echo "BATTERIE ${KIND^^} : TOUT RÉUSSI" || echo "BATTERIE ${KIND^^} : $FAIL échec(s)"; exit $FAIL
