-- Retour arrière de 21_soldes_serveur (à n'utiliser que si aucune église n'a deux lignes de même identifiant d'origine).
BEGIN;
DROP INDEX IF EXISTS "uq_development_activities_church_legacy";
DROP INDEX IF EXISTS "uq_development_transfers_church_legacy";
DROP INDEX IF EXISTS "uq_sabbath_contributions_church_legacy";
DROP INDEX IF EXISTS "uq_sabbath_transfers_church_legacy";
DROP TABLE IF EXISTS "finance_openings";
ALTER TABLE "development_activities" ADD CONSTRAINT "uq_development_activities_legacy" UNIQUE ("legacy_id");
ALTER TABLE "development_transfers" ADD CONSTRAINT "uq_development_transfers_legacy" UNIQUE ("legacy_id");
ALTER TABLE "sabbath_contributions" ADD CONSTRAINT "uq_sabbath_contributions_legacy" UNIQUE ("legacy_id");
ALTER TABLE "sabbath_transfers" ADD CONSTRAINT "uq_sabbath_transfers_legacy" UNIQUE ("legacy_id");
ALTER TABLE "development_transfers" DROP COLUMN IF EXISTS "extra";
ALTER TABLE "sabbath_transfers" DROP COLUMN IF EXISTS "extra", DROP COLUMN IF EXISTS "amount", DROP COLUMN IF EXISTS "currency";
COMMIT;
