-- Annulation 19. Retire les colonnes ajoutées (leurs valeurs sont perdues ; enseignements, fichiers et votes restent) et rétablit l'unicité globale de legacy_id
-- (ÉCHOUE sans rien perdre si deux églises portent le même identifiant d'origine).
BEGIN;
ALTER TABLE "teachings" ADD CONSTRAINT "uq_teachings_legacy" UNIQUE ("legacy_id");
DROP INDEX IF EXISTS "uq_teachings_church_legacy";
ALTER TABLE "teaching_documents" DROP COLUMN IF EXISTS "kind", DROP COLUMN IF EXISTS "size_bytes", DROP COLUMN IF EXISTS "sha256", DROP COLUMN IF EXISTS "downloads";
ALTER TABLE "teaching_votes" DROP COLUMN IF EXISTS "kind", DROP COLUMN IF EXISTS "comment", DROP COLUMN IF EXISTS "voter_name";
COMMIT;
