-- GEGISS V1.88 — Trésorerie côté serveur (MySQL/MariaDB). NON EXÉCUTÉ : aucun serveur MySQL disponible lors du développement.
-- À exécuter une seule fois. L'identifiant d'origine devient unique PAR ÉGLISE.
ALTER TABLE `finance_transfers` ADD CONSTRAINT `uq_finance_transfers_church_legacy` UNIQUE (`church_id`, `legacy_id`);
ALTER TABLE `finance_transfers` DROP INDEX `uq_finance_transfers_legacy`;
ALTER TABLE `fiscal_closings` ADD CONSTRAINT `uq_fiscal_closings_church_legacy` UNIQUE (`church_id`, `legacy_id`);
ALTER TABLE `fiscal_closings` DROP INDEX `uq_fiscal_closings_legacy`;
ALTER TABLE `treasury_archives` ADD CONSTRAINT `uq_treasury_archives_church_legacy` UNIQUE (`church_id`, `legacy_id`);
ALTER TABLE `treasury_archives` DROP INDEX `uq_treasury_archives_legacy`;
