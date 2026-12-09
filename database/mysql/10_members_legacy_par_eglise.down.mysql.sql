-- Annulation 10 (MySQL) : échoue sans rien perdre si deux églises portent le même identifiant d'origine.
ALTER TABLE `members` ADD CONSTRAINT `uq_members_legacy` UNIQUE (`legacy_id`);
ALTER TABLE `members` DROP INDEX `uq_members_church_legacy`;
