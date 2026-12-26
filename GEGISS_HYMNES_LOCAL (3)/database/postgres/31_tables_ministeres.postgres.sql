-- GEGISS 31 : « Ministeres et departements » : chaque sous-module ecrit dans SA table.
-- Additif et idempotent (a lancer apres le 30). Aucune table n'est supprimee ni videe.
-- Une erreur de recopie ne bloque jamais l'enregistrement : elle est notee dans gegiss_miroir_erreurs.
BEGIN;
SET LOCAL client_encoding = 'UTF8';

-- ---------- departements : nom <-> code ----------
CREATE OR REPLACE FUNCTION gm31_noms() RETURNS TABLE(code TEXT, nom TEXT) LANGUAGE sql IMMUTABLE AS $f$
  VALUES ('musique','Musique'),('mifem','MIFEM'),('dorcas','Dorcas'),('coordmiss','Coordinateur missionnaire'),('publication','Ministère de publication'),
         ('ja','Jeunesse Adventiste (J.A)'),('enfants','Ministère des enfants'),('communication','Communication'),('education','Éducation'),('viefamille','Vie et familles'),
         ('minperso','Ministère Personnel'),('ecole','École du Sabbat'),('developpement','Développement'),('gcv','G.C.V'),('secretariat','Secrétariat'),('finance','Finance'),('biens','Gestion des biens') $f$;
CREATE OR REPLACE FUNCTION gm31_plat(t TEXT) RETURNS TEXT LANGUAGE sql IMMUTABLE AS $f$
  SELECT regexp_replace(translate(lower(COALESCE(t,'')), 'àâäéèêëîïôöùûüçÉÈÊÀÂÎÔÙÛÇ', 'aaaeeeeiioouuuceeeaaiouuc'), '[^a-z0-9]+', '', 'g') $f$;

-- renvoie le departement de l'eglise (par code ou par nom), le cree s'il manque
CREATE OR REPLACE FUNCTION gm31_dep(ch BIGINT, cle TEXT, nom_dep TEXT) RETURNS BIGINT LANGUAGE plpgsql AS $f$
DECLARE r BIGINT; c TEXT := NULLIF(btrim(COALESCE(cle,'')), ''); n TEXT := NULLIF(btrim(COALESCE(nom_dep,'')), '');
BEGIN
  IF ch IS NULL OR (c IS NULL AND n IS NULL) THEN RETURN NULL; END IF;
  IF c IS NULL THEN SELECT x.code INTO c FROM gm31_noms() x WHERE gm31_plat(x.nom) = gm31_plat(n) OR x.code = gm31_plat(n) LIMIT 1; END IF;
  IF n IS NULL THEN SELECT x.nom INTO n FROM gm31_noms() x WHERE x.code = c; n := COALESCE(n, c); END IF;
  SELECT id INTO r FROM departments WHERE church_id = ch AND (gm31_plat(name) = gm31_plat(n) OR (c IS NOT NULL AND code = c))
    ORDER BY (legacy_id IS NOT NULL AND legacy_id NOT LIKE 'c%:dep:%') DESC, id LIMIT 1;
  IF r IS NULL THEN
    r := gm_ecrire('departments', jsonb_strip_nulls(jsonb_build_object('church_id', ch, 'name', n, 'code', c, 'is_active', TRUE, 'is_custom', FALSE,
         'legacy_id', 'c' || ch || ':dep:' || md5(gm31_plat(n)))));
  END IF;
  RETURN r;
END $f$;

CREATE OR REPLACE FUNCTION gm31_table_de(coll TEXT) RETURNS TEXT LANGUAGE sql IMMUTABLE AS $f$
  SELECT CASE coll
    WHEN 'depts' THEN 'departments' WHEN 'depEv' THEN 'department_events' WHEN 'acts' THEN 'activities'
    WHEN 'anciens' THEN 'elders' WHEN 'ancMsgs' THEN 'elder_messages' WHEN 'comite' THEN 'committee_members' WHEN 'comDiff' THEN 'committee_diffusions'
    WHEN 'tal50' THEN 'talents' WHEN 'passations' THEN 'handover_records' WHEN 'gcv' THEN 'gcv_records' WHEN 'gcvRapports' THEN 'gcv_reports'
    WHEN 'visitesPast' THEN 'pastoral_visits' WHEN 'minperso' THEN 'personal_ministries' WHEN 'docs' THEN 'documents' END $f$;

-- ---------- magasin de donnees (app_records) -> tables ----------
CREATE OR REPLACE FUNCTION gm31_app(ch BIGINT, coll TEXT, rid TEXT, d JSONB, efface BOOLEAN) RETURNS VOID LANGUAGE plpgsql AS $f$
DECLARE t TEXT := gm31_table_de(coll); k TEXT := gm_cle(ch, rid); b JSONB; pid BIGINT; mid BIGINT; nm TEXT; q TIMESTAMPTZ := gm_quand(d->>'ts');
BEGIN
  IF t IS NULL THEN RETURN; END IF;
  PERFORM pg_advisory_xact_lock(77312, ch::int);
  nm := NULLIF(btrim(COALESCE(d->>'nom', d->>'name', '')), '');
  IF efface OR gm_bool(d->>'del') IS TRUE THEN
    IF t = 'departments' THEN UPDATE departments SET is_active = FALSE WHERE legacy_id = k; RETURN; END IF;   -- jamais supprime : marque inactif
    EXECUTE format('DELETE FROM %I WHERE legacy_id = $1', t) USING k;
    IF t = 'department_events' THEN DELETE FROM education_records WHERE legacy_id = k; END IF;
    RETURN;
  END IF;
  b := jsonb_build_object('church_id', ch, 'legacy_id', k);
  IF q IS NOT NULL THEN b := b || jsonb_build_object('created_at', q); END IF;

  IF t = 'departments' THEN
    IF nm IS NULL THEN RETURN; END IF;
    UPDATE departments SET legacy_id = k WHERE id = (SELECT id FROM departments WHERE church_id = ch AND gm31_plat(name) = gm31_plat(nm)
        AND (legacy_id IS NULL OR legacy_id LIKE 'c%:dep:%') ORDER BY id LIMIT 1) AND NOT EXISTS (SELECT 1 FROM departments WHERE legacy_id = k);
    pid := gm_ecrire(t, b || jsonb_strip_nulls(jsonb_build_object('name', nm, 'head_name', d->>'resp', 'description', d->>'desc', 'icon', d->>'icon',
        'code', (SELECT x.code FROM gm31_noms() x WHERE gm31_plat(x.nom) = gm31_plat(nm) LIMIT 1), 'is_custom', (d->>'sys') IS NULL, 'is_active', TRUE)));
    IF NULLIF(btrim(COALESCE(d->>'resp','')), '') IS NOT NULL THEN
      mid := gm_membre(ch, d->>'respId', d->>'resp');
      IF mid IS NOT NULL THEN INSERT INTO department_members (department_id, member_id, role) VALUES (pid, mid, 'Responsable')
        ON CONFLICT (department_id, member_id) DO UPDATE SET role = 'Responsable'; END IF;
    END IF;
  ELSIF t = 'department_events' THEN
    pid := gm31_dep(ch, d->>'dep', NULL);
    PERFORM gm_ecrire(t, b || jsonb_build_object('department_id', pid, 'title', COALESCE(d->>'titre', d->>'nom'), 'event_date', gm_date(d->>'date'), 'place', d->>'lieu', 'note', d->>'note', 'extra', d));
    IF d->>'dep' = 'education' THEN
      PERFORM gm_ecrire('education_records', b || jsonb_build_object('title', COALESCE(d->>'titre', d->>'nom'), 'content', d));
    END IF;
  ELSIF t = 'activities' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('department_id', gm31_dep(ch, NULL, d->>'dept'), 'title', nm, 'description', d->>'plan', 'activity_date', gm_date(d->>'date'), 'status', d->>'etat', 'extra', d));
  ELSIF t = 'elders' THEN
    pid := gm_ecrire(t, b || jsonb_build_object('member_id', gm_membre(ch, d->>'mid', nm), 'full_name', nm, 'role', d->>'dept', 'start_date', gm_date(d->>'date'), 'end_date', gm_date(d->>'fin'), 'status', COALESCE(d->>'st', 'Actif'), 'extra', d));
    UPDATE elder_messages m SET elder_id = pid FROM app_records a WHERE m.elder_id IS NULL AND m.church_id = ch AND a.church_id = ch AND a.coll = 'ancMsgs' AND m.legacy_id = gm_cle(ch, a.rid) AND a.data->>'aid' = gm31_app.rid;
  ELSIF t = 'elder_messages' THEN
    SELECT id INTO pid FROM elders WHERE legacy_id = gm_cle(ch, d->>'aid');
    PERFORM gm_ecrire(t, b || jsonb_build_object('elder_id', pid, 'from_elder', COALESCE(gm_bool(d->>'fromAnc'), FALSE), 'body', COALESCE(d->>'txt', ''), 'sent_at', COALESCE(q, gm_date(d->>'date')::timestamptz, now())));
  ELSIF t = 'committee_members' THEN
    mid := gm_membre(ch, d->>'mid', nm);
    PERFORM gm_ecrire(t, b || jsonb_build_object('member_id', mid, 'full_name', nm, 'position', d->>'poste', 'department', d->>'dept', 'term_start', gm_date(d->>'debut'), 'term_end', gm_date(d->>'fin'), 'mode', d->>'mode'));
    IF mid IS NOT NULL AND NULLIF(btrim(COALESCE(d->>'dept','')), '') IS NOT NULL THEN
      INSERT INTO department_members (department_id, member_id, role, since) VALUES (gm31_dep(ch, NULL, d->>'dept'), mid, left(d->>'poste', 60), gm_date(d->>'debut'))
        ON CONFLICT (department_id, member_id) DO UPDATE SET role = EXCLUDED.role, since = EXCLUDED.since;
    END IF;
  ELSIF t = 'committee_diffusions' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('subject', d->>'titre', 'body', d->>'txt', 'sent_at', COALESCE(q, gm_date(d->>'date')::timestamptz)));
  ELSIF t = 'talents' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('member_id', gm_membre(ch, d->>'mid', nm), 'full_name', nm, 'phone', d->>'tel',
      'talent', CASE WHEN jsonb_typeof(d->'tal') = 'array' THEN (SELECT string_agg(x, ', ') FROM jsonb_array_elements_text(d->'tal') x) ELSE d->>'tal' END, 'note', d->>'note'));
  ELSIF t = 'handover_records' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object(
      'outgoing', CASE WHEN jsonb_typeof(d->'lignes') = 'array' THEN (SELECT string_agg(NULLIF(x->>'sortant',''), ', ') FROM jsonb_array_elements(d->'lignes') x) END,
      'incoming', CASE WHEN jsonb_typeof(d->'lignes') = 'array' THEN (SELECT string_agg(NULLIF(x->>'entrant',''), ', ') FROM jsonb_array_elements(d->'lignes') x) END,
      'handover_date', gm_date(d->>'date'), 'content', d));
  ELSIF t = 'gcv_records' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('title', COALESCE(d->>'titre', nm), 'content', d));
  ELSIF t = 'gcv_reports' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('report_date', gm_date(COALESCE(d->>'date_creation', d->>'date')), 'content', d));
  ELSIF t = 'pastoral_visits' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('member_id', gm_membre(ch, d->>'mid', d->>'pers'), 'visit_date', gm_date(d->>'date'), 'visitor', d->>'par', 'purpose', d->>'motif', 'note', COALESCE(d->>'note', d->>'pers'), 'extra', d));
  ELSIF t = 'personal_ministries' THEN
    -- une ancienne fiche deja reprise dans le planning (oldId) n'est pas recopiee deux fois
    IF EXISTS (SELECT 1 FROM relay_items r WHERE r.k = 'plan53' AND r.del = 0 AND r.body LIKE '%' || rid || '%' AND r.body::jsonb->>'oldId' = rid) THEN RETURN; END IF;
    PERFORM gm_ecrire(t, b || jsonb_build_object('program_type', d->>'type', 'subject', COALESCE(d->>'titre', d->>'sujet'), 'content', d->>'obs', 'person', d->>'personne', 'program_date', gm_date(d->>'date'), 'status', d->>'statut', 'created_by', d->>'par'));
  ELSIF t = 'documents' THEN
    PERFORM gm_ecrire(t, b || jsonb_build_object('ref', d->>'ref', 'doc_type', COALESCE(d->>'type', d->>'nat'), 'direction', d->>'sens', 'subject', COALESCE(d->>'objet', d->>'sujet', d->>'titre'),
      'content', COALESCE(d->>'contenu', d->>'texte', d->>'corps', d->>'desc'), 'department', COALESCE(d->>'dep', d->>'dept'), 'status', d->>'st', 'secretary', d->>'sec', 'created_by', d->>'par', 'doc_date', gm_date(d->>'date'), 'extra', gm_leger(d) - 'att'));
  END IF;
END $f$;

CREATE OR REPLACE FUNCTION gm31_trg_app() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
DECLARE r app_records;
BEGIN
  IF TG_OP = 'DELETE' THEN r := OLD; ELSE r := NEW; END IF;
  BEGIN PERFORM gm31_app(r.church_id, r.coll, r.rid, r.data, TG_OP = 'DELETE');
  EXCEPTION WHEN OTHERS THEN INSERT INTO gegiss_miroir_erreurs (source, reference, message) VALUES (left('m31:' || r.coll, 60), left(r.church_id || ':' || r.rid, 200), SQLERRM); END;
  RETURN NULL;
END $f$;
DROP TRIGGER IF EXISTS gm31_app_records ON app_records;
CREATE TRIGGER gm31_app_records AFTER INSERT OR UPDATE OR DELETE ON app_records FOR EACH ROW EXECUTE FUNCTION gm31_trg_app();

-- ---------- relais : demandes de besoin et plannings des departements ----------
CREATE OR REPLACE FUNCTION gm31_relais(r relay_items) RETURNS VOID LANGUAGE plpgsql AS $f$
DECLARE d JSONB; k TEXT := gm_idr(r.id); b JSONB; ch BIGINT; q TIMESTAMPTZ;
BEGIN
  IF r.k NOT IN ('besoins','plan53') THEN RETURN; END IF;
  IF r.del = 1 THEN
    IF r.k = 'besoins' THEN DELETE FROM church_needs WHERE legacy_id = k;
    ELSE DELETE FROM personal_ministries WHERE legacy_id = k; DELETE FROM department_events WHERE legacy_id = k; END IF;
    RETURN;
  END IF;
  d := r.body::jsonb; q := gm_quand(d->>'ts');
  IF d->>'kind' = 'lot' THEN RETURN; END IF;
  ch := COALESCE(r.owner_church_id, gm_eglise(d->>'egl'), gm_eglise(r.a));
  IF ch IS NULL THEN RAISE EXCEPTION 'Eglise introuvable : %', COALESCE(d->>'egl', r.a); END IF;
  PERFORM pg_advisory_xact_lock(77312, ch::int);
  b := jsonb_build_object('legacy_id', k, 'church_id', ch);
  IF q IS NOT NULL THEN b := b || jsonb_build_object('created_at', q); END IF;
  IF r.k = 'besoins' THEN
    PERFORM gm_ecrire('church_needs', b || jsonb_build_object('title', COALESCE(NULLIF(d->>'motif',''), d->>'ref', 'Besoin'), 'description', d->>'description', 'estimated_cost', gm_num(d->>'montant'),
      'currency', d->>'dev', 'priority', d->>'priorite', 'status', d->>'statut', 'requested_by', concat_ws(' - ', NULLIF(d->>'parNom',''), NULLIF(d->>'dept','')), 'extra', gm_leger(d) - 'piece'));
  ELSIF d->>'dept' = 'minperso' THEN
    IF NULLIF(d->>'oldId','') IS NOT NULL THEN DELETE FROM personal_ministries WHERE legacy_id = gm_cle(ch, d->>'oldId'); END IF;
    PERFORM gm_ecrire('personal_ministries', b || jsonb_build_object('ref', d->>'ref', 'program_type', d->>'type', 'subject', COALESCE(NULLIF(d->>'role',''), d->>'type'),
      'content', concat_ws(' ', NULLIF(d->>'hd',''), NULLIF(d->>'hf',''), NULLIF(d->>'chorale','')), 'person', d->>'interv', 'program_date', gm_date(d->>'date'), 'status', d->>'st', 'created_by', d->>'par'));
  ELSE
    PERFORM gm_ecrire('department_events', b || jsonb_build_object('department_id', gm31_dep(ch, d->>'dept', NULL),
      'title', COALESCE(NULLIF(d->>'libelle',''), NULLIF(d->>'motif',''), NULLIF(d->>'role',''), NULLIF(d->>'interv',''), 'Planning'),
      'event_date', gm_date(d->>'date'), 'place', d->>'lieu', 'note', d->>'interv', 'extra', gm_leger(d)));
  END IF;
END $f$;

CREATE OR REPLACE FUNCTION gm31_trg_relais() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
BEGIN
  BEGIN PERFORM gm31_relais(NEW);
  EXCEPTION WHEN OTHERS THEN INSERT INTO gegiss_miroir_erreurs (source, reference, message) VALUES (left('m31:relais:' || NEW.k, 60), left(NEW.id, 200), SQLERRM); END;
  RETURN NULL;
END $f$;
DROP TRIGGER IF EXISTS gm31_relay_items ON relay_items;
CREATE TRIGGER gm31_relay_items AFTER INSERT OR UPDATE ON relay_items FOR EACH ROW EXECUTE FUNCTION gm31_trg_relais();

-- ---------- caisses : chaque mouvement est rattache a son departement ----------
CREATE OR REPLACE FUNCTION gm31_trg_caisse() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
DECLARE c TEXT;
BEGIN
  BEGIN
    c := NULLIF(NEW.extra::jsonb->>'dep', '');
    IF c IS NULL AND NEW.extra::jsonb ? 'chorale' THEN c := 'musique'; END IF;
    IF c IS NOT NULL THEN NEW.department_id := gm31_dep(NEW.church_id, c, NULL); END IF;
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO gegiss_miroir_erreurs (source, reference, message) VALUES ('m31:caisse', left(NEW.legacy_id, 200), SQLERRM);
  END;
  RETURN NEW;
END $f$;
DROP TRIGGER IF EXISTS gm31_caisse ON department_finance_entries;
CREATE TRIGGER gm31_caisse BEFORE INSERT OR UPDATE ON department_finance_entries FOR EACH ROW EXECUTE FUNCTION gm31_trg_caisse();

-- ---------- recopie de tout ce qui est deja enregistre ----------
CREATE OR REPLACE FUNCTION gm31_tout_recopier() RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
DECLARE a RECORD; r relay_items; n INTEGER;
BEGIN
  DELETE FROM gegiss_miroir_erreurs WHERE source LIKE 'm31:%';
  FOR a IN SELECT church_id, coll, rid, data FROM app_records WHERE gm31_table_de(coll) IS NOT NULL
           ORDER BY CASE coll WHEN 'depts' THEN 1 WHEN 'anciens' THEN 2 ELSE 3 END, id LOOP
    BEGIN PERFORM gm31_app(a.church_id, a.coll, a.rid, a.data, FALSE);
    EXCEPTION WHEN OTHERS THEN INSERT INTO gegiss_miroir_erreurs (source, reference, message) VALUES (left('m31:' || a.coll, 60), left(a.church_id || ':' || a.rid, 200), SQLERRM); END;
  END LOOP;
  FOR r IN SELECT * FROM relay_items WHERE k IN ('besoins','plan53') ORDER BY srv LOOP
    BEGIN PERFORM gm31_relais(r);
    EXCEPTION WHEN OTHERS THEN INSERT INTO gegiss_miroir_erreurs (source, reference, message) VALUES (left('m31:relais:' || r.k, 60), left(r.id, 200), SQLERRM); END;
  END LOOP;
  UPDATE department_finance_entries SET extra = extra WHERE department_id IS NULL;
  SELECT COUNT(*) INTO n FROM gegiss_miroir_erreurs WHERE source LIKE 'm31:%'; RETURN n;
END $f$;
REVOKE ALL ON FUNCTION gm31_tout_recopier() FROM PUBLIC;

-- ---------- repertoire : quel formulaire va dans quelle table ----------
DELETE FROM gegiss_correspondance WHERE ordre BETWEEN 70 AND 99;
INSERT INTO gegiss_correspondance VALUES
 (70,'Ministeres et departements','Departements','departments','depts'),(71,'Ministeres et departements','Responsables et postes','department_members','depts / comite'),
 (72,'Ministeres et departements','Activites des departements','department_events','depEv / plan53'),(73,'Ministeres et departements','Activites (module)','activities','acts'),
 (74,'Ministeres et departements','Caisses des departements','department_finance_entries','tresorerie P Q R W'),(75,'Ministeres et departements','Education','education_records','depEv education'),
 (76,'Ministeres et departements','Developpement : activites','development_activities','tresorerie D'),(77,'Ministeres et departements','Developpement : transferts','development_transfers','tresorerie V'),
 (78,'Ministeres et departements','Ministere Personnel','personal_ministries','plan53 / minperso'),(79,'Ministeres et departements','G.C.V : rapports','gcv_reports','gcvRapports'),
 (80,'Ministeres et departements','G.C.V : fiches','gcv_records','gcv'),(81,'Ministeres et departements','G.C.V : visites pastorales','pastoral_visits','visitesPast'),
 (82,'Ministeres et departements','Anciennat','elders','anciens'),(83,'Ministeres et departements','Anciennat : messages','elder_messages','ancMsgs'),
 (84,'Ministeres et departements','Comite d''eglise','committee_members','comite'),(85,'Ministeres et departements','Comite : diffusions','committee_diffusions','comDiff'),
 (86,'Ministeres et departements','Talents','talents','tal50'),(87,'Ministeres et departements','Passation de service','handover_records','passations'),
 (88,'Ministeres et departements','Secretariat : documents','documents','docs'),(89,'Ministeres et departements','Demandes de besoin','church_needs','besoins');

SELECT gm31_tout_recopier();
COMMIT;
