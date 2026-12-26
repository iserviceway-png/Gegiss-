-- GEGISS V1.71 — GEGISS PAY (complément) MySQL/MariaDB. NON EXÉCUTÉ : aucun serveur MySQL disponible lors du développement. À jouer UNE seule fois (ALTER non idempotents).
ALTER TABLE `momo_payments`
  ADD COLUMN `amount_other` DECIMAL(16,2) NOT NULL DEFAULT 0,
  ADD COLUMN `other_category` VARCHAR(60) NULL,
  ADD COLUMN `fee` DECIMAL(16,2) NOT NULL DEFAULT 0,
  ADD COLUMN `receipt_no` VARCHAR(40) NULL,
  ADD COLUMN `wallet_id` BIGINT NULL,
  ADD UNIQUE KEY `uq_momo_payments_receipt` (`receipt_no`);
ALTER TABLE `momo_payments` DROP CONSTRAINT `ck_momo_payments_amount`;
ALTER TABLE `momo_payments` ADD CONSTRAINT `ck_momo_payments_amount` CHECK (`amount` > 0 AND `amount_dime` >= 0 AND `amount_offrande` >= 0 AND `amount_other` >= 0 AND `fee` >= 0 AND `amount_dime` + `amount_offrande` + `amount_other` = `amount`);
ALTER TABLE `momo_payments` DROP CONSTRAINT `ck_momo_payments_status`;
ALTER TABLE `momo_payments` ADD CONSTRAINT `ck_momo_payments_status` CHECK (`status` IN ('INITIATED','PENDING','PAID','FAILED','EXPIRED','CANCELLED','ACKNOWLEDGED','COMPLETED','REVIEW'));

CREATE TABLE IF NOT EXISTS `momo_wallets` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT NOT NULL,
  `operator` VARCHAR(10) NOT NULL,
  `phone_enc` TEXT NOT NULL,
  `phone_hash` CHAR(64) NOT NULL,
  `phone_mask` VARCHAR(24) NOT NULL,
  `is_primary` TINYINT(1) NOT NULL DEFAULT 0,
  `verified_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `ck_momo_wallets_operator` CHECK (`operator` IN ('MPESA','ORANGE','AIRTEL')),
  UNIQUE KEY `uq_momo_wallets_member_phone` (`member_id`, `phone_hash`),
  KEY `idx_momo_wallets_member` (`member_id`),
  CONSTRAINT `fk_momo_wallets_member` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_momo_wallets_church` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
ALTER TABLE `momo_payments` ADD CONSTRAINT `fk_momo_payments_wallet` FOREIGN KEY (`wallet_id`) REFERENCES `momo_wallets`(`id`) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS `momo_categories` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `code` VARCHAR(40) NOT NULL,
  `label` VARCHAR(60) NOT NULL,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 100,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_momo_categories` (`church_id`, `code`),
  CONSTRAINT `fk_momo_categories_church` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `momo_settlements` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `operator` VARCHAR(10) NOT NULL,
  `currency` CHAR(3) NOT NULL,
  `amount` DECIMAL(16,2) NOT NULL,
  `reference` VARCHAR(100) NOT NULL,
  `period_from` DATE NULL,
  `period_to` DATE NULL,
  `note` VARCHAR(255) NULL,
  `created_by` BIGINT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `ck_momo_settlements_amount` CHECK (`amount` > 0),
  UNIQUE KEY `uq_momo_settlements_ref` (`church_id`, `operator`, `reference`),
  CONSTRAINT `fk_momo_settlements_church` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_momo_settlements_user` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
