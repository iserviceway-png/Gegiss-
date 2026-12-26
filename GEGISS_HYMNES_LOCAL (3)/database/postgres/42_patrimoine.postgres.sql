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
