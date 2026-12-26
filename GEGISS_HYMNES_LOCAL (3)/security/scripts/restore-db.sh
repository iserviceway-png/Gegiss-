#!/usr/bin/env bash
# Restaure une sauvegarde produite par backup-db.sh (V1.67 : sûre).
# Usage : restore-db.sh [--yes] [--replace] [--no-sha] FICHIER.sql.gz.enc
#  - contrôle SHA-256 OBLIGATOIRE (fichier .sha256 voisin) ; --no-sha l'autorise explicitement (déconseillé) ;
#  - par défaut la base cible doit être VIDE ; --replace remplace son contenu (PostgreSQL : en UNE seule transaction, tout ou rien) ;
#  - avant tout remplacement d'une base non vide : sauvegarde de sécurité automatique « gegiss-securite-… » (jamais supprimée) ;
#  - PostgreSQL : toute erreur annule l'ensemble (aucun état intermédiaire). MySQL/MariaDB : NON transactionnel (DDL) — une base vide dédiée est exigée.
# La base cible est DB_NAME du .env ; pour un TEST de restauration, pointez GEGISS_ENV_FILE vers un .env dont DB_NAME est une base SÉPARÉE.
set -euo pipefail
umask 077
YES=0; REPLACE=0; NOSHA=0; FILE=""
for a in "$@"; do case "$a" in --yes) YES=1;; --replace) REPLACE=1;; --no-sha) NOSHA=1;; -*) echo "Option inconnue : $a" >&2; exit 1;; *) FILE="$a";; esac; done
[ -f "$FILE" ] || { echo "Usage : $0 [--yes] [--replace] [--no-sha] sauvegarde.sql.gz.enc" >&2; exit 1; }
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; ENV_FILE="${GEGISS_ENV_FILE:-$ROOT/.env}"
. "$(dirname "$0")/_env.sh"
if [ -f "$FILE.sha256" ]; then ( cd "$(dirname "$FILE")" && sha256sum -c "$(basename "$FILE").sha256" >/dev/null ) || { echo "Empreinte invalide : fichier altéré. Restauration REFUSÉE." >&2; exit 1; }
elif [ "$NOSHA" = 1 ]; then echo "AVERTISSEMENT : restauration sans contrôle d'empreinte (--no-sha)." >&2
else echo "Fichier .sha256 introuvable : restauration REFUSÉE (utilisez --no-sha seulement si vous acceptez ce risque)." >&2; exit 1; fi
DRIVER=$(envget DB_DRIVER); DRIVER=${DRIVER:-mysql}; HOST=$(envget DB_HOST); HOST=${HOST:-localhost}
NAME=$(envget DB_NAME); USER_=$(envget BACKUP_DB_USER); PASS=$(envget BACKUP_DB_PASS)
[ -n "$USER_" ] || { USER_=$(envget DB_USER); PASS=$(envget DB_PASS); }
PORT=$(envget DB_PORT)
export GEGISS_BK_PASS; GEGISS_BK_PASS=$(envget BACKUP_PASSPHRASE)
# La sauvegarde doit se déchiffrer ET se décompresser entièrement AVANT toute écriture dans la base
CNF=""; TMP=$(mktemp); trap 'rm -f "$TMP"; [ -z "$CNF" ] || rm -f "$CNF"' EXIT
# V1.68 : identifiants MySQL dans un fichier temporaire 0600 (et non en variable d'environnement)
my_cnf() { CNF=$(mktemp); chmod 600 "$CNF"; printf '[client]\nhost=%s\nuser=%s\npassword=%s\n%s' "$HOST" "$USER_" "$PASS" "${PORT:+port=$PORT}" > "$CNF"; }
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -pass env:GEGISS_BK_PASS -in "$FILE" | gunzip > "$TMP" || { echo "Déchiffrement impossible (mauvaise phrase secrète ou fichier altéré). Rien n'a été modifié." >&2; exit 1; }
[ -s "$TMP" ] || { echo "Sauvegarde vide. Rien n'a été modifié." >&2; exit 1; }
case "$DRIVER" in
  pgsql|postgres) NTAB=$(PGPASSWORD="$PASS" psql -At -h "$HOST" ${PORT:+-p "$PORT"} -U "$USER_" -d "$NAME" -c "select count(*) from pg_tables where schemaname='public'");;
  mysql|mariadb) my_cnf; NTAB=$(mysql --defaults-extra-file="$CNF" -N "$NAME" -e "select count(*) from information_schema.tables where table_schema=DATABASE()");;
  *) echo "DB_DRIVER inconnu : $DRIVER" >&2; exit 1;;
esac
if [ "$NTAB" != "0" ] && [ "$REPLACE" != 1 ]; then echo "La base « $NAME » n'est pas vide ($NTAB tables) : restauration REFUSÉE. Utilisez une base vide, ou --replace (une sauvegarde de sécurité sera faite)." >&2; exit 1; fi
if [ "$NTAB" != "0" ] && { [ "$DRIVER" = mysql ] || [ "$DRIVER" = mariadb ]; }; then echo "--replace n'est pas pris en charge pour MySQL/MariaDB (non transactionnel) : utilisez une base vide." >&2; exit 1; fi
if [ "$YES" != 1 ]; then read -r -p "Restaurer dans la base « $NAME » ($DRIVER, $NTAB tables existantes) ? Tapez OUI pour confirmer : " A; [ "$A" = "OUI" ] || { echo "Annulé."; exit 1; }; fi
if [ "$NTAB" != "0" ]; then
  echo "Sauvegarde de sécurité de la base actuelle avant remplacement…"
  GEGISS_BK_PREFIX=gegiss-securite GEGISS_ENV_FILE="$ENV_FILE" bash "$(dirname "$0")/backup-db.sh" || { echo "Sauvegarde de sécurité impossible : restauration REFUSÉE. Rien n'a été modifié." >&2; exit 1; }
fi
case "$DRIVER" in
  pgsql|postgres)
    { [ "$NTAB" != "0" ] && echo "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"; cat "$TMP"; } | PGPASSWORD="$PASS" psql -q --single-transaction -v ON_ERROR_STOP=1 -h "$HOST" ${PORT:+-p "$PORT"} -U "$USER_" -d "$NAME" -o /dev/null \
      || { echo "ÉCHEC : la restauration a été ANNULÉE en entier (transaction). La base est dans son état d'avant." >&2; exit 1; };;
  mysql|mariadb) mysql --defaults-extra-file="$CNF" --default-character-set=utf8mb4 "$NAME" < "$TMP" || { echo "ÉCHEC MySQL : non transactionnel, la base peut être partiellement remplie : videz-la (base dédiée) et recommencez." >&2; exit 1; };;
esac
# V1.68 : contrôle des compteurs AUTO_INCREMENT / séquences : le prochain identifiant doit dépasser le plus grand existant (sinon les futures insertions entreraient en collision)
SEQBAD=0
case "$DRIVER" in
  pgsql|postgres)
    SEQBAD=$(PGPASSWORD="$PASS" psql -At -h "$HOST" ${PORT:+-p "$PORT"} -U "$USER_" -d "$NAME" -c "
      select count(*) from (
        select s.relname seq, t.relname tbl, a.attname col
        from pg_class s join pg_depend d on d.objid=s.oid and d.deptype in ('a','i') join pg_class t on t.oid=d.refobjid join pg_attribute a on a.attrelid=t.oid and a.attnum=d.refobjsubid
        where s.relkind='S') x
      where (select (xpath('/row/m/text()', query_to_xml(format('select coalesce(max(%I),0) m from %I', x.col, x.tbl), false, true, '')))[1]::text::bigint)
          > (select case when ps.last_value is null then 0 else ps.last_value end from pg_sequences ps where ps.sequencename=x.seq)
        and (select (xpath('/row/m/text()', query_to_xml(format('select coalesce(max(%I),0) m from %I', x.col, x.tbl), false, true, '')))[1]::text::bigint) > 0;" 2>/dev/null || echo "?");;
  mysql|mariadb)
    SEQBAD=0
    while IFS=$'\t' read -r T C AI; do
      [ -n "$T" ] || continue
      M=$(mysql --defaults-extra-file="$CNF" -N "$NAME" -e "select coalesce(max(\`$C\`),0) from \`$T\`" 2>/dev/null || echo 0)
      [ "${AI:-0}" = "NULL" ] && AI=1
      if [ "${M:-0}" -ge "${AI:-1}" ] 2>/dev/null; then echo "ALERTE compteur : $T.$C max=$M mais AUTO_INCREMENT=$AI" >&2; SEQBAD=$((SEQBAD+1)); fi
    done < <(mysql --defaults-extra-file="$CNF" -N "$NAME" -e "select c.table_name, c.column_name, t.auto_increment from information_schema.columns c join information_schema.tables t on t.table_schema=c.table_schema and t.table_name=c.table_name where c.table_schema=DATABASE() and c.extra like '%auto_increment%'");;
esac
if [ "$SEQBAD" != "0" ]; then echo "ALERTE : $SEQBAD compteur(s) d'identité en retard après restauration (risque de collisions). Corrigez avant de rouvrir l'application (setval / ALTER TABLE … AUTO_INCREMENT)." >&2; exit 3; fi
echo "Restauration terminée dans « $NAME » (compteurs d'identité vérifiés)."
