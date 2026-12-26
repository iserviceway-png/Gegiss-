-- GEGISS 30 : chaque module ecrit dans SA table (Echanges et contacts, Ecole du Sabbat, Musique, J.A.)
-- Additif et idempotent. L'application n'est pas modifiee : des declencheurs recopient chaque fiche
-- enregistree (app_records, relay_items, tresorerie) dans la table nommee du module.
-- Une erreur de recopie ne bloque jamais l'enregistrement : elle est notee dans gegiss_miroir_erreurs.
BEGIN;
SET LOCAL client_encoding = 'UTF8';

ALTER TABLE ja_club_members ADD COLUMN IF NOT EXISTS legacy_id VARCHAR(64);
ALTER TABLE ja_club_members ADD COLUMN IF NOT EXISTS extra JSONB;
CREATE UNIQUE INDEX IF NOT EXISTS uq_ja_club_members_legacy ON ja_club_members (legacy_id);
ALTER TABLE ja_logs ADD COLUMN IF NOT EXISTS legacy_id VARCHAR(64);
CREATE UNIQUE INDEX IF NOT EXISTS uq_ja_logs_legacy ON ja_logs (legacy_id);
ALTER TABLE choir_attendance ADD COLUMN IF NOT EXISTS extra JSONB;
ALTER TABLE choir_minutes ADD COLUMN IF NOT EXISTS extra JSONB;
ALTER TABLE choir_letters ADD COLUMN IF NOT EXISTS extra JSONB;
ALTER TABLE choir_discipline ADD COLUMN IF NOT EXISTS extra JSONB;
ALTER TABLE choir_contributions ADD COLUMN IF NOT EXISTS extra JSONB;
ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS extra JSONB;
ALTER TABLE church_groups ADD COLUMN IF NOT EXISTS extra JSONB;

CREATE TABLE IF NOT EXISTS ja_attendance (
  id BIGSERIAL PRIMARY KEY, church_id BIGINT NOT NULL REFERENCES churches(id) ON DELETE CASCADE,
  club_id BIGINT REFERENCES ja_clubs(id) ON DELETE SET NULL, member_ref VARCHAR(80), member_name VARCHAR(150),
  activity_date DATE, activity_type VARCHAR(100), present BOOLEAN, extra JSONB, legacy_id VARCHAR(64) UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS choir_exchanges (
  id BIGSERIAL PRIMARY KEY, church_id BIGINT REFERENCES churches(id) ON DELETE CASCADE,
  exchange_type VARCHAR(30), from_church VARCHAR(150), to_church VARCHAR(150), event_date DATE, content JSONB, legacy_id VARCHAR(64) UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS gegiss_miroir_erreurs (
  id BIGSERIAL PRIMARY KEY, source VARCHAR(60), reference VARCHAR(200), message TEXT, quand TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP);

-- ---------- outils ----------
CREATE OR REPLACE FUNCTION gm_cle(ch BIGINT, rid TEXT) RETURNS TEXT LANGUAGE sql IMMUTABLE AS $f$
  SELECT CASE WHEN length('c' || ch || ':' || rid) <= 64 THEN 'c' || ch || ':' || rid ELSE 'c' || ch || ':' || md5(rid) END $f$;
CREATE OR REPLACE FUNCTION gm_idr(rid TEXT) RETURNS TEXT LANGUAGE sql IMMUTABLE AS $f$
  SELECT CASE WHEN length(rid) <= 64 THEN rid ELSE md5(rid) END $f$;
CREATE OR REPLACE FUNCTION gm_date(t TEXT) RETURNS DATE LANGUAGE plpgsql IMMUTABLE AS $f$
BEGIN IF t ~ '^\d{4}-\d{2}-\d{2}' THEN RETURN substr(t,1,10)::date; END IF; RETURN NULL; EXCEPTION WHEN OTHERS THEN RETURN NULL; END $f$;
CREATE OR REPLACE FUNCTION gm_num(t TEXT) RETURNS NUMERIC LANGUAGE plpgsql IMMUTABLE AS $f$
BEGIN IF t ~ '^\s*-?\d+(\.\d+)?\s*$' THEN RETURN t::numeric; END IF; RETURN NULL; END $f$;
CREATE OR REPLACE FUNCTION gm_quand(t TEXT) RETURNS TIMESTAMPTZ LANGUAGE plpgsql STABLE AS $f$
BEGIN IF t ~ '^\d{12,14}$' THEN RETURN to_timestamp(t::numeric / 1000); END IF; RETURN NULL; END $f$;
CREATE OR REPLACE FUNCTION gm_bool(t TEXT) RETURNS BOOLEAN LANGUAGE sql IMMUTABLE AS $f$
  SELECT CASE WHEN lower(t) IN ('true','1','oui') THEN TRUE WHEN lower(t) IN ('false','0','non','') THEN FALSE END $f$;
CREATE OR REPLACE FUNCTION gm_leger(j JSONB) RETURNS JSONB LANGUAGE sql IMMUTABLE AS $f$
  SELECT j - 'voice' - 'file' - 'photo' - 'img' - 'data64' - 'pinP' - 'pinT' - 'pw' $f$;
CREATE OR REPLACE FUNCTION gm_eglise(nom_eglise TEXT) RETURNS BIGINT LANGUAGE sql STABLE AS $f$
  SELECT CASE WHEN COUNT(*) = 1 THEN MIN(id) END FROM churches WHERE lower(btrim(nom)) = lower(btrim(nom_eglise)) $f$;
CREATE OR REPLACE FUNCTION gm_membre(ch BIGINT, ref TEXT, nom_membre TEXT) RETURNS BIGINT LANGUAGE sql STABLE AS $f$
  SELECT id FROM members WHERE church_id = ch AND (legacy_id IN (ref, 'local:' || ref) OR lower(btrim(full_name)) = lower(btrim(nom_membre)))
  ORDER BY (legacy_id IN (ref, 'local:' || ref)) DESC NULLS LAST, id LIMIT 1 $f$;

-- insere ou met a jour une ligne (cle legacy_id) a partir d'un objet JSON { colonne : valeur }
CREATE OR REPLACE FUNCTION gm_ecrire(tbl TEXT, ligne JSONB) RETURNS BIGINT LANGUAGE plpgsql AS $f$
DECLARE c RECORD; cols TEXT[] := '{}'; vals TEXT[] := '{}'; maj TEXT[] := '{}'; v TEXT; nouvel BIGINT;
BEGIN
  FOR c IN SELECT a.attname AS n, format_type(a.atttypid, a.atttypmod) AS t, a.atttypmod AS m, a.attnotnull AS nn
           FROM pg_attribute a WHERE a.attrelid = tbl::regclass AND a.attnum > 0 AND NOT a.attisdropped AND ligne ? a.attname LOOP
    IF c.nn AND (ligne ->> c.n) IS NULL THEN CONTINUE; END IF;
    IF c.t = 'jsonb' THEN v := format('NULLIF($1->%L, ''null''::jsonb)', c.n);
    ELSIF c.t LIKE 'character varying(%' THEN v := format('left($1->>%L, %s)', c.n, c.m - 4);
    ELSE v := format('($1->>%L)::%s', c.n, c.t); END IF;
    cols := cols || quote_ident(c.n); vals := vals || v;
    IF c.n NOT IN ('legacy_id', 'created_at') THEN maj := maj || format('%I = EXCLUDED.%I', c.n, c.n); END IF;
  END LOOP;
  EXECUTE format('INSERT INTO %I (%s) VALUES (%s) ON CONFLICT (legacy_id) DO UPDATE SET %s RETURNING id', tbl,
    array_to_string(cols, ','), array_to_string(vals, ','), array_to_string(maj || 'legacy_id = EXCLUDED.legacy_id'::text, ',')) INTO nouvel USING ligne;
  RETURN nouvel;
END $f$;

-- fiche parente : renvoie son id, la cree si elle n'est pas encore arrivee
CREATE OR REPLACE FUNCTION gm_parent(tbl TEXT, cle TEXT, defaut JSONB) RETURNS BIGINT LANGUAGE plpgsql AS $f$
DECLARE r BIGINT;
BEGIN
  EXECUTE format('SELECT id FROM %I WHERE legacy_id = $1', tbl) INTO r USING cle;
  IF r IS NULL THEN r := gm_ecrire(tbl, defaut || jsonb_build_object('legacy_id', cle)); END IF;
  RETURN r;
END $f$;
CREATE OR REPLACE FUNCTION gm_chorale(ch BIGINT, nom_chorale TEXT) RETURNS BIGINT LANGUAGE plpgsql AS $f$
DECLARE n TEXT := COALESCE(NULLIF(btrim(nom_chorale), ''), 'Chorale non precisee');
BEGIN RETURN gm_parent('choirs', 'c' || ch || ':chor:' || md5(lower(n)), jsonb_build_object('church_id', ch, 'name', n)); END $f$;
CREATE OR REPLACE FUNCTION gm_prefixe() RETURNS TEXT LANGUAGE sql STABLE AS $f$
  SELECT COALESCE((SELECT NULLIF(left(regexp_replace(data->'data'->>'prefix', '\D', '', 'g'), 6), '') FROM app_records WHERE coll = 'numCfg' ORDER BY updated_at DESC LIMIT 1), '002') $f$;

-- ---------- magasin de donnees (app_records) -> tables des modules ----------
CREATE OR REPLACE FUNCTION gm_table_de(coll TEXT) RETURNS TEXT LANGUAGE sql IMMUTABLE AS $f$
  SELECT CASE coll
    WHEN 'ecoClasses' THEN 'sabbath_classes' WHEN 'ecoVisiteurs' THEN 'sabbath_visitors' WHEN 'ecoRapports' THEN 'sabbath_class_reports' WHEN 'gc_lecons' THEN 'sabbath_lessons'
    WHEN 'musChoeurs' THEN 'choirs' WHEN 'choList' THEN 'choirs' WHEN 'choChoristes' THEN 'choir_members' WHEN 'choPresences' THEN 'choir_attendance'
    WHEN 'choPatrimoine' THEN 'choir_assets' WHEN 'choPv' THEN 'choir_minutes' WHEN 'choCourrier' THEN 'choir_letters' WHEN 'choDiscipline' THEN 'choir_discipline' WHEN 'gc_musique' THEN 'worship_music'
    WHEN 'jaClubDefs' THEN 'ja_clubs' WHEN 'jaMembres' THEN 'ja_club_members' WHEN 'jaPres' THEN 'ja_attendance' WHEN 'jaLog' THEN 'ja_logs'
    WHEN 'numeros' THEN 'member_numbers' END $f$;

CREATE OR REPLACE FUNCTION gm_app(ch BIGINT, coll TEXT, rid TEXT, d JSONB, efface BOOLEAN) RETURNS VOID LANGUAGE plpgsql AS $f$
DECLARE t TEXT := gm_table_de(coll); k TEXT := gm_cle(ch, rid); b JSONB; pid BIGINT; nom TEXT; q TIMESTAMPTZ := gm_quand(d->>'ts');
BEGIN
  IF t IS NULL THEN RETURN; END IF;
  PERFORM pg_advisory_xact_lock(77310, ch::int);   -- deux envois simultanes se suivent : les liens (classe, chorale, club) sont toujours etablis
  nom := COALESCE(d->>'nom', d->>'name');
  IF t = 'choirs' THEN
    k := 'c' || ch || ':chor:' || md5(lower(COALESCE(NULLIF(btrim(nom), ''), 'Chorale non precisee')));
    IF efface THEN
      DELETE FROM choirs c WHERE c.legacy_id = k
        AND NOT EXISTS (SELECT 1 FROM app_records a WHERE a.church_id = ch AND a.coll IN ('musChoeurs','choList') AND lower(btrim(a.data->>'nom')) = lower(btrim(nom)))
        AND NOT EXISTS (SELECT 1 FROM choir_members WHERE choir_id = c.id) AND NOT EXISTS (SELECT 1 FROM choir_attendance WHERE choir_id = c.id)
        AND NOT EXISTS (SELECT 1 FROM choir_assets WHERE choir_id = c.id) AND NOT EXISTS (SELECT 1 FROM choir_minutes WHERE choir_id = c.id)
        AND NOT EXISTS (SELECT 1 FROM choir_letters WHERE choir_id = c.id) AND NOT EXISTS (SELECT 1 FROM choir_discipline WHERE choir_id = c.id)
        AND NOT EXISTS (SELECT 1 FROM choir_contributions WHERE choir_id = c.id);
    ELSE
      PERFORM gm_ecrire('choirs', jsonb_strip_nulls(jsonb_build_object('church_id', ch, 'name', COALESCE(NULLIF(btrim(nom), ''), 'Chorale non precisee'), 'created_by', d->>'par', 'legacy_id', k)));
    END IF;
    RETURN;
  END IF;
  IF efface OR gm_bool(d->>'del') IS TRUE THEN
    IF t = 'ja_clubs' THEN UPDATE ja_clubs SET is_deleted = TRUE WHERE legacy_id = k; RETURN; END IF;           -- le club reste visible, marque « supprime »
    IF t = 'choir_members' THEN UPDATE choir_attendance SET choir_member_id = NULL WHERE choir_member_id IN (SELECT id FROM choir_members WHERE legacy_id = k); END IF;
  END IF;
  IF efface OR gm_bool(d->>'del') IS TRUE THEN EXECUTE format('DELETE FROM %I WHERE legacy_id = $1', t) USING k; RETURN; END IF;
  b := jsonb_build_object('church_id', ch, 'legacy_id', k);
  IF q IS NOT NULL THEN b := b || jsonb_build_object('created_at', q); END IF;

  IF t = 'sabbath_classes' THEN
    pid := gm_ecrire(t, b || jsonb_build_object('name', nom, 'section_id', d->>'secId', 'member_ids', d->'memberIds', 'amount_usd', gm_num(d->>'usd'), 'amount_cdf', gm_num(d->>'cdf'), 'class_date', gm_date(d->>'date'), 'remarks', d->>'obs', 'created_by', d->>'par'));
    UPDATE sabbath_class_reports SET class_id = pid WHERE church_id = ch AND class_id IS NULL AND content->>'classId' = rid;
    UPDATE sabbath_transfers SET from_class_id = pid WHERE church_id = ch AND from_class_id IS NULL AND extra->>'classId' = rid AND extra->>'src' = 'classe';
  ELSIF t = 'sabbath_visitors' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('full_name', nom, 'visit_date', gm_date(d->>'date'), 'extra', d));
  ELSIF t = 'sabbath_class_reports' THEN
    SELECT id INTO pid FROM sabbath_classes WHERE legacy_id = gm_cle(ch, d->>'classId');
    PERFORM gm_ecrire(t, b || jsonb_build_object('class_id', pid, 'report_date', gm_date(d->>'date'), 'content', d));
  ELSIF t = 'sabbath_lessons' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('lesson_date', gm_date(COALESCE(d->>'sabbat', d->>'date')), 'title', d->>'titre', 'teacher', COALESCE(d->>'moniteur', d->>'enseignant', d->>'resp'), 'content', COALESCE(d->>'resume', d->>'texte', d->>'verset'), 'extra', d));
  ELSIF t = 'worship_music' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('title', d->>'titre', 'author', d->>'soliste', 'extra', d));
  ELSIF t = 'choir_members' THEN
    PERFORM gm_ecrire(t, (b - 'church_id') || jsonb_build_object('choir_id', gm_chorale(ch, d->>'chorale'), 'member_id', gm_membre(ch, d->>'mid', nom), 'full_name', COALESCE(nom, '(sans nom)'), 'voice', d->>'voix', 'status', d->>'statut', 'joined_on', gm_date(d->>'dateEntree'), 'extra', d));
    UPDATE choir_attendance SET choir_member_id = (SELECT id FROM choir_members WHERE legacy_id = k) WHERE choir_member_id IS NULL AND extra->>'choristeId' = rid AND choir_id = gm_chorale(ch, d->>'chorale');
    UPDATE choir_discipline SET choir_member_id = (SELECT id FROM choir_members WHERE legacy_id = k) WHERE choir_member_id IS NULL AND extra->>'choristeId' = rid AND choir_id = gm_chorale(ch, d->>'chorale');
    UPDATE choir_contributions SET choir_member_id = (SELECT id FROM choir_members WHERE legacy_id = k) WHERE choir_member_id IS NULL AND extra->>'choristeId' = rid AND choir_id = gm_chorale(ch, d->>'chorale');
  ELSIF t = 'choir_attendance' THEN
    SELECT id INTO pid FROM choir_members WHERE legacy_id = gm_cle(ch, d->>'choristeId');
    PERFORM gm_ecrire(t, (b - 'church_id') || jsonb_build_object('choir_id', gm_chorale(ch, d->>'chorale'), 'choir_member_id', pid, 'rehearsal_date', gm_date(d->>'date'), 'present', COALESCE(gm_bool(d->>'present'), TRUE), 'extra', d));
  ELSIF t = 'choir_assets' THEN
    PERFORM gm_ecrire(t, (b - 'church_id') || jsonb_build_object('choir_id', gm_chorale(ch, d->>'chorale'), 'name', nom, 'condition', d->>'etat', 'quantity', trunc(gm_num(d->>'qte'))::int, 'extra', d));
  ELSIF t = 'choir_minutes' THEN
    PERFORM gm_ecrire(t, (b - 'church_id') || jsonb_build_object('choir_id', gm_chorale(ch, d->>'chorale'), 'meeting_date', gm_date(d->>'date'), 'author', d->>'par', 'content', concat_ws(E'\n', 'Ordre du jour : ' || NULLIF(d->>'ordre',''), 'Deliberations : ' || NULLIF(d->>'delib',''), 'Decisions : ' || NULLIF(d->>'decis','')), 'extra', d));
  ELSIF t = 'choir_letters' THEN
    PERFORM gm_ecrire(t, (b - 'church_id') || jsonb_build_object('choir_id', gm_chorale(ch, d->>'chorale'), 'direction', d->>'sens', 'subject', COALESCE(d->>'objet', d->>'sujet'), 'content', COALESCE(d->>'contenu', d->>'resume', d->>'texte', d->>'corresp'), 'letter_date', gm_date(d->>'date'), 'extra', d));
  ELSIF t = 'choir_discipline' THEN
    SELECT id INTO pid FROM choir_members WHERE legacy_id = gm_cle(ch, d->>'choristeId');
    PERFORM gm_ecrire(t, (b - 'church_id') || jsonb_build_object('choir_id', gm_chorale(ch, d->>'chorale'), 'choir_member_id', pid, 'sanction', concat_ws(' - ', d->>'type', NULLIF(d->>'mesure','')), 'reason', d->>'motif', 'decided_on', gm_date(d->>'date'), 'extra', d));
  ELSIF t = 'ja_clubs' THEN
    pid := gm_ecrire(t, b || jsonb_build_object('name', COALESCE(nom, 'Club ' || rid), 'is_deleted', FALSE));
    UPDATE ja_attendance SET club_id = pid WHERE church_id = ch AND club_id IS NULL AND extra->>'clubId' = rid;
  ELSIF t = 'ja_club_members' THEN
    pid := gm_parent('ja_clubs', gm_cle(ch, COALESCE(d->>'clubId', 'sans_club')), jsonb_build_object('church_id', ch, 'name', 'Club ' || COALESCE(d->>'clubId', 'non precise')));
    PERFORM gm_ecrire(t, (b - 'church_id') || jsonb_build_object('club_id', pid, 'member_id', gm_membre(ch, d->>'mid', nom), 'full_name', nom, 'extra', d));
    UPDATE ja_attendance SET member_name = nom WHERE church_id = ch AND member_name IS NULL AND member_ref = rid;
  ELSIF t = 'ja_attendance' THEN
    SELECT id INTO pid FROM ja_clubs WHERE legacy_id = gm_cle(ch, d->>'clubId');
    PERFORM gm_ecrire(t, b || jsonb_build_object('club_id', pid, 'member_ref', COALESCE(d->>'memberId', d->>'mid'), 'member_name', COALESCE(nom, (SELECT full_name FROM ja_club_members WHERE legacy_id = gm_cle(ch, d->>'memberId'))), 'activity_date', gm_date(COALESCE(d->>'date', to_char(q, 'YYYY-MM-DD'))), 'activity_type', COALESCE(d->>'type', d->>'how'), 'present', COALESCE(gm_bool(d->>'present'), TRUE), 'extra', d));
  ELSIF t = 'ja_logs' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('action', COALESCE(d->>'a', d->>'action', d->>'type', d->>'k', 'progression'), 'detail', d));
  ELSIF t = 'member_numbers' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('member_id', gm_membre(ch, d->>'mid', nom), 'number', gm_prefixe() || (d->>'suf'), 'sex', d->>'sexe', 'birth_date', gm_date(d->>'naiss'), 'suffix', d->>'suf', 'issued_on', gm_date(d->>'date')));
  END IF;
END $f$;

CREATE OR REPLACE FUNCTION gm_trg_app() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
DECLARE r app_records; n RECORD;
BEGIN
  IF TG_OP = 'DELETE' THEN r := OLD; ELSE r := NEW; END IF;
  BEGIN
    IF TG_OP = 'UPDATE' AND r.coll IN ('musChoeurs','choList') AND lower(btrim(OLD.data->>'nom')) IS DISTINCT FROM lower(btrim(NEW.data->>'nom')) THEN
      UPDATE choirs SET name = left(btrim(NEW.data->>'nom'), 150), legacy_id = 'c' || r.church_id || ':chor:' || md5(lower(btrim(NEW.data->>'nom')))
       WHERE legacy_id = 'c' || r.church_id || ':chor:' || md5(lower(btrim(OLD.data->>'nom')))
         AND NOT EXISTS (SELECT 1 FROM choirs WHERE legacy_id = 'c' || r.church_id || ':chor:' || md5(lower(btrim(NEW.data->>'nom'))));
    END IF;
    PERFORM gm_app(r.church_id, r.coll, r.rid, r.data, TG_OP = 'DELETE');
    IF r.coll = 'numCfg' THEN
      FOR n IN SELECT church_id, rid, data FROM app_records WHERE coll = 'numeros' LOOP PERFORM gm_app(n.church_id, 'numeros', n.rid, n.data, FALSE); END LOOP;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO gegiss_miroir_erreurs (source, reference, message) VALUES (left(r.coll, 60), left(r.church_id || ':' || r.rid, 200), SQLERRM);
  END;
  RETURN NULL;
END $f$;
DROP TRIGGER IF EXISTS gm_app_records ON app_records;
CREATE TRIGGER gm_app_records AFTER INSERT OR UPDATE OR DELETE ON app_records FOR EACH ROW EXECUTE FUNCTION gm_trg_app();

-- ---------- relais (messages, groupes, appels, plannings) -> tables des modules ----------
CREATE OR REPLACE FUNCTION gm_table_relais(k TEXT, d JSONB) RETURNS TEXT LANGUAGE sql IMMUTABLE AS $f$
  SELECT CASE k
    WHEN 'chat' THEN 'chat_messages' WHEN 'contact' THEN 'contact_messages' WHEN 'cgroups' THEN 'church_groups' WHEN 'cmsgs' THEN 'church_group_messages'
    WHEN 'pchat' THEN 'private_chats' WHEN 'pgroups' THEN 'private_groups' WHEN 'pgchat' THEN 'private_group_messages' WHEN 'calls' THEN 'call_logs'
    WHEN 'fchat' THEN 'federation_chat' WHEN 'fedgroups' THEN 'federation_groups' WHEN 'fedgroupmsg' THEN 'federation_group_messages'
    WHEN 'chorPlan54' THEN 'choir_plans' WHEN 'planMus54' THEN 'music_plans' WHEN 'chinter' THEN 'choir_exchanges' WHEN 'chinterRep' THEN 'choir_exchanges'
    WHEN 'muscal' THEN CASE WHEN d->>'t' = 'plan' THEN 'music_plans' ELSE 'music_calendar' END END $f$;

CREATE OR REPLACE FUNCTION gm_relais(r relay_items) RETURNS VOID LANGUAGE plpgsql AS $f$
DECLARE d JSONB; t TEXT; k TEXT := gm_idr(r.id); b JSONB; ch BIGINT; pid BIGINT; q TIMESTAMPTZ;
BEGIN
  IF r.k NOT IN ('chat','contact','cgroups','cmsgs','pchat','pgroups','pgchat','calls','fchat','fedgroups','fedgroupmsg','chorPlan54','planMus54','chinter','chinterRep','muscal') THEN RETURN; END IF;
  IF r.del = 1 THEN
    IF r.k = 'muscal' THEN DELETE FROM music_plans WHERE legacy_id = k; DELETE FROM music_calendar WHERE legacy_id = k;
    ELSE EXECUTE format('DELETE FROM %I WHERE legacy_id = $1', gm_table_relais(r.k, '{}')) USING k; END IF;
    RETURN;
  END IF;
  PERFORM pg_advisory_xact_lock(77311, 0);
  d := r.body::jsonb; t := gm_table_relais(r.k, d); q := gm_quand(COALESCE(d->>'ts', d->>'created'));
  ch := COALESCE(r.owner_church_id, gm_eglise(d->>'egl'), gm_eglise(r.a));
  b := jsonb_build_object('legacy_id', k, 'church_id', ch);
  IF q IS NOT NULL THEN b := b || jsonb_build_object('created_at', q); END IF;
  IF ch IS NULL AND t IN ('church_groups','choir_plans','music_plans','music_calendar') THEN RAISE EXCEPTION 'Eglise introuvable : %', COALESCE(d->>'egl', r.a); END IF;

  IF t = 'chat_messages' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('sender_ref', d->>'from', 'recipient_ref', d->>'to', 'body', d->>'txt', 'sent_by', d->>'by', 'extra', gm_leger(d)));
  ELSIF t = 'contact_messages' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('person', d->>'pers', 'author', d->>'par', 'subject', d->>'sujet', 'body', d->>'msg', 'thread_id', d->>'thread', 'recipient', d->>'to', 'reply_to', d->>'replyTo', 'is_public', COALESCE(gm_bool(d->>'pub'), FALSE), 'fed_audit', COALESCE(gm_bool(d->>'auditFed'), FALSE), 'read_by', d->'readBy', 'sent_at', COALESCE(q, gm_date(d->>'date')::timestamptz)));
  ELSIF t = 'church_groups' THEN
    pid := gm_ecrire(t, b || jsonb_build_object('name', COALESCE(d->>'name', 'Groupe'), 'admins', d->'admins', 'extra', gm_leger(d)));
    UPDATE church_group_messages m SET group_id = pid FROM relay_items x WHERE m.group_id IS NULL AND x.k = 'cmsgs' AND gm_idr(x.id) = m.legacy_id AND x.body::jsonb->>'gid' = r.id;
  ELSIF t = 'church_group_messages' THEN
    SELECT id INTO pid FROM church_groups WHERE legacy_id = gm_idr(d->>'gid');
    PERFORM gm_ecrire(t, b || jsonb_build_object('group_id', pid, 'sender', COALESCE(d->>'nom', d->>'by', d->>'from'), 'body', COALESCE(d->>'text', d->>'txt', '[' || (d->>'t') || ']')));
  ELSIF t = 'private_chats' THEN
    PERFORM gm_ecrire(t, (b - 'church_id') || jsonb_build_object('sender_ref', d->>'from', 'recipient_ref', d->>'to', 'body', d->>'txt', 'read_by', d->'readBy'));
  ELSIF t = 'private_groups' THEN
    PERFORM gm_ecrire(t, (b - 'church_id') || jsonb_build_object('name', d->>'name', 'members', d->'members', 'created_by', d->>'createdBy'));
  ELSIF t = 'private_group_messages' THEN
    pid := gm_parent('private_groups', gm_idr(d->>'gid'), jsonb_build_object('name', 'Groupe'));
    PERFORM gm_ecrire(t, (b - 'church_id') || jsonb_build_object('group_id', pid, 'sender_ref', d->>'from', 'body', d->>'txt'));
  ELSIF t = 'call_logs' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('caller_ref', d->>'from', 'callee_ref', d->>'to', 'call_type', d->>'kind', 'status', COALESCE(d->>'st', d->>'status'), 'started_at', q, 'ended_at', gm_quand(d->>'end'), 'extra', gm_leger(d)));
  ELSIF t = 'federation_chat' THEN
    PERFORM gm_ecrire(t, (b - 'church_id') || jsonb_build_object('from_fed', d->>'ff', 'to_fed', d->>'tf', 'topic', d->>'topic', 'body', d->>'txt'));
  ELSIF t = 'federation_groups' THEN
    PERFORM gm_ecrire(t, (b - 'church_id') || jsonb_build_object('name', COALESCE(d->>'name', d->>'nom', 'Groupe'), 'feds', d->'feds'));
  ELSIF t = 'federation_group_messages' THEN
    pid := gm_parent('federation_groups', gm_idr(d->>'gid'), jsonb_build_object('name', 'Groupe'));
    PERFORM gm_ecrire(t, (b - 'church_id') || jsonb_build_object('group_id', pid, 'federation_code', d->>'fed', 'sender', COALESCE(d->>'by', d->>'nom'), 'body', COALESCE(d->>'txt', d->>'text')));
  ELSIF t IN ('choir_plans','music_plans') THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('plan_date', gm_date(d->>'date'), 'content', gm_leger(d)));
  ELSIF t = 'music_calendar' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('event_date', gm_date(d->>'date'), 'title', COALESCE(d->>'objet', d->>'titre', CASE d->>'t' WHEN 'cal' THEN 'Calendrier ' || (d->>'an') || ' T' || (d->>'tri') ELSE d->>'t' END), 'content', gm_leger(d)));
  ELSIF t = 'choir_exchanges' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('exchange_type', r.k, 'from_church', d->>'fromEgl', 'to_church', d->>'toEgl', 'event_date', gm_date(d->>'date'), 'content', gm_leger(d)));
  END IF;
END $f$;

CREATE OR REPLACE FUNCTION gm_trg_relais() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
BEGIN
  BEGIN PERFORM gm_relais(NEW);
  EXCEPTION WHEN OTHERS THEN INSERT INTO gegiss_miroir_erreurs (source, reference, message) VALUES (left('relais:' || NEW.k, 60), left(NEW.id, 200), SQLERRM); END;
  RETURN NULL;
END $f$;
DROP TRIGGER IF EXISTS gm_relay_items ON relay_items;
CREATE TRIGGER gm_relay_items AFTER INSERT OR UPDATE ON relay_items FOR EACH ROW EXECUTE FUNCTION gm_trg_relais();

-- ---------- tresorerie : rattache membre et classe aux contributions / transferts de l'Ecole du Sabbat ----------
CREATE OR REPLACE FUNCTION gm_trg_sabbat_argent() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
DECLARE c BIGINT;
BEGIN
  BEGIN
    NEW.member_id := COALESCE(gm_membre(NEW.church_id, NEW.extra->>'memberId', NEW.extra->>'member'), NEW.member_id);
    IF TG_TABLE_NAME = 'sabbath_transfers' THEN
      PERFORM pg_advisory_xact_lock(77310, NEW.church_id::int);
      SELECT id INTO c FROM sabbath_classes WHERE legacy_id = gm_cle(NEW.church_id, NEW.extra->>'classId');
      IF NEW.extra->>'src' = 'classe' THEN NEW.from_class_id := c; END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN NULL; END;
  RETURN NEW;
END $f$;
DROP TRIGGER IF EXISTS gm_sab_contrib ON sabbath_contributions;
CREATE TRIGGER gm_sab_contrib BEFORE INSERT OR UPDATE ON sabbath_contributions FOR EACH ROW EXECUTE FUNCTION gm_trg_sabbat_argent();
DROP TRIGGER IF EXISTS gm_sab_transf ON sabbath_transfers;
CREATE TRIGGER gm_sab_transf BEFORE INSERT OR UPDATE ON sabbath_transfers FOR EACH ROW EXECUTE FUNCTION gm_trg_sabbat_argent();

-- contributions des chorales (tresorerie, references « g_ ») -> choir_contributions
CREATE OR REPLACE FUNCTION gm_choir_don(r department_finance_entries, efface BOOLEAN) RETURNS VOID LANGUAGE plpgsql AS $f$
DECLARE k TEXT; d JSONB := r.extra::jsonb; pid BIGINT;
BEGIN
  IF r.legacy_id NOT LIKE 'g\_%' THEN RETURN; END IF;
  k := gm_cle(r.church_id, r.legacy_id);
  PERFORM pg_advisory_xact_lock(77310, r.church_id::int);
  IF efface THEN DELETE FROM choir_contributions WHERE legacy_id = k; RETURN; END IF;
  SELECT id INTO pid FROM choir_members WHERE legacy_id = gm_cle(r.church_id, d->>'choristeId');
  PERFORM gm_ecrire('choir_contributions', jsonb_build_object('legacy_id', k, 'choir_id', gm_chorale(r.church_id, d->>'chorale'), 'choir_member_id', pid, 'amount', r.amount, 'currency', r.currency, 'paid_on', r.entry_date, 'label', COALESCE(NULLIF(d->>'cat',''), r.label), 'extra', d));
END $f$;
CREATE OR REPLACE FUNCTION gm_trg_choir_don() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
DECLARE r department_finance_entries;
BEGIN
  IF TG_OP = 'DELETE' THEN r := OLD; ELSE r := NEW; END IF;
  BEGIN PERFORM gm_choir_don(r, TG_OP = 'DELETE');
  EXCEPTION WHEN OTHERS THEN INSERT INTO gegiss_miroir_erreurs (source, reference, message) VALUES ('tresorerie:chorale', left(r.legacy_id, 200), SQLERRM); END;
  RETURN NULL;
END $f$;
DROP TRIGGER IF EXISTS gm_choir_money ON department_finance_entries;
CREATE TRIGGER gm_choir_money AFTER INSERT OR UPDATE OR DELETE ON department_finance_entries FOR EACH ROW EXECUTE FUNCTION gm_trg_choir_don();

-- ---------- recopie de tout ce qui est deja enregistre (parents d'abord) ----------
CREATE OR REPLACE FUNCTION gm_tout_recopier() RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
DECLARE a RECORD; r relay_items; m department_finance_entries; n INTEGER;
BEGIN
  DELETE FROM gegiss_miroir_erreurs;
  FOR a IN SELECT church_id, coll, rid, data FROM app_records WHERE gm_table_de(coll) IS NOT NULL
           ORDER BY CASE gm_table_de(coll) WHEN 'choirs' THEN 1 WHEN 'sabbath_classes' THEN 1 WHEN 'ja_clubs' THEN 1 WHEN 'choir_members' THEN 2 WHEN 'ja_club_members' THEN 2 ELSE 3 END, id LOOP
    BEGIN PERFORM gm_app(a.church_id, a.coll, a.rid, a.data, FALSE);
    EXCEPTION WHEN OTHERS THEN INSERT INTO gegiss_miroir_erreurs (source, reference, message) VALUES (left(a.coll, 60), left(a.church_id || ':' || a.rid, 200), SQLERRM); END;
  END LOOP;
  FOR r IN SELECT * FROM relay_items ORDER BY CASE WHEN k IN ('cgroups','pgroups','fedgroups') THEN 1 ELSE 2 END, srv LOOP
    BEGIN PERFORM gm_relais(r);
    EXCEPTION WHEN OTHERS THEN INSERT INTO gegiss_miroir_erreurs (source, reference, message) VALUES (left('relais:' || r.k, 60), left(r.id, 200), SQLERRM); END;
  END LOOP;
  UPDATE sabbath_contributions SET extra = extra WHERE member_id IS NULL;
  UPDATE sabbath_transfers SET extra = extra WHERE from_class_id IS NULL;
  FOR m IN SELECT * FROM department_finance_entries LOOP
    BEGIN PERFORM gm_choir_don(m, FALSE);
    EXCEPTION WHEN OTHERS THEN INSERT INTO gegiss_miroir_erreurs (source, reference, message) VALUES ('tresorerie:chorale', left(m.legacy_id, 200), SQLERRM); END;
  END LOOP;
  SELECT COUNT(*) INTO n FROM gegiss_miroir_erreurs; RETURN n;
END $f$;

REVOKE ALL ON FUNCTION gm_tout_recopier() FROM PUBLIC;

-- ---------- repertoire : quel formulaire va dans quelle table ----------
CREATE TABLE IF NOT EXISTS gegiss_correspondance (
  ordre INTEGER PRIMARY KEY, module VARCHAR(40) NOT NULL, formulaire VARCHAR(80) NOT NULL, table_base VARCHAR(60) NOT NULL, reference VARCHAR(60) NOT NULL);
DELETE FROM gegiss_correspondance;
INSERT INTO gegiss_correspondance VALUES
 (10,'Ecole du Sabbat','Classes','sabbath_classes','ecoClasses'),(11,'Ecole du Sabbat','Suivi quotidien des classes','sabbath_class_reports','ecoRapports'),
 (12,'Ecole du Sabbat','Visiteurs','sabbath_visitors','ecoVisiteurs'),(13,'Ecole du Sabbat','Contributions','sabbath_contributions','tresorerie X'),
 (14,'Ecole du Sabbat','Transferts','sabbath_transfers','tresorerie Y'),(15,'Ecole du Sabbat','Lecons','sabbath_lessons','gc_lecons'),
 (20,'Musique','Chorales','choirs','musChoeurs / choList'),(21,'Musique','Choristes','choir_members','choChoristes'),(22,'Musique','Presences','choir_attendance','choPresences'),
 (23,'Musique','Patrimoine','choir_assets','choPatrimoine'),(24,'Musique','Proces-verbaux','choir_minutes','choPv'),(25,'Musique','Courrier','choir_letters','choCourrier'),
 (26,'Musique','Discipline','choir_discipline','choDiscipline'),(27,'Musique','Contributions','choir_contributions','tresorerie G'),(28,'Musique','Planning des chorales','choir_plans','chorPlan54'),
 (29,'Musique','Planification musicale','music_plans','planMus54 / muscal'),(30,'Musique','Calendrier et messages','music_calendar','muscal'),(31,'Musique','Echanges entre chorales','choir_exchanges','chinter'),
 (32,'Musique','Chants des cultes','worship_music','gc_musique'),
 (40,'J.A.','Clubs','ja_clubs','jaClubDefs'),(41,'J.A.','Membres des clubs','ja_club_members','jaMembres'),(42,'J.A.','Presences','ja_attendance','jaPres'),(43,'J.A.','Journal de progression','ja_logs','jaLog'),
 (50,'Echanges et contacts','Numeros de membres','member_numbers','numeros'),(51,'Echanges et contacts','Messagerie directe','chat_messages','chat'),(52,'Echanges et contacts','Messages / contact','contact_messages','contact'),
 (53,'Echanges et contacts','Groupes de l''eglise','church_groups','cgroups'),(54,'Echanges et contacts','Messages de groupe','church_group_messages','cmsgs'),
 (55,'Echanges et contacts','Discussions privees','private_chats','pchat'),(56,'Echanges et contacts','Groupes prives','private_groups','pgroups'),(57,'Echanges et contacts','Messages de groupes prives','private_group_messages','pgchat'),
 (58,'Echanges et contacts','Appels','call_logs','calls'),(59,'Echanges et contacts','Echanges entre federations','federation_chat','fchat'),
 (60,'Echanges et contacts','Groupes de federations','federation_groups','fedgroups'),(61,'Echanges et contacts','Messages des groupes de federations','federation_group_messages','fedgroupmsg');

CREATE OR REPLACE FUNCTION gm_controle() RETURNS TABLE(module TEXT, formulaire TEXT, table_base TEXT, lignes BIGINT) LANGUAGE plpgsql AS $f$
DECLARE c RECORD;
BEGIN
  FOR c IN SELECT * FROM gegiss_correspondance ORDER BY ordre LOOP
    module := c.module; formulaire := c.formulaire; table_base := c.table_base;
    EXECUTE format('SELECT COUNT(*) FROM %I', c.table_base) INTO lignes; RETURN NEXT;
  END LOOP;
END $f$;
CREATE OR REPLACE VIEW v_controle_modules AS SELECT * FROM gm_controle();

DO $$ DECLARE g RECORD; t TEXT; BEGIN
  FOR g IN SELECT DISTINCT grantee FROM information_schema.role_table_grants WHERE table_schema = 'public' AND table_name = 'app_records' AND grantee <> 'PUBLIC' LOOP
    FOREACH t IN ARRAY ARRAY['ja_attendance','choir_exchanges','gegiss_correspondance','gegiss_miroir_erreurs','v_controle_modules'] LOOP
      EXECUTE format('GRANT SELECT ON %I TO %I', t, g.grantee); END LOOP; END LOOP; END $$;

SELECT gm_tout_recopier();
COMMIT;
