-- Annulation 13. Retire les colonnes ajoutées (leurs valeurs sont perdues, les baptêmes eux-mêmes restent) et rétablit l'unicité globale de legacy_id
-- (ÉCHOUE sans rien perdre si deux églises portent le même identifiant d'origine).
BEGIN;
DROP TRIGGER IF EXISTS trg_baptisms_audit ON "baptisms";
DROP INDEX IF EXISTS "uq_baptisms_member";
DROP INDEX IF EXISTS "uq_baptisms_church_reference";
ALTER TABLE "baptisms" ADD CONSTRAINT "uq_baptisms_legacy" UNIQUE ("legacy_id");
DROP INDEX IF EXISTS "uq_baptisms_church_legacy";
ALTER TABLE "baptisms" DROP COLUMN IF EXISTS "reference";
ALTER TABLE "baptisms" DROP COLUMN IF EXISTS "baptism_type";
ALTER TABLE "baptisms" DROP COLUMN IF EXISTS "dossier_status";
ALTER TABLE "baptisms" DROP COLUMN IF EXISTS "integrated_at";
COMMIT;
