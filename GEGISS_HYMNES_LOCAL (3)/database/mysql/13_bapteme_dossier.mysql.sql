-- GEGISS V1.69 — Module Baptême (MySQL/MariaDB). NON EXÉCUTÉ : aucun serveur MySQL disponible lors du développement.
-- À exécuter une seule fois (MySQL n'a pas IF NOT EXISTS pour ces opérations). Additif ; MySQL accepte plusieurs NULL dans un index unique.
ALTER TABLE `baptisms` ADD COLUMN `reference` VARCHAR(40) NULL, ADD COLUMN `baptism_type` VARCHAR(40) NULL, ADD COLUMN `dossier_status` VARCHAR(30) NULL, ADD COLUMN `integrated_at` TIMESTAMP NULL;
ALTER TABLE `baptisms` ADD CONSTRAINT `uq_baptisms_church_reference` UNIQUE (`church_id`, `reference`);
ALTER TABLE `baptisms` ADD CONSTRAINT `uq_baptisms_church_legacy` UNIQUE (`church_id`, `legacy_id`);
ALTER TABLE `baptisms` ADD CONSTRAINT `uq_baptisms_member` UNIQUE (`member_id`);
ALTER TABLE `baptisms` DROP INDEX `uq_baptisms_legacy`;
-- Audit des baptêmes (même modèle que les membres) : écritures tracées dans audit_logs.
DROP TRIGGER IF EXISTS `trg_baptisms_audit_insert`;
DROP TRIGGER IF EXISTS `trg_baptisms_audit_update`;
DROP TRIGGER IF EXISTS `trg_baptisms_audit_delete`;
DELIMITER $$
CREATE TRIGGER `trg_baptisms_audit_insert` AFTER INSERT ON `baptisms` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'insert', 'baptisms', NEW.`id`, JSON_OBJECT('old', NULL, 'new', JSON_OBJECT('id', NEW.`id`, 'church_id', NEW.`church_id`, 'member_id', NEW.`member_id`, 'full_name', NEW.`full_name`, 'baptism_date', NEW.`baptism_date`, 'reference', NEW.`reference`, 'legacy_id', NEW.`legacy_id`)), @app_ip);
END$$
CREATE TRIGGER `trg_baptisms_audit_update` AFTER UPDATE ON `baptisms` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'update', 'baptisms', NEW.`id`, JSON_OBJECT('old', JSON_OBJECT('member_id', OLD.`member_id`, 'full_name', OLD.`full_name`, 'baptism_date', OLD.`baptism_date`, 'reference', OLD.`reference`, 'dossier_status', OLD.`dossier_status`), 'new', JSON_OBJECT('member_id', NEW.`member_id`, 'full_name', NEW.`full_name`, 'baptism_date', NEW.`baptism_date`, 'reference', NEW.`reference`, 'dossier_status', NEW.`dossier_status`)), @app_ip);
END$$
CREATE TRIGGER `trg_baptisms_audit_delete` AFTER DELETE ON `baptisms` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'delete', 'baptisms', OLD.`id`, JSON_OBJECT('old', JSON_OBJECT('id', OLD.`id`, 'church_id', OLD.`church_id`, 'full_name', OLD.`full_name`, 'baptism_date', OLD.`baptism_date`), 'new', NULL), @app_ip);
END$$
DELIMITER ;
