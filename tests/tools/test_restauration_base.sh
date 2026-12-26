#!/usr/bin/env bash
# V1.67 — Sauvegarde + restauration de la BASE dans une base SÉPARÉE (gegiss_restore_test), avec les vrais scripts security/scripts/*.sh.
# Ne touche jamais la base source (comparée avant/après). PostgreSQL uniquement (MySQL : non testé, aucun serveur).
set -uo pipefail
cd "$(dirname "$0")/../.."
export PGHOST=${PGHOST:-/tmp} PGPORT=${PGPORT:-5544} PGUSER=${PGUSER:-postgres}
SRC=${SRC_DB:-gegiss_t}; TGT=gegiss_restore_test; DIR=/tmp/gegiss_bk_sh; PASS_='phrase-secrete-de-test-0123456789'
rm -rf "$DIR"; mkdir -p "$DIR"; chmod 700 "$DIR"
mkenv(){ sed -e "s/^DB_NAME=.*/DB_NAME=$1/" tests/env.test | grep -v "^BACKUP_" > "$2"; printf 'BACKUP_PASSPHRASE=%s\nBACKUP_DIR=%s\nBACKUP_KEEP_DAYS=30\n' "$3" "$DIR" >> "$2"; }
mkenv "$SRC" /tmp/env.bk.src "$PASS_"; mkenv "$TGT" /tmp/env.bk.tgt "$PASS_"; mkenv "$TGT" /tmp/env.bk.badpass "mauvaise-phrase-secrete-0123456789"
N=0; F=0; ok(){ N=$((N+1)); if [ "$1" = 0 ]; then echo "  ✓ $2"; else F=$((F+1)); echo "  ✗ $2"; fi; }
sigdb(){ # empreinte table par table : nombre de lignes + md5 du contenu
  local db=$1 t; for t in $(psql -At -d "$db" -c "select tablename from pg_tables where schemaname='public' order by 1"); do
    echo "$t|$(psql -At -d "$db" -c "select count(*)||'|'||md5(coalesce(string_agg(x::text,E'\n' order by x::text),'')) from public.\"$t\" x")"; done; }
S=/tmp/bk.sig.src0; sigdb "$SRC" > $S; NT=$(wc -l < $S)
echo "Base source « $SRC » : $NT tables, $(awk -F'|' '{s+=$2} END{print s}' $S) lignes au total"
echo; echo "1. Sauvegarde chiffrée de la base"
GEGISS_ENV_FILE=/tmp/env.bk.src bash security/scripts/backup-db.sh >/tmp/bk.out 2>&1; ok $? "backup-db.sh réussi"
BK=$(ls -1 $DIR/gegiss-2*.sql.gz.enc | tail -1); [ -s "$BK" ]; ok $? "fichier chiffré présent ($(du -h $BK | cut -f1))"
! grep -qa "CREATE TABLE" "$BK"; ok $? "aucun texte SQL lisible dans le fichier (chiffré AES-256)"
(cd $DIR && sha256sum -c "$(basename $BK).sha256" >/dev/null); ok $? "empreinte SHA-256 valide"
[ "$(stat -c %a $BK)" = 600 ]; ok $? "permissions du fichier 0600"
echo; echo "2. Restauration dans une base séparée VIDE"
dropdb --if-exists "$TGT"; createdb "$TGT"
GEGISS_ENV_FILE=/tmp/env.bk.tgt bash security/scripts/restore-db.sh --yes "$BK" >/tmp/rs.out 2>&1; ok $? "restore-db.sh réussi"
sigdb "$TGT" > /tmp/bk.sig.tgt; diff -q $S /tmp/bk.sig.tgt >/dev/null; ok $? "PREUVE : les $NT tables (lignes + empreinte du contenu) sont IDENTIQUES à la source"
sigdb "$SRC" > /tmp/bk.sig.src1; diff -q $S /tmp/bk.sig.src1 >/dev/null; ok $? "la base source n'a pas été modifiée"
echo; echo "3. Refus de restaurations dangereuses (rien ne doit changer)"
GEGISS_ENV_FILE=/tmp/env.bk.tgt bash security/scripts/restore-db.sh --yes "$BK" >/dev/null 2>&1; [ $? -ne 0 ]; ok $? "base cible non vide sans --replace → refusé"
cp "$BK" $DIR/copie-alteree.sql.gz.enc; cp "$BK.sha256" $DIR/copie-alteree.sql.gz.enc.sha256; sed -i "s/gegiss-2[0-9-]*.sql.gz.enc/copie-alteree.sql.gz.enc/" $DIR/copie-alteree.sql.gz.enc.sha256
printf '\x00' | dd of=$DIR/copie-alteree.sql.gz.enc bs=1 seek=100 conv=notrunc 2>/dev/null
dropdb --if-exists gegiss_restore_t2; createdb gegiss_restore_t2; sed 's/gegiss_restore_test/gegiss_restore_t2/' /tmp/env.bk.tgt > /tmp/env.bk.t2
GEGISS_ENV_FILE=/tmp/env.bk.t2 bash security/scripts/restore-db.sh --yes $DIR/copie-alteree.sql.gz.enc >/dev/null 2>&1; [ $? -ne 0 ]; ok $? "fichier altéré (empreinte) → refusé"
[ "$(psql -At -d gegiss_restore_t2 -c "select count(*) from pg_tables where schemaname='public'")" = 0 ]; ok $? "… la base cible est restée vide"
cp "$BK" $DIR/sans-sha.sql.gz.enc; GEGISS_ENV_FILE=/tmp/env.bk.t2 bash security/scripts/restore-db.sh --yes $DIR/sans-sha.sql.gz.enc >/dev/null 2>&1; [ $? -ne 0 ]; ok $? "sans fichier .sha256 → refusé (contrôle obligatoire)"
GEGISS_ENV_FILE=/tmp/env.bk.badpass bash security/scripts/restore-db.sh --yes --replace "$BK" >/dev/null 2>&1; [ $? -ne 0 ]; ok $? "mauvaise phrase secrète → refusé"
sigdb "$TGT" > /tmp/bk.sig.tgt2; diff -q $S /tmp/bk.sig.tgt2 >/dev/null; ok $? "après ces refus, la base cible est INCHANGÉE"
dropdb gegiss_restore_t2
echo; echo "4. Restauration INTERROMPUE (sauvegarde piégée : erreur à la toute fin)"
psql -q -d "$TGT" -c "UPDATE users SET full_name='ETAT-AVANT-PANNE' WHERE id=(SELECT min(id) FROM users)"
sigdb "$TGT" > /tmp/bk.sig.X
export GEGISS_BK_PASS=$PASS_
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -pass env:GEGISS_BK_PASS -in "$BK" | gunzip > /tmp/bk.poison.sql; printf '\nSELECT 1/0;\n' >> /tmp/bk.poison.sql
gzip -c /tmp/bk.poison.sql | openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -pass env:GEGISS_BK_PASS -out $DIR/gegiss-20200101-000000.sql.gz.enc; (cd $DIR && sha256sum gegiss-20200101-000000.sql.gz.enc > gegiss-20200101-000000.sql.gz.enc.sha256)
GEGISS_ENV_FILE=/tmp/env.bk.tgt bash security/scripts/restore-db.sh --yes --replace $DIR/gegiss-20200101-000000.sql.gz.enc >/tmp/rs2.out 2>&1; [ $? -ne 0 ]; ok $? "la restauration piégée échoue (code ≠ 0)"
grep -q "ANNULÉE" /tmp/rs2.out; ok $? "message : annulation complète"
sigdb "$TGT" > /tmp/bk.sig.Y; diff -q /tmp/bk.sig.X /tmp/bk.sig.Y >/dev/null; ok $? "PREUVE : après l'échec, les $NT tables sont STRICTEMENT identiques à l'état d'avant (aucune donnée à moitié restaurée)"
SAFE=$(ls -1 $DIR/gegiss-securite-*.sql.gz.enc | tail -1); [ -s "$SAFE" ]; ok $? "une sauvegarde de sécurité « gegiss-securite-… » a été créée avant la tentative"
echo; echo "5. Remplacement réussi puis RETOUR ARRIÈRE"
GEGISS_ENV_FILE=/tmp/env.bk.tgt bash security/scripts/restore-db.sh --yes --replace "$BK" >/tmp/rs3.out 2>&1; ok $? "restauration complète avec --replace réussie"
sigdb "$TGT" > /tmp/bk.sig.Z; diff -q $S /tmp/bk.sig.Z >/dev/null; ok $? "la cible est de nouveau identique à la source"
SAFE2=$(ls -1t $DIR/gegiss-securite-*.sql.gz.enc | head -1)
GEGISS_ENV_FILE=/tmp/env.bk.tgt bash security/scripts/restore-db.sh --yes --replace "$SAFE2" >/tmp/rs4.out 2>&1; ok $? "retour arrière : restauration de la sauvegarde de sécurité réussie"
sigdb "$TGT" > /tmp/bk.sig.W; diff -q /tmp/bk.sig.X /tmp/bk.sig.W >/dev/null; ok $? "PREUVE : après le retour arrière, la cible est identique à l'état d'avant le remplacement"
[ "$(ls -1 $DIR/gegiss-securite-*.sql.gz.enc | wc -l)" -ge 2 ]; ok $? "les sauvegardes de sécurité sont conservées (non supprimées)"
echo; echo "5b. Compteurs d'identité (V1.68) : une sauvegarde dont un compteur est en retard est signalée"
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -pass env:GEGISS_BK_PASS -in "$BK" | gunzip > /tmp/bk.seq.sql; printf "\nSELECT pg_catalog.setval(pg_catalog.pg_get_serial_sequence('public.members','id'), 1);\n" >> /tmp/bk.seq.sql
gzip -c /tmp/bk.seq.sql | openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -pass env:GEGISS_BK_PASS -out $DIR/gegiss-20200202-000000.sql.gz.enc; (cd $DIR && sha256sum gegiss-20200202-000000.sql.gz.enc > gegiss-20200202-000000.sql.gz.enc.sha256)
dropdb --if-exists "${TGT}_seq"; createdb "${TGT}_seq"; sed "s/$TGT/${TGT}_seq/" /tmp/env.bk.tgt > /tmp/env.bk.seq
GEGISS_ENV_FILE=/tmp/env.bk.seq bash security/scripts/restore-db.sh --yes $DIR/gegiss-20200202-000000.sql.gz.enc >/tmp/rs3.out 2>&1; RC=$?; [ $RC -eq 3 ]; ok $? "compteur en retard détecté (code 3)"; grep -q "ALERTE" /tmp/rs3.out; ok $? "message d'alerte affiché"
dropdb --if-exists "${TGT}_seq"
echo; echo "6. La base source n'a jamais été touchée"
sigdb "$SRC" > /tmp/bk.sig.src2; diff -q $S /tmp/bk.sig.src2 >/dev/null; ok $? "source identique avant/après toutes les opérations"
dropdb "$TGT"
echo; echo "$((N-F))/$N"; [ $F -eq 0 ]
