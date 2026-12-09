-- GEGISS V1.97 — GEGISS PAY : numéro RÉCEPTEUR (MySQL/MariaDB). NON EXÉCUTÉ : aucun serveur MySQL disponible lors du développement.
-- À jouer UNE seule fois (ALTER non idempotents). Additif : une table nouvelle + 2 colonnes facultatives.
CREATE TABLE IF NOT EXISTS `momo_receivers` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `operator` VARCHAR(10) NOT NULL,
  `label` VARCHAR(80) NOT NULL,
  `phone_enc` TEXT NOT NULL,
  `phone_hash` CHAR(64) NOT NULL,
  `phone_mask` VARCHAR(24) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `usable_from` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` BIGINT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `ck_momo_receivers_operator` CHECK (`operator` IN ('MPESA','ORANGE','AIRTEL')),
  UNIQUE KEY `uq_momo_receivers_phone` (`church_id`, `operator`, `phone_hash`),
  KEY `idx_momo_receivers_church` (`church_id`, `operator`, `is_active`),
  CONSTRAINT `fk_momo_receivers_church` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_momo_receivers_user` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
ALTER TABLE `momo_payments`
  ADD COLUMN `receiver_id` BIGINT NULL,
  ADD COLUMN `receiver_mask` VARCHAR(24) NULL,
  ADD CONSTRAINT `fk_momo_payments_receiver` FOREIGN KEY (`receiver_id`) REFERENCES `momo_receivers`(`id`) ON DELETE SET NULL;
