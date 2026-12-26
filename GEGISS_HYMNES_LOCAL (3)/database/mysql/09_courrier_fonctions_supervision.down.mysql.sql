DROP TABLE IF EXISTS `courrier_supervision_log`;
DROP TABLE IF EXISTS `courrier_sessions`;
DROP TABLE IF EXISTS `courrier_fonction_attributions`;
DROP TABLE IF EXISTS `courrier_fonctions`;
ALTER TABLE `federation_accounts` DROP COLUMN `courrier_access`;
