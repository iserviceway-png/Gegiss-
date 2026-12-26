-- Retour arrière V1.75 : retire les index et colonnes ajoutés par 16 (les lignes de member_transfers sont conservées).
BEGIN;
DROP INDEX IF EXISTS "uq_member_transfers_open";
DROP INDEX IF EXISTS "uq_member_transfers_idem";
ALTER TABLE "member_transfers" DROP COLUMN IF EXISTS "executed_at", DROP COLUMN IF EXISTS "executed_by", DROP COLUMN IF EXISTS "open_key", DROP COLUMN IF EXISTS "idem_key";
COMMIT;
