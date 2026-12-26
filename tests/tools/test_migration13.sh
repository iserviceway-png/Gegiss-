#!/usr/bin/env bash
# V1.69 — migration 13 (baptisms) : additive, rejouable, réversible, sans perte de données (base jetable).
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; D=gegiss_m13; n=0; bad=0
ok(){ n=$((n+1)); if [ "$1" = 0 ]; then echo "  ✓ $2"; else bad=$((bad+1)); echo "  ✗ $2"; fi; }
q(){ psql -d $D -Atq -v ON_ERROR_STOP=1 -c "$1" 2>&1; }
psql -d postgres -qc "DROP DATABASE IF EXISTS $D" -c "CREATE DATABASE $D" || exit 2
for f in 01_schema 02_seed 04_audit_triggers 06_courrier_circuit 07_courrier_roles_delegations 08_courrier_fk_indexes 09_courrier_fonctions_supervision 10_members_legacy_par_eglise 11_espace_membre 12_relais_session_sauvegardes; do psql -d $D -q -v ON_ERROR_STOP=1 -f "$ROOT/database/postgres/$f.postgres.sql" >/dev/null 2>&1 || { echo "échec $f"; exit 2; }; done
q "INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'F','FM13','fm13' FROM unions LIMIT 1; INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'D','dm13' FROM federations WHERE legacy_id='fm13'; INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'E','em13' FROM districts WHERE legacy_id='dm13';" >/dev/null
C=$(q "SELECT id FROM churches WHERE legacy_id='em13'")
q "INSERT INTO members (church_id,full_name,status,legacy_id) VALUES ($C,'M Un','Membre','mm1'); INSERT INTO baptisms (church_id,member_id,full_name,baptism_date,officiant,legacy_id,extra) VALUES ($C,(SELECT id FROM members WHERE legacy_id='mm1'),'M Un','2020-01-01','Past','bb1','{\"x\":1}'),($C,NULL,'Sans Lien','2021-02-02','P2','bb2','{}')" >/dev/null
H0=$(q "SELECT md5(string_agg(id||full_name||coalesce(member_id::text,'')||baptism_date||legacy_id||extra::text,',' ORDER BY id)) FROM baptisms")
psql -d $D -q -v ON_ERROR_STOP=1 -f "$ROOT/database/postgres/13_bapteme_dossier.postgres.sql" >/dev/null 2>&1; ok $? "migration 13 appliquée sur des données existantes"
psql -d $D -q -v ON_ERROR_STOP=1 -f "$ROOT/database/postgres/13_bapteme_dossier.postgres.sql" >/dev/null 2>&1; ok $? "migration 13 rejouable (idempotente)"
[ "$(q "SELECT md5(string_agg(id||full_name||coalesce(member_id::text,'')||baptism_date||legacy_id||extra::text,',' ORDER BY id)) FROM baptisms")" = "$H0" ]; ok $? "aucune donnée historique modifiée par la migration"
[ "$(q "SELECT count(*) FROM information_schema.columns WHERE table_name='baptisms' AND column_name IN ('reference','baptism_type','dossier_status','integrated_at')")" = 4 ]; ok $? "4 colonnes ajoutées (nullables)"
q "INSERT INTO baptisms (church_id,member_id,full_name,legacy_id) VALUES ($C,(SELECT id FROM members WHERE legacy_id='mm1'),'Doublon','bb3')" 2>&1 | grep -q "uq_baptisms_member"; ok $? "second dossier pour le même membre refusé par la base"
q "INSERT INTO baptisms (church_id,full_name,legacy_id) VALUES ($C,'Meme Legacy','bb2')" 2>&1 | grep -q "uq_baptisms_church_legacy"; ok $? "identifiant d'origine unique par église"
q "UPDATE baptisms SET full_name='Modifié' WHERE legacy_id='bb2'" >/dev/null; [ "$(q "SELECT count(*) FROM audit_logs WHERE entity='baptisms' AND action='update'")" -ge 1 ]; ok $? "déclencheur d'audit actif sur baptisms"
q "UPDATE baptisms SET full_name='Sans Lien' WHERE legacy_id='bb2'" >/dev/null
q "DELETE FROM members WHERE legacy_id='mm1'" >/dev/null; [ "$(q "SELECT count(*) FROM baptisms WHERE legacy_id='bb1'")" = 1 ] && [ "$(q "SELECT member_id IS NULL FROM baptisms WHERE legacy_id='bb1'")" = t ]; ok $? "supprimer le membre ne supprime pas le dossier (lien mis à NULL)"
q "INSERT INTO members (church_id,full_name,status,legacy_id) VALUES ($C,'M Un','Membre','mm1')" >/dev/null; q "UPDATE baptisms SET member_id=(SELECT id FROM members WHERE legacy_id='mm1') WHERE legacy_id='bb1'" >/dev/null
H1=$(q "SELECT md5(string_agg(id||full_name||coalesce(member_id::text,'')||baptism_date||legacy_id||extra::text,',' ORDER BY id)) FROM baptisms")
psql -d $D -q -v ON_ERROR_STOP=1 -f "$ROOT/database/postgres/13_bapteme_dossier.down.postgres.sql" >/dev/null 2>&1; ok $? "annulation (down) exécutée"
[ "$(q "SELECT count(*) FROM information_schema.columns WHERE table_name='baptisms' AND column_name IN ('reference','baptism_type','dossier_status','integrated_at')")" = 0 ]; ok $? "colonnes retirées"
[ "$(q "SELECT md5(string_agg(id||full_name||coalesce(member_id::text,'')||baptism_date||legacy_id||extra::text,',' ORDER BY id)) FROM baptisms")" = "$H1" ]; ok $? "après annulation : tous les baptêmes et leurs liens sont intacts"
psql -d $D -q -v ON_ERROR_STOP=1 -f "$ROOT/database/postgres/13_bapteme_dossier.postgres.sql" >/dev/null 2>&1; ok $? "migration ré-appliquée après annulation"
psql -d postgres -qc "DROP DATABASE IF EXISTS $D"; echo; echo "$((n-bad))/$n"; exit $bad
