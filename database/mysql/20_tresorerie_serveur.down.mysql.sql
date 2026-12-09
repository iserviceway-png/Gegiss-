-- Annulation 20 (MySQL). NON EXÉCUTÉ. Échoue sans rien perdre si deux églises portent le même identifiant d'origine.
ALTER TABLE `finance_transfers` ADD CONSTRAINT `uq_finance_transfers_legacy` UNIQUE (`legacy_id`);
ALTER TABLE `finance_transfers` DROP INDEX `uq_finance_transfers_church_legacy`;
ALTER TABLE `fiscal_closings` ADD CONSTRAINT `uq_fiscal_closings_legacy` UNIQUE (`legacy_id`);
ALTER TABLE `fiscal_closings` DROP INDEX `uq_fiscal_closings_church_legacy`;
ALTER TABLE `treasury_archives` ADD CONSTRAINT `uq_treasury_archives_legacy` UNIQUE (`legacy_id`);
ALTER TABLE `treasury_archives` DROP INDEX `uq_treasury_archives_church_legacy`;
