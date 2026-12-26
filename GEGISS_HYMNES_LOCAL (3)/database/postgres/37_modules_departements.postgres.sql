-- GEGISS V1.106 — Modules Mifem, Dorcas, Coordinateur missionnaire, Publication, Enfants, Communication, Éducation,
-- Vie et familles, J.A., Musique, Développement, Ministère personnel, G.C.V et Supervision : une table propre à chaque module,
-- reliée à « departments » (par église), alimentée AUTOMATIQUEMENT par les enregistrements de l'application (déclencheurs sécurisés :
-- une erreur de copie ne bloque JAMAIS l'enregistrement). Additif, idempotent, sans suppression de données existantes.
-- (pas de BEGIN/COMMIT : exécuté par l'installateur)

CREATE TABLE IF NOT EXISTS "department_catalog" (
  "code" VARCHAR(30) PRIMARY KEY,
  "label" VARCHAR(150) NOT NULL,
  "icon" VARCHAR(20),
  "rights_module" VARCHAR(40),
  "table_name" VARCHAR(40) NOT NULL,
  "sort_order" INT NOT NULL DEFAULT 0,
  "is_active" BOOLEAN NOT NULL DEFAULT TRUE
);
COMMENT ON TABLE "department_catalog" IS 'Catalogue des modules ministères/départements et table dédiée de chacun';
INSERT INTO "department_catalog" ("code","label","icon","rights_module","table_name","sort_order") VALUES
 ('musique','Musique','🎵','dep_musique','dep_musique',1),
 ('mifem','Mifem','👩','dep_mifem','dep_mifem',2),
 ('dorcas','Dorcas','🧵','dep_dorcas','dep_dorcas',3),
 ('coordmiss','Coordinateur missionnaire','🌍','dep_coordmiss','dep_coordmiss',4),
 ('publication','Ministère de publication','📚','dep_publication','dep_publication',5),
 ('ja','Jeunesse Adventiste (J.A)','🧭','dep_ja','dep_ja',6),
 ('enfants','Ministère des enfants','🧒','dep_enfants','dep_enfants',7),
 ('communication','Communication','📡','dep_communication','dep_communication',8),
 ('education','Éducation','🎓','dep_education','dep_education',9),
 ('viefamille','Vie et familles','👪','dep_viefamille','dep_viefamille',10),
 ('developpement','Développement','🌱','developpement','dep_developpement',11),
 ('minperso','Ministère personnel','🙋','minperso','dep_minperso',12),
 ('gcv','G.C.V — Gestion chrétienne de la vie','🧭','gcv','dep_gcv',13)
ON CONFLICT ("code") DO UPDATE SET "label" = EXCLUDED."label", "icon" = EXCLUDED."icon", "rights_module" = EXCLUDED."rights_module", "table_name" = EXCLUDED."table_name";

-- Reconnaissance du module à partir d'un nom ou d'une clé (même logique que l'application)
CREATE OR REPLACE FUNCTION dm_module_of(t TEXT) RETURNS TEXT LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE n TEXT := lower(translate(coalesce(t,''), 'ÉÈÊËéèêëÀÂàâÎÏîïÔôÙÛùûÇç', 'EEEEeeeeAAaaIIiiOoUUuuCc'));
BEGIN
  n := btrim(n);
  IF n = '' THEN RETURN NULL; END IF;
  IF n IN ('musique','mifem','dorcas','coordmiss','publication','ja','enfants','communication','education','viefamille','developpement','minperso','gcv') THEN RETURN n; END IF;
  IF n ~ 'minist.*perso|minperso' THEN RETURN 'minperso'; END IF;
  IF n ~ 'mifem|femme' THEN RETURN 'mifem'; END IF;
  IF n ~ 'dorcas' THEN RETURN 'dorcas'; END IF;
  IF n ~ 'missionn|coordmiss' THEN RETURN 'coordmiss'; END IF;
  IF n ~ 'publi|litterature' THEN RETURN 'publication'; END IF;
  IF n ~ '(^|[^a-z])j\.?a([^a-z]|$)|jeunesse' THEN RETURN 'ja'; END IF;
  IF n ~ 'enfant' THEN RETURN 'enfants'; END IF;
  IF n ~ 'communicat|media' THEN RETURN 'communication'; END IF;
  IF n ~ 'educat' THEN RETURN 'education'; END IF;
  IF n ~ 'vie et fam|viefam|famille' THEN RETURN 'viefamille'; END IF;
  IF n ~ 'musi|chorale|choeur' THEN RETURN 'musique'; END IF;
  IF n ~ 'develop' THEN RETURN 'developpement'; END IF;
  IF n ~ 'gcv|gestion chretienne' THEN RETURN 'gcv'; END IF;
  RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION dm_date(t TEXT) RETURNS DATE LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  IF t ~ '^\d{4}-\d{2}-\d{2}' THEN RETURN substr(t,1,10)::date; END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN RETURN NULL;
END $$;
CREATE OR REPLACE FUNCTION dm_num(t TEXT) RETURNS NUMERIC LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  IF t ~ '^-?\d+([.,]\d+)?$' THEN RETURN replace(t, ',', '.')::numeric; END IF;
  RETURN 0;
EXCEPTION WHEN OTHERS THEN RETURN 0;
END $$;

-- Une table par module (même structure harmonisée)
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN SELECT code, table_name FROM department_catalog LOOP
    EXECUTE format('CREATE TABLE IF NOT EXISTS %I (
      "id" BIGSERIAL PRIMARY KEY,
      "church_id" BIGINT NOT NULL REFERENCES "churches" ("id") ON DELETE CASCADE,
      "department_id" BIGINT NULL REFERENCES "departments" ("id") ON DELETE SET NULL,
      "kind" VARCHAR(30) NOT NULL,
      "rid" VARCHAR(80) NOT NULL,
      "title" VARCHAR(255),
      "event_date" DATE,
      "place" VARCHAR(150),
      "responsible" VARCHAR(150),
      "amount" NUMERIC(16,2) NOT NULL DEFAULT 0,
      "status" VARCHAR(40),
      "data" JSONB NOT NULL DEFAULT ''{}''::jsonb,
      "source" VARCHAR(40),
      "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT %I UNIQUE ("church_id","kind","rid"))', r.table_name, 'uq_' || r.table_name);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON %I ("church_id","event_date")', 'idx_' || r.table_name || '_date', r.table_name);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON %I ("department_id")', 'idx_' || r.table_name || '_dep', r.table_name);
    EXECUTE format('COMMENT ON TABLE %I IS %L', r.table_name, 'Module « ' || r.code || ' » : activités, événements, plannings, programmes (copie structurée automatique des données de l''application)');
  END LOOP;
END $$;

-- Les départements du catalogue existent pour chaque église (reconnus par code ou par nom, créés sinon)
CREATE OR REPLACE FUNCTION dm_ensure_departments(p_church BIGINT) RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE c RECORD; d BIGINT;
BEGIN
  FOR c IN SELECT code, label, icon FROM department_catalog WHERE is_active LOOP
    SELECT id INTO d FROM departments WHERE church_id = p_church AND (code = c.code OR dm_module_of(name) = c.code) ORDER BY (code = c.code) DESC, id LIMIT 1;
    IF d IS NULL THEN
      INSERT INTO departments (church_id, name, code, icon, is_custom, is_active, legacy_id)
      VALUES (p_church, c.label, c.code, c.icon, FALSE, TRUE, 'cat:' || c.code || ':' || p_church)
      ON CONFLICT (legacy_id) DO NOTHING;
    ELSE
      UPDATE departments SET code = c.code, icon = coalesce(icon, c.icon) WHERE id = d AND (code IS DISTINCT FROM c.code OR icon IS NULL);
    END IF;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION dm_upsert(p_church BIGINT, p_code TEXT, p_kind TEXT, p_rid TEXT, p_data JSONB, p_source TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE tn TEXT; dep BIGINT;
BEGIN
  SELECT table_name INTO tn FROM department_catalog WHERE code = p_code;
  IF tn IS NULL OR p_church IS NULL THEN RETURN; END IF;
  SELECT id INTO dep FROM departments WHERE church_id = p_church AND code = p_code ORDER BY id LIMIT 1;
  IF dep IS NULL THEN PERFORM dm_ensure_departments(p_church); SELECT id INTO dep FROM departments WHERE church_id = p_church AND code = p_code ORDER BY id LIMIT 1; END IF;
  EXECUTE format('INSERT INTO %I (church_id, department_id, kind, rid, title, event_date, place, responsible, amount, status, data, source)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
    ON CONFLICT (church_id, kind, rid) DO UPDATE SET department_id = EXCLUDED.department_id, title = EXCLUDED.title, event_date = EXCLUDED.event_date,
      place = EXCLUDED.place, responsible = EXCLUDED.responsible, amount = EXCLUDED.amount, status = EXCLUDED.status, data = EXCLUDED.data, source = EXCLUDED.source, updated_at = CURRENT_TIMESTAMP', tn)
  USING p_church, dep, p_kind, left(p_rid, 80),
        left(coalesce(p_data->>'titre', p_data->>'nom', p_data->>'libelle', p_data->>'lib', p_data->>'objet', ''), 255),
        dm_date(coalesce(p_data->>'date', p_data->>'dateDebut', p_data->>'jour')),
        left(coalesce(p_data->>'lieu', ''), 150),
        left(coalesce(p_data->>'resp', p_data->>'par', p_data->>'interv', ''), 150),
        dm_num(coalesce(p_data->>'budget', p_data->>'montant', p_data->>'amount')),
        left(coalesce(p_data->>'etat', p_data->>'st', p_data->>'statut', ''), 40),
        p_data, left(p_source, 40);
END $$;

CREATE OR REPLACE FUNCTION dm_remove(p_church BIGINT, p_code TEXT, p_kind TEXT, p_rid TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE tn TEXT;
BEGIN
  SELECT table_name INTO tn FROM department_catalog WHERE code = p_code;
  IF tn IS NULL THEN RETURN; END IF;
  EXECUTE format('DELETE FROM %I WHERE church_id = $1 AND kind = $2 AND rid = $3', tn) USING p_church, p_kind, left(p_rid, 80);
END $$;

-- Quel module / quel type pour chaque collection de l'application ?
CREATE OR REPLACE FUNCTION dm_route(p_coll TEXT, p_data JSONB, OUT o_code TEXT, OUT o_kind TEXT) LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  o_code := NULL; o_kind := NULL;
  IF p_coll = 'acts' THEN o_code := dm_module_of(coalesce(p_data->>'dept', p_data->>'departement')); o_kind := 'activite';
  ELSIF p_coll = 'depEv' THEN o_code := dm_module_of(coalesce(p_data->>'dep', p_data->>'dept')); o_kind := 'evenement';
  ELSIF p_coll = 'depts' THEN o_code := dm_module_of(p_data->>'nom'); o_kind := 'registre';
  ELSIF p_coll = 'minperso' THEN o_code := 'minperso'; o_kind := 'programme';
  ELSIF p_coll = 'devAct' THEN o_code := 'developpement'; o_kind := 'activite';
  ELSIF p_coll = 'devArch' THEN o_code := 'developpement'; o_kind := 'archive';
  ELSIF p_coll = 'devTransf' THEN o_code := 'developpement'; o_kind := 'transfert';
  ELSIF p_coll = 'gcv' THEN o_code := 'gcv'; o_kind := 'fiche';
  ELSIF p_coll = 'gcvRapports' THEN o_code := 'gcv'; o_kind := 'rapport';
  ELSIF p_coll = 'visitesPast' THEN o_code := 'gcv'; o_kind := 'visite';
  ELSIF p_coll = 'jaMembres' THEN o_code := 'ja'; o_kind := 'membre';
  ELSIF p_coll = 'jaClubDefs' THEN o_code := 'ja'; o_kind := 'club';
  ELSIF p_coll = 'jaLog' THEN o_code := 'ja'; o_kind := 'journal';
  ELSIF p_coll = 'jaPres' THEN o_code := 'ja'; o_kind := 'presence';
  ELSIF p_coll IN ('musChoeurs','choList') THEN o_code := 'musique'; o_kind := 'chorale';
  ELSIF p_coll = 'choChoristes' THEN o_code := 'musique'; o_kind := 'choriste';
  ELSIF p_coll = 'choPresences' THEN o_code := 'musique'; o_kind := 'presence';
  ELSIF p_coll = 'choPatrimoine' THEN o_code := 'musique'; o_kind := 'patrimoine';
  ELSIF p_coll = 'choPv' THEN o_code := 'musique'; o_kind := 'pv';
  ELSIF p_coll = 'choCourrier' THEN o_code := 'musique'; o_kind := 'courrier';
  ELSIF p_coll = 'choDiscipline' THEN o_code := 'musique'; o_kind := 'discipline';
  END IF;
END $$;

-- Déclencheur sur les enregistrements de l'application (jamais bloquant)
CREATE OR REPLACE FUNCTION dm_trg_app_records() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE r RECORD; o RECORD;
BEGIN
  IF COALESCE(CASE WHEN TG_OP = 'DELETE' THEN OLD.coll ELSE NEW.coll END, '') NOT IN ('acts','depEv','depts','minperso','devAct','devArch','devTransf','gcv','gcvRapports','visitesPast','jaMembres','jaClubDefs','jaLog','jaPres','musChoeurs','choList','choChoristes','choPresences','choPatrimoine','choPv','choCourrier','choDiscipline') THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF; RETURN NEW;
  END IF;
  BEGIN
    IF TG_OP = 'DELETE' THEN
      FOR r IN SELECT * FROM dm_route(OLD.coll, OLD.data) LOOP
        IF r.o_code IS NOT NULL THEN PERFORM dm_remove(OLD.church_id, r.o_code, r.o_kind, OLD.rid); END IF;
      END LOOP;
      RETURN OLD;
    END IF;
    IF TG_OP = 'UPDATE' THEN
      FOR o IN SELECT * FROM dm_route(OLD.coll, OLD.data) LOOP
        FOR r IN SELECT * FROM dm_route(NEW.coll, NEW.data) LOOP
          IF o.o_code IS NOT NULL AND (r.o_code IS DISTINCT FROM o.o_code) THEN PERFORM dm_remove(OLD.church_id, o.o_code, o.o_kind, OLD.rid); END IF;
        END LOOP;
      END LOOP;
    END IF;
    FOR r IN SELECT * FROM dm_route(NEW.coll, NEW.data) LOOP
      IF r.o_code IS NOT NULL THEN
        PERFORM dm_upsert(NEW.church_id, r.o_code, r.o_kind, NEW.rid, NEW.data, NEW.coll);
        IF NEW.coll = 'depts' AND coalesce(NEW.data->>'resp','') <> '' THEN
          UPDATE departments SET head_name = left(NEW.data->>'resp', 150) WHERE church_id = NEW.church_id AND code = r.o_code;
        END IF;
      END IF;
    END LOOP;
  EXCEPTION WHEN OTHERS THEN
    NULL;  -- la copie structurée ne doit jamais empêcher l'enregistrement
  END;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_dm_app_records ON "app_records";
CREATE TRIGGER trg_dm_app_records AFTER INSERT OR UPDATE OR DELETE ON "app_records" FOR EACH ROW
  EXECUTE FUNCTION dm_trg_app_records();

-- Plannings des départements (relais : kind « plan53 »)
CREATE OR REPLACE FUNCTION dm_trg_relay_plan() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE j JSONB; code TEXT;
BEGIN
  BEGIN
    IF NEW.k <> 'plan53' OR NEW.owner_church_id IS NULL THEN RETURN NEW; END IF;
    j := NEW.body::jsonb;
    code := dm_module_of(coalesce(j->>'dept', j->>'dep'));
    IF code IS NULL THEN RETURN NEW; END IF;
    IF coalesce(NEW.del, 0) <> 0 THEN PERFORM dm_remove(NEW.owner_church_id, code, 'planning', NEW.id::text);
    ELSE PERFORM dm_upsert(NEW.owner_church_id, code, 'planning', NEW.id::text, j, 'plan53'); END IF;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_dm_relay_plan ON "relay_items";
CREATE TRIGGER trg_dm_relay_plan AFTER INSERT OR UPDATE ON "relay_items" FOR EACH ROW WHEN (NEW.k = 'plan53') EXECUTE FUNCTION dm_trg_relay_plan();

-- Chaque nouvelle église reçoit ses départements
CREATE OR REPLACE FUNCTION dm_trg_church() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  BEGIN PERFORM dm_ensure_departments(NEW.id); EXCEPTION WHEN OTHERS THEN NULL; END;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_dm_church ON "churches";
CREATE TRIGGER trg_dm_church AFTER INSERT ON "churches" FOR EACH ROW EXECUTE FUNCTION dm_trg_church();

-- Rattrapage des données déjà enregistrées (sans rien supprimer)
CREATE OR REPLACE FUNCTION dm_backfill() RETURNS INT LANGUAGE plpgsql AS $$
DECLARE n INT := 0; ch RECORD; a RECORD; r RECORD; j JSONB; code TEXT;
BEGIN
  FOR ch IN SELECT id FROM churches LOOP PERFORM dm_ensure_departments(ch.id); END LOOP;
  FOR a IN SELECT church_id, coll, rid, data FROM app_records WHERE coll IN ('acts','depEv','depts','minperso','devAct','devArch','devTransf','gcv','gcvRapports','visitesPast','jaMembres','jaClubDefs','jaLog','jaPres','musChoeurs','choList','choChoristes','choPresences','choPatrimoine','choPv','choCourrier','choDiscipline') LOOP
    BEGIN
      FOR r IN SELECT * FROM dm_route(a.coll, a.data) LOOP
        IF r.o_code IS NOT NULL THEN PERFORM dm_upsert(a.church_id, r.o_code, r.o_kind, a.rid, a.data, a.coll); n := n + 1; END IF;
      END LOOP;
    EXCEPTION WHEN OTHERS THEN NULL;
    END;
  END LOOP;
  FOR a IN SELECT owner_church_id AS church_id, id, body, del FROM relay_items WHERE k = 'plan53' AND owner_church_id IS NOT NULL LOOP
    BEGIN
      j := a.body::jsonb; code := dm_module_of(coalesce(j->>'dept', j->>'dep'));
      IF code IS NOT NULL AND coalesce(a.del, 0) = 0 THEN PERFORM dm_upsert(a.church_id, code, 'planning', a.id::text, j, 'plan53'); n := n + 1; END IF;
    EXCEPTION WHEN OTHERS THEN NULL;
    END;
  END LOOP;
  RETURN n;
END $$;
SELECT dm_backfill();

-- Supervision des départements (lecture seule) : vue consolidée par église et par module
CREATE OR REPLACE VIEW "dep_supervision" AS
SELECT t.church_id, c.code AS module, c.label, t.kind, count(*)::int AS lignes, max(t.event_date) AS derniere_date, coalesce(sum(t.amount),0) AS total_montant, max(t.updated_at) AS maj
FROM (
  SELECT 'musique' AS m, church_id, kind, event_date, amount, updated_at FROM dep_musique UNION ALL
  SELECT 'mifem', church_id, kind, event_date, amount, updated_at FROM dep_mifem UNION ALL
  SELECT 'dorcas', church_id, kind, event_date, amount, updated_at FROM dep_dorcas UNION ALL
  SELECT 'coordmiss', church_id, kind, event_date, amount, updated_at FROM dep_coordmiss UNION ALL
  SELECT 'publication', church_id, kind, event_date, amount, updated_at FROM dep_publication UNION ALL
  SELECT 'ja', church_id, kind, event_date, amount, updated_at FROM dep_ja UNION ALL
  SELECT 'enfants', church_id, kind, event_date, amount, updated_at FROM dep_enfants UNION ALL
  SELECT 'communication', church_id, kind, event_date, amount, updated_at FROM dep_communication UNION ALL
  SELECT 'education', church_id, kind, event_date, amount, updated_at FROM dep_education UNION ALL
  SELECT 'viefamille', church_id, kind, event_date, amount, updated_at FROM dep_viefamille UNION ALL
  SELECT 'developpement', church_id, kind, event_date, amount, updated_at FROM dep_developpement UNION ALL
  SELECT 'minperso', church_id, kind, event_date, amount, updated_at FROM dep_minperso UNION ALL
  SELECT 'gcv', church_id, kind, event_date, amount, updated_at FROM dep_gcv
) t JOIN department_catalog c ON c.code = t.m
GROUP BY t.church_id, c.code, c.label, t.kind;
COMMENT ON VIEW "dep_supervision" IS 'Supervision des départements (lecture seule) : synthèse par église, module et type de ligne';

-- Droits de l'application sur les nouvelles tables (mêmes bénéficiaires que les tables existantes)
DO $$
DECLARE r RECORD; t TEXT;
BEGIN
  FOR r IN SELECT DISTINCT grantee FROM information_schema.role_table_grants WHERE table_schema = 'public' AND table_name = 'app_records' AND grantee <> 'PUBLIC' LOOP
    FOR t IN SELECT table_name FROM department_catalog UNION SELECT 'department_catalog' LOOP
      EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON ' || quote_ident(t) || ' TO ' || quote_ident(r.grantee);
    END LOOP;
    EXECUTE 'GRANT SELECT ON dep_supervision TO ' || quote_ident(r.grantee);
    EXECUTE 'GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ' || quote_ident(r.grantee);
  END LOOP;
END $$;
