-- GEGISS — Migration 07 : service/département, délégations explicites des secrétaires de direction (ADDITIVE, réversible)
-- Aucune table ni colonne existante n'est modifiée ni supprimée. Sauvegardez avant : pg_dump -Fc gegiss > avant_07.dump
BEGIN;
ALTER TABLE "federation_accounts" ADD COLUMN IF NOT EXISTS "department" VARCHAR(80);
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "departement" VARCHAR(80);
CREATE TABLE IF NOT EXISTS "courrier_delegations" (
  "id" BIGSERIAL PRIMARY KEY,
  "director_id" BIGINT NOT NULL REFERENCES "federation_accounts"("id"),
  "secretary_id" BIGINT NOT NULL REFERENCES "federation_accounts"("id"),
  "permission" VARCHAR(60) NOT NULL,
  "motif" TEXT NOT NULL,
  "starts_at" TIMESTAMP NOT NULL DEFAULT (now() at time zone 'utc'),
  "expires_at" TIMESTAMP NOT NULL,
  "granted_by" BIGINT NOT NULL REFERENCES "federation_accounts"("id"),
  "revoked_at" TIMESTAMP,
  "revoked_by" BIGINT REFERENCES "federation_accounts"("id"),
  "created_at" TIMESTAMP NOT NULL DEFAULT (now() at time zone 'utc')
);
CREATE INDEX IF NOT EXISTS "idx_courrier_deleg_secretary" ON "courrier_delegations" ("secretary_id", "revoked_at", "expires_at");
CREATE INDEX IF NOT EXISTS "idx_federation_accounts_department" ON "federation_accounts" ("department");
COMMIT;
