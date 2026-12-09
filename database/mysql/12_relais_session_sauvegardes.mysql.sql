-- GEGISS V1.67 (étape 2), V1.68 : rendu idempotent — MySQL 8 / MariaDB 10.6+. NON EXÉCUTÉ (aucun serveur MySQL disponible lors du développement).
-- ADDITIF et REJOUABLE (gardes information_schema). Les lignes existantes de relay_items restent « en attente » (owner_church_id NULL).
-- Client : mysql --default-character-set=utf8mb4 gegiss < 12_relais_session_sauvegardes.mysql.sql   (DELIMITER est géré par le client mysql, pas par PDO)
-- Sauvegardez d'abord (mysqldump --single-transaction) : les instructions DDL MySQL valident implicitement et ne sont PAS annulables.
SET NAMES utf8mb4;
DELIMITER $$
DROP PROCEDURE IF EXISTS g12_col$$
CREATE PROCEDURE g12_col(IN t VARCHAR(64), IN c VARCHAR(64), IN d TEXT)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = t AND COLUMN_NAME = c) THEN
    SET @g12 = CONCAT('ALTER TABLE `', t, '` ADD COLUMN `', c, '` ', d); PREPARE s FROM @g12; EXECUTE s; DEALLOCATE PREPARE s;
  END IF;
END$$
DROP PROCEDURE IF EXISTS g12_idx$$
CREATE PROCEDURE g12_idx(IN t VARCHAR(64), IN n VARCHAR(64), IN c TEXT)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = t AND INDEX_NAME = n) THEN
    SET @g12 = CONCAT('CREATE INDEX `', n, '` ON `', t, '` (', c, ')'); PREPARE s FROM @g12; EXECUTE s; DEALLOCATE PREPARE s;
  END IF;
END$$
DROP PROCEDURE IF EXISTS g12_fk$$
CREATE PROCEDURE g12_fk(IN t VARCHAR(64), IN n VARCHAR(64), IN d TEXT)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = t AND CONSTRAINT_NAME = n) THEN
    SET @g12 = CONCAT('ALTER TABLE `', t, '` ADD CONSTRAINT `', n, '` ', d); PREPARE s FROM @g12; EXECUTE s; DEALLOCATE PREPARE s;
  END IF;
END$$
DELIMITER ;
CALL g12_col('relay_items', 'owner_church_id', 'BIGINT NULL');
CALL g12_col('relay_items', 'owner_federation_id', 'BIGINT NULL');
CALL g12_col('relay_items', 'recipient_church_id', 'BIGINT NULL');
CALL g12_col('relay_items', 'recipient_fed_code', 'VARCHAR(20) NULL');
CALL g12_idx('relay_items', 'idx_relay_owner_srv', '`owner_church_id`, `srv`');
CALL g12_idx('relay_items', 'idx_relay_recipient_srv', '`recipient_church_id`, `srv`');
CALL g12_fk('relay_items', 'fk_relay_owner_church', 'FOREIGN KEY (`owner_church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL');
CALL g12_fk('relay_items', 'fk_relay_recipient_church', 'FOREIGN KEY (`recipient_church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL');
DROP PROCEDURE IF EXISTS g12_col; DROP PROCEDURE IF EXISTS g12_idx; DROP PROCEDURE IF EXISTS g12_fk;
CREATE TABLE IF NOT EXISTS `server_backups` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `uid` VARCHAR(40) NOT NULL,
  `church_id` BIGINT NOT NULL,
  `kind` VARCHAR(20) NOT NULL,
  `created_by` BIGINT NULL,
  `author_login` VARCHAR(80) NULL,
  `size_bytes` BIGINT NOT NULL DEFAULT 0,
  `sha256` VARCHAR(64) NOT NULL,
  `format_version` INT NOT NULL DEFAULT 1,
  `summary` JSON NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'ok',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `verified_at` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_server_backups_uid` (`uid`),
  KEY `idx_server_backups_church` (`church_id`, `created_at`),
  CONSTRAINT `fk_server_backups_church` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO `permissions` (`code`, `label`, `module`) VALUES
  ('sauvegarde.view', 'sauvegarde — Consulter', 'sauvegarde'), ('sauvegarde.add', 'sauvegarde — Ajouter', 'sauvegarde'),
  ('sauvegarde.edit', 'sauvegarde — Modifier', 'sauvegarde'), ('sauvegarde.delete', 'sauvegarde — Supprimer', 'sauvegarde');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`) SELECT r.id, p.id FROM `roles` r CROSS JOIN `permissions` p WHERE r.`code` = 'admin' AND p.`module` = 'sauvegarde';
