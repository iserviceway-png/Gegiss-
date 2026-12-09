-- GEGISS V1.69 — Module Baptême : dossier baptismal lié au membre (additif, idempotent, réversible).
-- Aucune ligne n'est modifiée ni supprimée. Colonnes NULLABLES ; la table `baptisms` existante reste l'unique source serveur.
-- Un membre ne peut avoir qu'UN dossier baptismal (index unique partiel) : « une seule identité, un dossier lié ».
BEGIN;
ALTER TABLE "baptisms" ADD COLUMN IF NOT EXISTS "reference" VARCHAR(40);
ALTER TABLE "baptisms" ADD COLUMN IF NOT EXISTS "baptism_type" VARCHAR(40);
ALTER TABLE "baptisms" ADD COLUMN IF NOT EXISTS "dossier_status" VARCHAR(30);
ALTER TABLE "baptisms" ADD COLUMN IF NOT EXISTS "integrated_at" TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS "uq_baptisms_church_reference" ON "baptisms" ("church_id", "reference") WHERE "reference" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "uq_baptisms_church_legacy" ON "baptisms" ("church_id", "legacy_id");
CREATE UNIQUE INDEX IF NOT EXISTS "uq_baptisms_member" ON "baptisms" ("member_id") WHERE "member_id" IS NOT NULL;
ALTER TABLE "baptisms" DROP CONSTRAINT IF EXISTS "uq_baptisms_legacy";
-- Journal d'audit : posé seulement si la fonction audit_row() existe (migration 04). Sinon ignoré sans erreur.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'audit_row') THEN
    DROP TRIGGER IF EXISTS trg_baptisms_audit ON "baptisms";
    CREATE TRIGGER trg_baptisms_audit AFTER INSERT OR UPDATE OR DELETE ON "baptisms" FOR EACH ROW EXECUTE FUNCTION audit_row();
  END IF;
END $$;
COMMIT;
