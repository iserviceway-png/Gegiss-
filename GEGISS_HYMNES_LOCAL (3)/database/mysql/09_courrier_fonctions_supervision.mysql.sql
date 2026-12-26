-- GEGISS — Migration 09 (MySQL 8) : fonctions dynamiques, sessions/présence, accès, journal de supervision. ADDITIVE, rejouable.
-- NON EXÉCUTÉ en développement (pas de serveur MySQL) : testez sur une copie. Prérequis : 06 et 07. Sauvegarde : mysqldump BASE > avant_09.sql
SET NAMES utf8mb4;
DELIMITER $$
DROP PROCEDURE IF EXISTS g09_col$$
CREATE PROCEDURE g09_col(IN t VARCHAR(64), IN c VARCHAR(64), IN d VARCHAR(200))
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = t AND COLUMN_NAME = c) THEN
    SET @g09 = CONCAT('ALTER TABLE `', t, '` ADD COLUMN `', c, '` ', d); PREPARE s FROM @g09; EXECUTE s; DEALLOCATE PREPARE s;
  END IF;
END$$
DELIMITER ;
CALL g09_col('federation_accounts', 'courrier_access', "VARCHAR(12) NOT NULL DEFAULT 'actif'");
DROP PROCEDURE IF EXISTS g09_col;

CREATE TABLE IF NOT EXISTS `courrier_fonctions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `structure_code` VARCHAR(20) NOT NULL,
  `code` VARCHAR(40) NOT NULL,
  `intitule` VARCHAR(120) NOT NULL,
  `description` TEXT NULL,
  `actif` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by` BIGINT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_courrier_fonction` (`structure_code`, `code`),
  KEY `idx_cfonctions_actif` (`structure_code`, `actif`),
  CONSTRAINT `fk_cfonc_creator` FOREIGN KEY (`created_by`) REFERENCES `federation_accounts`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS `courrier_fonction_attributions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `fonction_id` BIGINT NOT NULL,
  `account_id` BIGINT NOT NULL,
  `actif` TINYINT(1) NOT NULL DEFAULT 1,
  `depuis` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `jusqua` DATETIME NULL,
  `attribue_par` BIGINT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_cfa_account` (`account_id`, `actif`),
  KEY `idx_cfa_fonction` (`fonction_id`),
  CONSTRAINT `fk_cfa_fonction` FOREIGN KEY (`fonction_id`) REFERENCES `courrier_fonctions`(`id`),
  CONSTRAINT `fk_cfa_account` FOREIGN KEY (`account_id`) REFERENCES `federation_accounts`(`id`),
  CONSTRAINT `fk_cfa_by` FOREIGN KEY (`attribue_par`) REFERENCES `federation_accounts`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS `courrier_sessions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `sid` VARCHAR(32) NOT NULL,
  `account_id` BIGINT NOT NULL,
  `started_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME NOT NULL,
  `last_seen_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_action` VARCHAR(60) NULL,
  `last_action_at` DATETIME NULL,
  `ip` VARCHAR(45) NULL,
  `user_agent` VARCHAR(160) NULL,
  `ended_at` DATETIME NULL,
  `revoked_at` DATETIME NULL,
  `revoked_by` BIGINT NULL,
  `revoke_reason` VARCHAR(255) NULL,
  UNIQUE KEY `uq_csess_sid` (`sid`),
  KEY `idx_csess_account` (`account_id`, `ended_at`, `revoked_at`),
  KEY `idx_csess_seen` (`last_seen_at`),
  CONSTRAINT `fk_csess_account` FOREIGN KEY (`account_id`) REFERENCES `federation_accounts`(`id`),
  CONSTRAINT `fk_csess_revoker` FOREIGN KEY (`revoked_by`) REFERENCES `federation_accounts`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS `courrier_supervision_log` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `actor_id` BIGINT NOT NULL,
  `actor_fonction` VARCHAR(120) NULL,
  `target_id` BIGINT NULL,
  `action` VARCHAR(40) NOT NULL,
  `permission` VARCHAR(60) NULL,
  `old_value` VARCHAR(255) NULL,
  `new_value` VARCHAR(255) NULL,
  `motif` VARCHAR(500) NULL,
  `resultat` VARCHAR(20) NOT NULL DEFAULT 'ok',
  `ip` VARCHAR(45) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_csup_target` (`target_id`, `created_at`),
  KEY `idx_csup_actor` (`actor_id`),
  CONSTRAINT `fk_csup_actor` FOREIGN KEY (`actor_id`) REFERENCES `federation_accounts`(`id`),
  CONSTRAINT `fk_csup_target` FOREIGN KEY (`target_id`) REFERENCES `federation_accounts`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
DELIMITER $$
DROP TRIGGER IF EXISTS trg_csup_nodel$$
CREATE TRIGGER trg_csup_nodel BEFORE DELETE ON `courrier_supervision_log` FOR EACH ROW BEGIN
  IF COALESCE(@courrier_superadmin,'') <> '1' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Suppression interdite : journal de supervision inaltérable.'; END IF;
END$$
DROP TRIGGER IF EXISTS trg_csup_noupd$$
CREATE TRIGGER trg_csup_noupd BEFORE UPDATE ON `courrier_supervision_log` FOR EACH ROW BEGIN
  IF COALESCE(@courrier_superadmin,'') <> '1' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Modification interdite : journal de supervision inaltérable.'; END IF;
END$$
DELIMITER ;
