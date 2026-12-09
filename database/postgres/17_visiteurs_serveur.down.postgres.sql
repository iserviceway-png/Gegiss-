-- Annulation 17. Retire la colonne `extra` (sa valeur est perdue, les visiteurs eux-mêmes restent) et rétablit l'unicité globale de legacy_id
-- (ÉCHOUE sans rien perdre si deux églises portent le même identifiant d'origine).
BEGIN;
DROP TRIGGER IF EXISTS trg_visitors_audit ON "visitors";
ALTER TABLE "visitors" ADD CONSTRAINT "uq_visitors_legacy" UNIQUE ("legacy_id");
DROP INDEX IF EXISTS "uq_visitors_church_legacy";
ALTER TABLE "visitors" DROP COLUMN IF EXISTS "extra";
COMMIT;
