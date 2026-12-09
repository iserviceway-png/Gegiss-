-- GEGISS — Migration 07 (MySQL 8) : service/département, délégations explicites (ADDITIVE, réversible).
-- NON EXÉCUTÉ dans l'environnement de développement (pas de serveur MySQL) : testez sur une copie.
-- Sauvegardez avant : mysqldump BASE > avant_07.sql
DROP PROCEDURE IF EXISTS g07_col;
DELIMITER //
CREATE PROCEDURE g07_col(IN t VARCHAR(64), IN c VARCHAR(64), IN ddl VARCHAR(200))
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = t AND COLUMN_NAME = c) THEN
    SET @s = CONCAT('ALTER TABLE `', t, '` ADD COLUMN `', c, '` ', ddl); PREPARE p FROM @s; EXECUTE p; DEALLOCATE PREPARE p;
  END IF;
END//
DELIMITER ;
CALL g07_col('federation_accounts', 'department', 'VARCHAR(80) NULL');
CALL g07_col('courriers', 'departement', 'VARCHAR(80) NULL');
DROP PROCEDURE g07_col;
CREATE TABLE IF NOT EXISTS `courrier_delegations` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `director_id` BIGINT NOT NULL,
  `secretary_id` BIGINT NOT NULL,
  `permission` VARCHAR(60) NOT NULL,
  `motif` TEXT NOT NULL,
  `starts_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME NOT NULL,
  `granted_by` BIGINT NOT NULL,
  `revoked_at` DATETIME NULL,
  `revoked_by` BIGINT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_courrier_deleg_secretary` (`secretary_id`, `revoked_at`, `expires_at`),
  CONSTRAINT `fk_cdeleg_director` FOREIGN KEY (`director_id`) REFERENCES `federation_accounts`(`id`),
  CONSTRAINT `fk_cdeleg_secretary` FOREIGN KEY (`secretary_id`) REFERENCES `federation_accounts`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
