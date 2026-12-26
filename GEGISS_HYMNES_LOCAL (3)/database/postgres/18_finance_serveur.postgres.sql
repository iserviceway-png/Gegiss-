-- GEGISS V1.85 — Finance côté serveur : l'identifiant d'origine d'une écriture n'est unique QU'AU SEIN d'une église (additif, idempotent, réversible).
-- Aucune ligne n'est modifiée ni supprimée. `extra` (JSONB) existe déjà : il conserve l'écriture complète du navigateur.
BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS "uq_finance_entries_church_legacy" ON "finance_entries" ("church_id", "legacy_id");
ALTER TABLE "finance_entries" DROP CONSTRAINT IF EXISTS "uq_finance_entries_legacy";
-- Journal d'audit : posé seulement si la fonction audit_row() existe (migration 04). Sinon ignoré sans erreur.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'audit_row') THEN
    DROP TRIGGER IF EXISTS trg_finance_entries_audit ON "finance_entries";
    CREATE TRIGGER trg_finance_entries_audit AFTER INSERT OR UPDATE OR DELETE ON "finance_entries" FOR EACH ROW EXECUTE FUNCTION audit_row();
  END IF;
END $$;
COMMIT;
