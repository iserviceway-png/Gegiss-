-- Retour arrière V1.75 (MySQL, non exécuté).
ALTER TABLE `member_transfers` DROP INDEX `uq_member_transfers_open`, DROP INDEX `uq_member_transfers_idem`,
  DROP COLUMN `executed_at`, DROP COLUMN `executed_by`, DROP COLUMN `open_key`, DROP COLUMN `idem_key`;
