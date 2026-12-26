-- Retour arrière 25 : retire les numéros récepteurs et les 2 colonnes. Les paiements existants restent intacts.
BEGIN;
ALTER TABLE "momo_payments" DROP CONSTRAINT IF EXISTS "fk_momo_payments_receiver";
ALTER TABLE "momo_payments" DROP COLUMN IF EXISTS "receiver_mask";
ALTER TABLE "momo_payments" DROP COLUMN IF EXISTS "receiver_id";
DROP TABLE IF EXISTS "momo_receivers";
COMMIT;
