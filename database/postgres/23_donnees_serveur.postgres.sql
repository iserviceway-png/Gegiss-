-- GEGISS V1.91 — Magasin de données serveur (documents JSON par église et par collection). Additif, idempotent, réversible.
-- Sert aux modules dont les données n'avaient pas de table dédiée (biens, documents du secrétariat, ClerPay, budgets, rapports…).
BEGIN;
CREATE TABLE IF NOT EXISTS "app_records" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches" ("id") ON DELETE CASCADE,
  "coll" VARCHAR(40) NOT NULL,
  "rid" VARCHAR(80) NOT NULL,
  "data" JSONB NOT NULL,
  "created_by" BIGINT NULL,
  "updated_by" BIGINT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "uq_app_records" UNIQUE ("church_id", "coll", "rid")
);
CREATE INDEX IF NOT EXISTS "idx_app_records_church_coll_upd" ON "app_records" ("church_id", "coll", "updated_at");
COMMIT;
