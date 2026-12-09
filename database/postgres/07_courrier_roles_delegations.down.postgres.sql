-- Annulation de la migration 07 (les délégations enregistrées sont perdues : exportez-les avant)
BEGIN;
DROP TABLE IF EXISTS "courrier_delegations";
ALTER TABLE "courriers" DROP COLUMN IF EXISTS "departement";
ALTER TABLE "federation_accounts" DROP COLUMN IF EXISTS "department";
COMMIT;
