-- GEGISS V1.90 — MySQL/MariaDB. NON EXÉCUTÉ : aucun serveur MySQL disponible lors du développement.
ALTER TABLE `department_finance_entries` ADD CONSTRAINT `uq_department_finance_entries_church_legacy` UNIQUE (`church_id`, `legacy_id`);
ALTER TABLE `department_finance_entries` DROP INDEX `uq_department_finance_entries_legacy`;
