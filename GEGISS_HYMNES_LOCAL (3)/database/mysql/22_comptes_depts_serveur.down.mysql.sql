-- Retour arrière MySQL 22 (NON EXÉCUTÉ).
ALTER TABLE `department_finance_entries` DROP INDEX `uq_department_finance_entries_church_legacy`, ADD CONSTRAINT `uq_department_finance_entries_legacy` UNIQUE (`legacy_id`);
