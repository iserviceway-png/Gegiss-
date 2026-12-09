-- Retour arrière de l'étape 2. ATTENTION : supprime server_backups (la liste des sauvegardes ; les fichiers chiffrés sur disque ne sont PAS supprimés)
-- et les colonnes d'appartenance du relais (les messages eux-mêmes sont conservés).
BEGIN;
DELETE FROM "role_permissions" WHERE "permission_id" IN (SELECT id FROM "permissions" WHERE "module" = 'sauvegarde');
DELETE FROM "permissions" WHERE "module" = 'sauvegarde';
DROP TABLE IF EXISTS "server_backups";
DROP INDEX IF EXISTS "idx_relay_owner_srv"; DROP INDEX IF EXISTS "idx_relay_recipient_srv";
ALTER TABLE "relay_items" DROP CONSTRAINT IF EXISTS "fk_relay_owner_church";
ALTER TABLE "relay_items" DROP CONSTRAINT IF EXISTS "fk_relay_recipient_church";
ALTER TABLE "relay_items" DROP COLUMN IF EXISTS "owner_church_id";
ALTER TABLE "relay_items" DROP COLUMN IF EXISTS "owner_federation_id";
ALTER TABLE "relay_items" DROP COLUMN IF EXISTS "recipient_church_id";
ALTER TABLE "relay_items" DROP COLUMN IF EXISTS "recipient_fed_code";
COMMIT;
