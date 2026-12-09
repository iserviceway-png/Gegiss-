-- GEGISS V1.89 — Soldes calculés par le serveur (additif, idempotent, réversible). Aucune ligne n'est modifiée ni supprimée.
-- Ajoute le JSON d'origine aux transferts Développement et École du Sabbat, rend l'identifiant d'origine unique PAR ÉGLISE
-- et crée finance_openings (soldes d'ouverture caisse/camp par église et devise). finance_accounts (crédits Mobile Money) n'est PAS touchée.
BEGIN;
ALTER TABLE "development_transfers" ADD COLUMN IF NOT EXISTS "extra" JSONB;
ALTER TABLE "sabbath_transfers" ADD COLUMN IF NOT EXISTS "extra" JSONB;
ALTER TABLE "sabbath_transfers" ADD COLUMN IF NOT EXISTS "amount" NUMERIC(16,2);
ALTER TABLE "sabbath_transfers" ADD COLUMN IF NOT EXISTS "currency" VARCHAR(3);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_development_activities_church_legacy" ON "development_activities" ("church_id", "legacy_id");
ALTER TABLE "development_activities" DROP CONSTRAINT IF EXISTS "uq_development_activities_legacy";
CREATE UNIQUE INDEX IF NOT EXISTS "uq_development_transfers_church_legacy" ON "development_transfers" ("church_id", "legacy_id");
ALTER TABLE "development_transfers" DROP CONSTRAINT IF EXISTS "uq_development_transfers_legacy";
CREATE UNIQUE INDEX IF NOT EXISTS "uq_sabbath_contributions_church_legacy" ON "sabbath_contributions" ("church_id", "legacy_id");
ALTER TABLE "sabbath_contributions" DROP CONSTRAINT IF EXISTS "uq_sabbath_contributions_legacy";
CREATE UNIQUE INDEX IF NOT EXISTS "uq_sabbath_transfers_church_legacy" ON "sabbath_transfers" ("church_id", "legacy_id");
ALTER TABLE "sabbath_transfers" DROP CONSTRAINT IF EXISTS "uq_sabbath_transfers_legacy";
CREATE TABLE IF NOT EXISTS "finance_openings" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches" ("id") ON DELETE CASCADE,
  "currency" VARCHAR(3) NOT NULL,
  "label" VARCHAR(20) NOT NULL,
  "balance" NUMERIC(16,2) NOT NULL DEFAULT 0,
  "updated_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "uq_finance_openings" UNIQUE ("church_id", "currency", "label")
);
COMMIT;
