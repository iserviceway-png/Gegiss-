-- GEGISS V1.105 (MySQL — NON EXÉCUTÉ) : présence, « connecté en tant que », membre actif. MySQL n'a pas ADD COLUMN IF NOT EXISTS : à ne lancer qu'une fois.
ALTER TABLE `user_sessions` ADD COLUMN `last_seen` DATETIME NULL, ADD COLUMN `last_view` VARCHAR(60) NULL, ADD COLUMN `impersonator_id` BIGINT NULL, ADD INDEX `idx_user_sessions_last_seen` (`last_seen`);
ALTER TABLE `member_access` ADD COLUMN `is_active` TINYINT(1) NOT NULL DEFAULT 1;
ALTER TABLE `audit_logs` ADD INDEX `idx_audit_logs_created_at` (`created_at`);
