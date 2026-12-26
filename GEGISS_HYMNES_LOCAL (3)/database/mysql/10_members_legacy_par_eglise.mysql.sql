-- GEGISS V1.65 (étape 0) — identifiant d'origine d'une fiche membre unique PAR ÉGLISE (MySQL/MariaDB). NON EXÉCUTÉ (aucun serveur MySQL disponible lors du développement).
-- À exécuter une seule fois (MySQL ne propose pas IF EXISTS pour DROP INDEX).
ALTER TABLE `members` ADD CONSTRAINT `uq_members_church_legacy` UNIQUE (`church_id`, `legacy_id`);
ALTER TABLE `members` DROP INDEX `uq_members_legacy`;
