-- Annulation 10 : retour à l'unicité globale. ÉCHOUE (sans rien perdre) si deux églises portent déjà le même identifiant d'origine.
BEGIN;
ALTER TABLE "members" ADD CONSTRAINT "uq_members_legacy" UNIQUE ("legacy_id");
DROP INDEX IF EXISTS "uq_members_church_legacy";
COMMIT;
