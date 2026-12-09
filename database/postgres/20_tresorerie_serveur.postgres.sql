-- GEGISS V1.88 — Trésorerie côté serveur (additif, idempotent, réversible). Aucune ligne n'est modifiée ni supprimée.
-- Transferts internes (finance_transfers), clôtures annuelles (fiscal_closings), archives de trésorerie (treasury_archives) :
-- l'identifiant d'origine n'est unique QU'AU SEIN d'une église (deux églises peuvent avoir le même identifiant local).
BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS "uq_finance_transfers_church_legacy" ON "finance_transfers" ("church_id", "legacy_id");
ALTER TABLE "finance_transfers" DROP CONSTRAINT IF EXISTS "uq_finance_transfers_legacy";
CREATE UNIQUE INDEX IF NOT EXISTS "uq_fiscal_closings_church_legacy" ON "fiscal_closings" ("church_id", "legacy_id");
ALTER TABLE "fiscal_closings" DROP CONSTRAINT IF EXISTS "uq_fiscal_closings_legacy";
CREATE UNIQUE INDEX IF NOT EXISTS "uq_treasury_archives_church_legacy" ON "treasury_archives" ("church_id", "legacy_id");
ALTER TABLE "treasury_archives" DROP CONSTRAINT IF EXISTS "uq_treasury_archives_legacy";
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'audit_row') THEN
    DROP TRIGGER IF EXISTS trg_fiscal_closings_audit ON "fiscal_closings";
    CREATE TRIGGER trg_fiscal_closings_audit AFTER INSERT OR UPDATE OR DELETE ON "fiscal_closings" FOR EACH ROW EXECUTE FUNCTION audit_row();
  END IF;
END $$;
COMMIT;
