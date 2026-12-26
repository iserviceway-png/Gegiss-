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
