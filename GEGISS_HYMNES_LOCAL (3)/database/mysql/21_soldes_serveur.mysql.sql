-- GEGISS V1.89 — Soldes côté serveur (MySQL/MariaDB). NON EXÉCUTÉ : aucun serveur MySQL disponible lors du développement.
ALTER TABLE `development_transfers` ADD COLUMN `extra` JSON NULL;
ALTER TABLE `sabbath_transfers` ADD COLUMN `extra` JSON NULL, ADD COLUMN `amount` DECIMAL(16,2) NULL, ADD COLUMN `currency` VARCHAR(3) NULL;
ALTER TABLE `development_activities` ADD CONSTRAINT `uq_development_activities_church_legacy` UNIQUE (`church_id`, `legacy_id`);
ALTER TABLE `development_activities` DROP INDEX `uq_development_activities_legacy`;
ALTER TABLE `development_transfers` ADD CONSTRAINT `uq_development_transfers_church_legacy` UNIQUE (`church_id`, `legacy_id`);
ALTER TABLE `development_transfers` DROP INDEX `uq_development_transfers_legacy`;
ALTER TABLE `sabbath_contributions` ADD CONSTRAINT `uq_sabbath_contributions_church_legacy` UNIQUE (`church_id`, `legacy_id`);
ALTER TABLE `sabbath_contributions` DROP INDEX `uq_sabbath_contributions_legacy`;
ALTER TABLE `sabbath_transfers` ADD CONSTRAINT `uq_sabbath_transfers_church_legacy` UNIQUE (`church_id`, `legacy_id`);
ALTER TABLE `sabbath_transfers` DROP INDEX `uq_sabbath_transfers_legacy`;
CREATE TABLE IF NOT EXISTS `finance_openings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `church_id` BIGINT UNSIGNED NOT NULL,
  `currency` VARCHAR(3) NOT NULL,
  `label` VARCHAR(20) NOT NULL,
  `balance` DECIMAL(16,2) NOT NULL DEFAULT 0,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `uq_finance_openings` UNIQUE (`church_id`, `currency`, `label`),
  CONSTRAINT `fk_finance_openings_church` FOREIGN KEY (`church_id`) REFERENCES `churches` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
