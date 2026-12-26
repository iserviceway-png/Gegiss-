-- Annulation migration 09 (les fonctions, sessions et journaux de supervision enregistrés sont perdus : exportez-les avant)
BEGIN;
DROP TABLE IF EXISTS "courrier_supervision_log";
DROP TABLE IF EXISTS "courrier_sessions";
DROP TABLE IF EXISTS "courrier_fonction_attributions";
DROP TABLE IF EXISTS "courrier_fonctions";
ALTER TABLE "federation_accounts" DROP CONSTRAINT IF EXISTS chk_fed_courrier_access;
ALTER TABLE "federation_accounts" DROP COLUMN IF EXISTS "courrier_access";
COMMIT;
