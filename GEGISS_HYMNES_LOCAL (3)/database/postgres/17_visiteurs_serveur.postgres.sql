-- GEGISS V1.85 — Visiteurs côté serveur (additif, idempotent, réversible). Aucune ligne n'est modifiée ni supprimée.
-- `extra` conserve la fiche complète du navigateur (visites, invité par, converti…) ; l'identifiant d'origine n'est unique QU'AU SEIN d'une église (comme les membres, migration 10).
BEGIN;
ALTER TABLE "visitors" ADD COLUMN IF NOT EXISTS "extra" JSONB;
CREATE UNIQUE INDEX IF NOT EXISTS "uq_visitors_church_legacy" ON "visitors" ("church_id", "legacy_id");
ALTER TABLE "visitors" DROP CONSTRAINT IF EXISTS "uq_visitors_legacy";
-- Journal d'audit : posé seulement si la fonction audit_row() existe (migration 04). Sinon ignoré sans erreur.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'audit_row') THEN
    DROP TRIGGER IF EXISTS trg_visitors_audit ON "visitors";
    CREATE TRIGGER trg_visitors_audit AFTER INSERT OR UPDATE OR DELETE ON "visitors" FOR EACH ROW EXECUTE FUNCTION audit_row();
  END IF;
END $$;
COMMIT;
