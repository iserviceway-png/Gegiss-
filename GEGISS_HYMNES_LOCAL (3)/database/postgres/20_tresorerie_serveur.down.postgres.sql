-- Retour arrière de 20_tresorerie_serveur (à n'utiliser que si aucune église n'a deux lignes de même identifiant d'origine).
BEGIN;
DROP TRIGGER IF EXISTS trg_fiscal_closings_audit ON "fiscal_closings";
DROP INDEX IF EXISTS "uq_finance_transfers_church_legacy";
DROP INDEX IF EXISTS "uq_fiscal_closings_church_legacy";
DROP INDEX IF EXISTS "uq_treasury_archives_church_legacy";
ALTER TABLE "finance_transfers" ADD CONSTRAINT "uq_finance_transfers_legacy" UNIQUE ("legacy_id");
ALTER TABLE "fiscal_closings" ADD CONSTRAINT "uq_fiscal_closings_legacy" UNIQUE ("legacy_id");
ALTER TABLE "treasury_archives" ADD CONSTRAINT "uq_treasury_archives_legacy" UNIQUE ("legacy_id");
COMMIT;
