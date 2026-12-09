-- Retour arrière V1.71 (complément) : retire les tables et colonnes ajoutées par 15. Efface les numéros liés, catégories et rapprochements saisis.
-- Les paiements, écritures du grand livre et soldes ne sont pas modifiés (hors colonnes retirées).
ALTER TABLE "momo_payments" DROP CONSTRAINT IF EXISTS "fk_momo_payments_wallet";
DROP TABLE IF EXISTS "momo_settlements";
DROP TABLE IF EXISTS "momo_categories";
DROP TABLE IF EXISTS "momo_wallets";
DROP INDEX IF EXISTS "uq_momo_payments_receipt";
ALTER TABLE "momo_payments" DROP CONSTRAINT IF EXISTS "ck_momo_payments_amount";
ALTER TABLE "momo_payments" DROP CONSTRAINT IF EXISTS "ck_momo_payments_status";
UPDATE "momo_payments" SET "status" = 'FAILED' WHERE "status" = 'REVIEW';
ALTER TABLE "momo_payments" DROP COLUMN IF EXISTS "wallet_id", DROP COLUMN IF EXISTS "receipt_no", DROP COLUMN IF EXISTS "fee", DROP COLUMN IF EXISTS "other_category", DROP COLUMN IF EXISTS "amount_other";
ALTER TABLE "momo_payments" ADD CONSTRAINT "ck_momo_payments_amount" CHECK ("amount" > 0 AND "amount_dime" >= 0 AND "amount_offrande" >= 0 AND "amount_dime" + "amount_offrande" = "amount");
ALTER TABLE "momo_payments" ADD CONSTRAINT "ck_momo_payments_status" CHECK ("status" IN ('INITIATED','PENDING','PAID','FAILED','EXPIRED','CANCELLED','ACKNOWLEDGED','COMPLETED'));
