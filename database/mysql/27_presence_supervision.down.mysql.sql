-- Retour arrière MySQL 27 (NON EXÉCUTÉ).
ALTER TABLE `audit_logs` DROP INDEX `idx_audit_logs_created_at`;
ALTER TABLE `member_access` DROP COLUMN `is_active`;
ALTER TABLE `user_sessions` DROP INDEX `idx_user_sessions_last_seen`, DROP COLUMN `impersonator_id`, DROP COLUMN `last_view`, DROP COLUMN `last_seen`;
