DROP TRIGGER IF EXISTS `trg_baptisms_audit_insert`; DROP TRIGGER IF EXISTS `trg_baptisms_audit_update`; DROP TRIGGER IF EXISTS `trg_baptisms_audit_delete`;
-- Annulation 13 (MySQL). NON EXÉCUTÉ.
ALTER TABLE `baptisms` ADD CONSTRAINT `uq_baptisms_legacy` UNIQUE (`legacy_id`);
ALTER TABLE `baptisms` DROP INDEX `uq_baptisms_member`, DROP INDEX `uq_baptisms_church_legacy`, DROP INDEX `uq_baptisms_church_reference`;
ALTER TABLE `baptisms` DROP COLUMN `reference`, DROP COLUMN `baptism_type`, DROP COLUMN `dossier_status`, DROP COLUMN `integrated_at`;
