-- Retour arrière MySQL 21 (NON EXÉCUTÉ).
ALTER TABLE `development_activities` DROP INDEX `uq_development_activities_church_legacy`, ADD CONSTRAINT `uq_development_activities_legacy` UNIQUE (`legacy_id`);
ALTER TABLE `development_transfers` DROP INDEX `uq_development_transfers_church_legacy`, ADD CONSTRAINT `uq_development_transfers_legacy` UNIQUE (`legacy_id`), DROP COLUMN `extra`;
ALTER TABLE `sabbath_contributions` DROP INDEX `uq_sabbath_contributions_church_legacy`, ADD CONSTRAINT `uq_sabbath_contributions_legacy` UNIQUE (`legacy_id`);
ALTER TABLE `sabbath_transfers` DROP INDEX `uq_sabbath_transfers_church_legacy`, ADD CONSTRAINT `uq_sabbath_transfers_legacy` UNIQUE (`legacy_id`), DROP COLUMN `extra`, DROP COLUMN `amount`, DROP COLUMN `currency`;
DROP TABLE IF EXISTS `finance_openings`;
