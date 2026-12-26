-- GEGISS V1.100 — Listes du système sur le serveur (départements ajoutés/retirés, fédérations/unions ajoutées/retirées) : communes à toutes les églises, modifiables seulement par les comptes autorisés. Additif, idempotent, réversible.
-- Une ligne retirée garde sa trace (deleted_at) pour que les autres appareils appliquent aussi la suppression.
BEGIN;
CREATE TABLE IF NOT EXISTS "app_global_records" (
  "id" BIGSERIAL PRIMARY KEY,
  "coll" VARCHAR(40) NOT NULL,
  "rid" VARCHAR(80) NOT NULL,
  "data" JSONB NOT NULL,
  "deleted_at" TIMESTAMPTZ NULL,
  "created_by" BIGINT NULL,
  "updated_by" BIGINT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "uq_app_global_records" UNIQUE ("coll", "rid")
);
CREATE INDEX IF NOT EXISTS "idx_app_global_records_coll_upd" ON "app_global_records" ("coll", "updated_at");
COMMIT;
