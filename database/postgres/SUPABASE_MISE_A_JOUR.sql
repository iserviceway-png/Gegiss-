-- GEGISS : mise a jour Supabase (modules Gouvernance, PV, Patrimoine, Affectation Pasteur, Sante) - relancable sans risque

-- ===== 40_gouvernance =====
-- GEGISS — module « Gouvernance » : tables (rejouable : CREATE TABLE IF NOT EXISTS)
-- Créé automatiquement par INSTALLER_MODULE_*.bat ; l'API crée aussi ces tables au premier appel si elles manquent.

CREATE TABLE IF NOT EXISTS "gov_settings" (
  "church_id" BIGINT NOT NULL PRIMARY KEY REFERENCES "churches"("id") ON DELETE CASCADE,
  "rate" NUMERIC(14,2) NOT NULL DEFAULT 2850,
  "counters" JSONB NOT NULL DEFAULT '{}',
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "gov_meetings" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches"("id") ON DELETE CASCADE,
  "uid" VARCHAR(64) NOT NULL,
  "mtype" VARCHAR(40),
  "title" VARCHAR(250),
  "meeting_at" VARCHAR(40),
  "place" VARCHAR(250),
  "status" VARCHAR(30),
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("church_id", "uid")
);

CREATE TABLE IF NOT EXISTS "gov_ballots" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches"("id") ON DELETE CASCADE,
  "uid" VARCHAR(64) NOT NULL,
  "meeting_uid" VARCHAR(64),
  "title" VARCHAR(250),
  "mode" VARCHAR(30),
  "status" VARCHAR(30),
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("church_id", "uid")
);

INSERT INTO "permissions" ("code", "label", "module") VALUES
  ('gouvernance.view', 'Gouvernance — Consulter', 'gouvernance'),
  ('gouvernance.add', 'Gouvernance — Ajouter', 'gouvernance'),
  ('gouvernance.edit', 'Gouvernance — Modifier', 'gouvernance'),
  ('gouvernance.delete', 'Gouvernance — Supprimer', 'gouvernance') ON CONFLICT DO NOTHING;
INSERT INTO "role_permissions" ("role_id", "permission_id") SELECT r.id, p.id FROM "roles" r CROSS JOIN "permissions" p WHERE r."code" IN ('admin','secretaire','pasteur','ancien','ancien_sup','tresorier','federation','union') AND p."module" = 'gouvernance' ON CONFLICT DO NOTHING;

-- ===== 41_proces_verbaux =====
-- GEGISS — module « Procès-verbaux » : tables (rejouable : CREATE TABLE IF NOT EXISTS)
-- Créé automatiquement par INSTALLER_MODULE_*.bat ; l'API crée aussi ces tables au premier appel si elles manquent.

CREATE TABLE IF NOT EXISTS "gov_settings" (
  "church_id" BIGINT NOT NULL PRIMARY KEY REFERENCES "churches"("id") ON DELETE CASCADE,
  "rate" NUMERIC(14,2) NOT NULL DEFAULT 2850,
  "counters" JSONB NOT NULL DEFAULT '{}',
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "gov_meetings" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches"("id") ON DELETE CASCADE,
  "uid" VARCHAR(64) NOT NULL,
  "mtype" VARCHAR(40),
  "title" VARCHAR(250),
  "meeting_at" VARCHAR(40),
  "place" VARCHAR(250),
  "status" VARCHAR(30),
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("church_id", "uid")
);

CREATE TABLE IF NOT EXISTS "pv_records" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches"("id") ON DELETE CASCADE,
  "uid" VARCHAR(64) NOT NULL,
  "title" VARCHAR(250),
  "status" VARCHAR(30),
  "locked" SMALLINT NOT NULL DEFAULT 0,
  "signed_sg" SMALLINT NOT NULL DEFAULT 0,
  "signed_pres" SMALLINT NOT NULL DEFAULT 0,
  "doc_hash" VARCHAR(120),
  "ged_sent" SMALLINT NOT NULL DEFAULT 0,
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("church_id", "uid")
);

CREATE TABLE IF NOT EXISTS "pv_admin_meetings" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches"("id") ON DELETE CASCADE,
  "uid" VARCHAR(64) NOT NULL,
  "title" VARCHAR(250),
  "meeting_at" VARCHAR(40),
  "place" VARCHAR(250),
  "status" VARCHAR(30),
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("church_id", "uid")
);

INSERT INTO "permissions" ("code", "label", "module") VALUES
  ('pvgouv.view', 'Procès-verbaux — Consulter', 'pvgouv'),
  ('pvgouv.add', 'Procès-verbaux — Ajouter', 'pvgouv'),
  ('pvgouv.edit', 'Procès-verbaux — Modifier', 'pvgouv'),
  ('pvgouv.delete', 'Procès-verbaux — Supprimer', 'pvgouv') ON CONFLICT DO NOTHING;
INSERT INTO "role_permissions" ("role_id", "permission_id") SELECT r.id, p.id FROM "roles" r CROSS JOIN "permissions" p WHERE r."code" IN ('admin','secretaire','pasteur','ancien','ancien_sup','tresorier','federation','union') AND p."module" = 'pvgouv' ON CONFLICT DO NOTHING;

-- ===== 42_patrimoine =====
-- GEGISS — module « Patrimoine » : tables (rejouable : CREATE TABLE IF NOT EXISTS)
-- Créé automatiquement par INSTALLER_MODULE_*.bat ; l'API crée aussi ces tables au premier appel si elles manquent.

CREATE TABLE IF NOT EXISTS "gov_settings" (
  "church_id" BIGINT NOT NULL PRIMARY KEY REFERENCES "churches"("id") ON DELETE CASCADE,
  "rate" NUMERIC(14,2) NOT NULL DEFAULT 2850,
  "counters" JSONB NOT NULL DEFAULT '{}',
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "pat_assets" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches"("id") ON DELETE CASCADE,
  "uid" VARCHAR(64) NOT NULL,
  "code" VARCHAR(40),
  "designation" VARCHAR(250),
  "category" VARCHAR(60),
  "asset_type" VARCHAR(60),
  "qty" NUMERIC(14,2) NOT NULL DEFAULT 0,
  "unit_value" NUMERIC(14,2) NOT NULL DEFAULT 0,
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("church_id", "uid")
);

CREATE TABLE IF NOT EXISTS "pat_movements" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches"("id") ON DELETE CASCADE,
  "uid" VARCHAR(64) NOT NULL,
  "moved_at" VARCHAR(40),
  "mv_type" VARCHAR(40),
  "asset_code" VARCHAR(40),
  "qty" NUMERIC(14,2) NOT NULL DEFAULT 0,
  "actor" VARCHAR(160),
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("church_id", "uid")
);

INSERT INTO "permissions" ("code", "label", "module") VALUES
  ('patrimoine.view', 'Patrimoine — Consulter', 'patrimoine'),
  ('patrimoine.add', 'Patrimoine — Ajouter', 'patrimoine'),
  ('patrimoine.edit', 'Patrimoine — Modifier', 'patrimoine'),
  ('patrimoine.delete', 'Patrimoine — Supprimer', 'patrimoine') ON CONFLICT DO NOTHING;
INSERT INTO "role_permissions" ("role_id", "permission_id") SELECT r.id, p.id FROM "roles" r CROSS JOIN "permissions" p WHERE r."code" IN ('admin','secretaire','pasteur','ancien','ancien_sup','tresorier','federation','union') AND p."module" = 'patrimoine' ON CONFLICT DO NOTHING;

-- ===== 43_pasteurs =====
-- GEGISS — module « Affectation Pasteur » : tables (rejouable : CREATE TABLE IF NOT EXISTS)
-- Créé automatiquement par INSTALLER_MODULE_*.bat ; l'API crée aussi ces tables au premier appel si elles manquent.

CREATE TABLE IF NOT EXISTS "pastors" (
  "id" BIGSERIAL PRIMARY KEY,
  "scope_key" VARCHAR(30) NOT NULL,
  "uid" VARCHAR(64) NOT NULL,
  "full_name" VARCHAR(160) NOT NULL,
  "sex" VARCHAR(1),
  "birth_date" DATE,
  "phone" VARCHAR(40),
  "email" VARCHAR(160),
  "ordination_date" DATE,
  "rank_label" VARCHAR(60),
  "status" VARCHAR(20) NOT NULL DEFAULT 'actif',
  "current_church" VARCHAR(200),
  "current_church_id" BIGINT,
  "notes" TEXT,
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_by" VARCHAR(150),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("scope_key", "uid")
);

CREATE TABLE IF NOT EXISTS "pastor_movements" (
  "id" BIGSERIAL PRIMARY KEY,
  "scope_key" VARCHAR(30) NOT NULL,
  "uid" VARCHAR(64) NOT NULL,
  "pastor_uid" VARCHAR(64) NOT NULL,
  "pastor_name" VARCHAR(160),
  "direction" VARCHAR(10) NOT NULL,
  "kind" VARCHAR(30),
  "from_place" VARCHAR(200),
  "to_place" VARCHAR(200),
  "church_id" BIGINT,
  "decided_by" VARCHAR(160),
  "decision_ref" VARCHAR(120),
  "decision_on" DATE,
  "effective_on" DATE,
  "status" VARCHAR(15) NOT NULL DEFAULT 'prevu',
  "link_uid" VARCHAR(64),
  "note" TEXT,
  "extra" JSONB NOT NULL DEFAULT '{}',
  "created_by" VARCHAR(150),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("scope_key", "uid")
);

INSERT INTO "permissions" ("code", "label", "module") VALUES
  ('pasteurs.view', 'Affectation Pasteur — Consulter', 'pasteurs'),
  ('pasteurs.add', 'Affectation Pasteur — Ajouter', 'pasteurs'),
  ('pasteurs.edit', 'Affectation Pasteur — Modifier', 'pasteurs'),
  ('pasteurs.delete', 'Affectation Pasteur — Supprimer', 'pasteurs') ON CONFLICT DO NOTHING;
INSERT INTO "role_permissions" ("role_id", "permission_id") SELECT r.id, p.id FROM "roles" r CROSS JOIN "permissions" p WHERE r."code" IN ('admin','secretaire','pasteur','federation','union') AND p."module" = 'pasteurs' ON CONFLICT DO NOTHING;

-- ===== 44_sante =====
-- GEGISS — Santé de l'application (rapports de surveillance pour le superadmin). Rejouable.
CREATE TABLE IF NOT EXISTS "sys_health_reports" (
  "id" BIGSERIAL PRIMARY KEY,
  "fp" VARCHAR(20) NOT NULL UNIQUE,
  "kind" VARCHAR(20) NOT NULL,
  "message" VARCHAR(300) NOT NULL,
  "source" VARCHAR(200) NOT NULL DEFAULT '',
  "page" VARCHAR(120) NOT NULL DEFAULT '',
  "build" VARCHAR(40) NOT NULL DEFAULT '',
  "ua" VARCHAR(160) NOT NULL DEFAULT '',
  "role" VARCHAR(30) NOT NULL DEFAULT '',
  "occurrences" INT NOT NULL DEFAULT 1,
  "auto_fixed" SMALLINT NOT NULL DEFAULT 0,
  "action" VARCHAR(200) NOT NULL DEFAULT '',
  "status" VARCHAR(10) NOT NULL DEFAULT 'ouvert',
  "first_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "last_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolved_by" VARCHAR(80) NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS "idx_sys_health_status" ON "sys_health_reports" ("status", "last_at");
