-- Retour arrière de la migration 12 (MySQL). ATTENTION : supprime les colonnes de propriété du relais (les lignes redeviennent sans propriétaire) et la table server_backups (les FICHIERS chiffrés restent sur disque, intacts).
SET NAMES utf8mb4;
DELIMITER $$
DROP PROCEDURE IF EXISTS g12d$$
CREATE PROCEDURE g12d()
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'relay_items' AND CONSTRAINT_NAME = 'fk_relay_owner_church') THEN ALTER TABLE `relay_items` DROP FOREIGN KEY `fk_relay_owner_church`; END IF;
  IF EXISTS (SELECT 1 FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'relay_items' AND CONSTRAINT_NAME = 'fk_relay_recipient_church') THEN ALTER TABLE `relay_items` DROP FOREIGN KEY `fk_relay_recipient_church`; END IF;
  IF EXISTS (SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'relay_items' AND INDEX_NAME = 'idx_relay_owner_srv') THEN ALTER TABLE `relay_items` DROP INDEX `idx_relay_owner_srv`; END IF;
  IF EXISTS (SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'relay_items' AND INDEX_NAME = 'idx_relay_recipient_srv') THEN ALTER TABLE `relay_items` DROP INDEX `idx_relay_recipient_srv`; END IF;
  IF EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'relay_items' AND COLUMN_NAME = 'owner_church_id') THEN ALTER TABLE `relay_items` DROP COLUMN `owner_church_id`; END IF;
  IF EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'relay_items' AND COLUMN_NAME = 'owner_federation_id') THEN ALTER TABLE `relay_items` DROP COLUMN `owner_federation_id`; END IF;
  IF EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'relay_items' AND COLUMN_NAME = 'recipient_church_id') THEN ALTER TABLE `relay_items` DROP COLUMN `recipient_church_id`; END IF;
  IF EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'relay_items' AND COLUMN_NAME = 'recipient_fed_code') THEN ALTER TABLE `relay_items` DROP COLUMN `recipient_fed_code`; END IF;
END$$
DELIMITER ;
CALL g12d();
DROP PROCEDURE IF EXISTS g12d;
DELETE FROM `role_permissions` WHERE `permission_id` IN (SELECT id FROM (SELECT id FROM `permissions` WHERE `module` = 'sauvegarde') x);
DELETE FROM `permissions` WHERE `module` = 'sauvegarde';
DROP TABLE IF EXISTS `server_backups`;
