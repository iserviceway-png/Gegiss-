-- Retour arrière 25 (MySQL). NON EXÉCUTÉ. Retire les numéros récepteurs et les 2 colonnes ; les paiements existants restent intacts.
ALTER TABLE `momo_payments` DROP FOREIGN KEY `fk_momo_payments_receiver`;
ALTER TABLE `momo_payments` DROP COLUMN `receiver_mask`, DROP COLUMN `receiver_id`;
DROP TABLE IF EXISTS `momo_receivers`;
