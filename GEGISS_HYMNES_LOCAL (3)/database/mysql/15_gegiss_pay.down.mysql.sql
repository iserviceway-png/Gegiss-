-- Retour arrière V1.71 (complément) MySQL. NON EXÉCUTÉ. Efface numéros liés, catégories et rapprochements.
ALTER TABLE `momo_payments` DROP FOREIGN KEY `fk_momo_payments_wallet`;
DROP TABLE IF EXISTS `momo_settlements`;
DROP TABLE IF EXISTS `momo_categories`;
DROP TABLE IF EXISTS `momo_wallets`;
UPDATE `momo_payments` SET `status` = 'FAILED' WHERE `status` = 'REVIEW';
ALTER TABLE `momo_payments` DROP CONSTRAINT `ck_momo_payments_amount`, DROP CONSTRAINT `ck_momo_payments_status`;
ALTER TABLE `momo_payments` DROP INDEX `uq_momo_payments_receipt`, DROP COLUMN `wallet_id`, DROP COLUMN `receipt_no`, DROP COLUMN `fee`, DROP COLUMN `other_category`, DROP COLUMN `amount_other`;
ALTER TABLE `momo_payments` ADD CONSTRAINT `ck_momo_payments_amount` CHECK (`amount` > 0 AND `amount_dime` >= 0 AND `amount_offrande` >= 0 AND `amount_dime` + `amount_offrande` = `amount`);
ALTER TABLE `momo_payments` ADD CONSTRAINT `ck_momo_payments_status` CHECK (`status` IN ('INITIATED','PENDING','PAID','FAILED','EXPIRED','CANCELLED','ACKNOWLEDGED','COMPLETED'));
