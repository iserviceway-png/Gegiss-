-- GEGISS — Migration 06 (MySQL 8 / MariaDB 10.6+) : circuit de courrier Fédération ↔ Union. ADDITIVE et rejouable.
-- ATTENTION : ce script n'a PAS pu être exécuté sur un serveur MySQL pendant la préparation (seule la version PostgreSQL a été testée).
-- Exécutez-le d'abord sur une COPIE : mysqldump --single-transaction gegiss > avant_06.sql ; puis : mysql gegiss < 06_courrier_circuit.mysql.sql
-- Aucune table existante n'est supprimée ni renommée ; aucune donnée existante n'est modifiée. Retour arrière : 06_courrier_circuit.down.mysql.sql
SET NAMES utf8mb4;
DELIMITER $$
DROP PROCEDURE IF EXISTS g06_col$$
CREATE PROCEDURE g06_col(IN t VARCHAR(64), IN c VARCHAR(64), IN d TEXT)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = t AND COLUMN_NAME = c) THEN
    SET @g06 = CONCAT('ALTER TABLE `', t, '` ADD COLUMN `', c, '` ', d); PREPARE s FROM @g06; EXECUTE s; DEALLOCATE PREPARE s;
  END IF;
END$$
DROP PROCEDURE IF EXISTS g06_con$$
CREATE PROCEDURE g06_con(IN t VARCHAR(64), IN n VARCHAR(64), IN d TEXT)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = t AND CONSTRAINT_NAME = n) THEN
    SET @g06 = CONCAT('ALTER TABLE `', t, '` ', d); PREPARE s FROM @g06; EXECUTE s; DEALLOCATE PREPARE s;
  END IF;
END$$
DROP PROCEDURE IF EXISTS g06_idx$$
CREATE PROCEDURE g06_idx(IN t VARCHAR(64), IN n VARCHAR(64), IN c TEXT)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = t AND INDEX_NAME = n) THEN
    SET @g06 = CONCAT('CREATE INDEX `', n, '` ON `', t, '` (', c, ')'); PREPARE s FROM @g06; EXECUTE s; DEALLOCATE PREPARE s;
  END IF;
END$$
DROP PROCEDURE IF EXISTS g06_dropcheck$$
CREATE PROCEDURE g06_dropcheck(IN t VARCHAR(64), IN n VARCHAR(64))
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  SET @g06 = CONCAT('ALTER TABLE `', t, '` DROP CHECK `', n, '`'); PREPARE s FROM @g06; EXECUTE s; DEALLOCATE PREPARE s;   -- MySQL 8
  SET @g06 = CONCAT('ALTER TABLE `', t, '` DROP CONSTRAINT `', n, '`'); PREPARE s FROM @g06; EXECUTE s; DEALLOCATE PREPARE s; -- MariaDB
END$$
DELIMITER ;

-- 1-4. Colonnes ajoutées (comptes, permissions, courriers, réponses, historique…)
CALL g06_dropcheck('courriers','ck_courriers_1');
ALTER TABLE `courriers` ADD CONSTRAINT `ck_courriers_1` CHECK (statut IN ('BROUILLON','ENREGISTRE','TRANSMIS','RECU','LU','INSTRUCTION_DONNEE','EN_PREPARATION','REPONSE_SOUMISE','A_VALIDER','CORRECTION_DEMANDEE','EN_CORRECTION','REPONSE_RESOUMISE','VALIDE','REFUSE','PRET_A_ENVOYER','ENVOYE','ACCUSÉ_RECEPTION','EN_REPRESENTATION','REPRESENTATION_ACCEPTEE','REPRESENTATION_REFUSEE','REPRESENTATION_TERMINEE','ARCHIVE','CLOTURE', 'RECEPTION_ACCUSEE','ORIENTE','EN_MISSION','AMENDEMENT_DEMANDE','REPRISE_DEMANDEE','EXPEDIE_MAIN_PROPRE','ENVOYE_EMAIL','SORTIE_CONFIRMEE','RECEPTION_DESTINATAIRE_CONFIRMEE','QUARANTAINE'));
CALL g06_col('federation_accounts','courrier_role','VARCHAR(30)');
CALL g06_col('federation_accounts','superior_id','BIGINT');
CALL g06_col('federation_accounts','structure_code','VARCHAR(20)');
CALL g06_col('permissions','description','TEXT');
CALL g06_col('permissions','scope','VARCHAR(30)');
CALL g06_col('permissions','category','VARCHAR(40)');
CALL g06_col('courriers','flux','VARCHAR(10)');
CALL g06_col('courriers','structure_proprietaire','VARCHAR(20)');
CALL g06_col('courriers','structure_src','VARCHAR(20)');
CALL g06_col('courriers','structure_dst','VARCHAR(20)');
CALL g06_col('courriers','numero_entree','VARCHAR(40)');
CALL g06_col('courriers','numero_depart','VARCHAR(40)');
CALL g06_col('courriers','phase','VARCHAR(30)');
CALL g06_col('courriers','responsable_account_id','BIGINT');
CALL g06_col('courriers','holder_account_id','BIGINT');
CALL g06_col('courriers','receptionniste_account_id','BIGINT');
CALL g06_col('courriers','created_by_account_id','BIGINT');
CALL g06_col('courriers','recu_at','DATETIME');
CALL g06_col('courriers','accuse_at','DATETIME');
CALL g06_col('courriers','orientation_role','VARCHAR(20)');
CALL g06_col('courriers','parent_id','BIGINT');
CALL g06_col('courriers','cycle','INT NOT NULL DEFAULT 1');
CALL g06_col('courriers','archived_at','DATETIME');
CALL g06_col('courriers','idem_key','VARCHAR(80)');
CALL g06_col('courriers','quarantine_reason','TEXT');
CALL g06_col('courrier_reponses','auteur_account_id','BIGINT');
CALL g06_col('courrier_reponses','mission_id','BIGINT');
CALL g06_col('courrier_reponses','cycle','INT NOT NULL DEFAULT 1');
CALL g06_col('courrier_reponses','sha256','VARCHAR(64)');
CALL g06_col('courrier_corrections','account_id','BIGINT');
CALL g06_col('courrier_corrections','type_decision','VARCHAR(12)');
CALL g06_col('courrier_validations','account_id','BIGINT');
CALL g06_col('courrier_envois','account_id','BIGINT');
CALL g06_col('courrier_envois','recu_par','VARCHAR(150)');
CALL g06_col('courrier_envois','remis_par','VARCHAR(150)');
CALL g06_col('courrier_envois','date_remise','DATETIME');
CALL g06_col('courrier_envois','message_id','VARCHAR(120)');
CALL g06_col('courrier_envois','sortie_confirmee_at','DATETIME');
CALL g06_col('courrier_envois','sortie_confirmee_par','BIGINT');
CALL g06_col('courrier_envois','reception_destinataire_at','DATETIME');
CALL g06_col('courrier_archives','account_id','BIGINT');
CALL g06_col('courrier_archives','sha256','VARCHAR(64)');
CALL g06_col('courrier_archives','structure_code','VARCHAR(20)');
CALL g06_col('courrier_pieces_jointes','account_id','BIGINT');
CALL g06_col('courrier_pieces_jointes','officielle','TINYINT(1) NOT NULL DEFAULT 0');
CALL g06_col('courrier_historique','account_id','BIGINT');
CALL g06_col('courrier_historique','acteur_nom','VARCHAR(150)');
CALL g06_col('courrier_historique','structure_code','VARCHAR(20)');
CALL g06_col('courrier_historique','portee','VARCHAR(12) NOT NULL DEFAULT ''STRUCTURE''');
CALL g06_col('courrier_historique','circuit_account_id','BIGINT');
CALL g06_col('courrier_historique','description_privee','TEXT');
CALL g06_col('courrier_historique','contexte','JSON');
CALL g06_col('courrier_historique','idem_key','VARCHAR(80)');
CALL g06_col('courrier_notifications','account_id','BIGINT');
CALL g06_col('courrier_notifications','type_alerte','VARCHAR(30)');
CALL g06_col('courrier_notifications','dedup_key','VARCHAR(100)');
-- 5. Missions / affectations avec délais (une seule mission active par courrier et par type : colonne générée + unicité)
CREATE TABLE IF NOT EXISTS `courrier_missions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `courrier_id` BIGINT NOT NULL,
  `type_mission` VARCHAR(20) NOT NULL DEFAULT 'TRAITEMENT',          
  `from_account_id` BIGINT NOT NULL,                                  
  `to_account_id` BIGINT NOT NULL,                                    
  `instruction` TEXT,
  `priorite` VARCHAR(20) NOT NULL DEFAULT 'Normale',
  `assigned_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `delai_heures` INTEGER NOT NULL,
  `date_limite` DATETIME NOT NULL,
  `statut` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',                     
  `cycle` INTEGER NOT NULL DEFAULT 1,
  `prolong_motif` TEXT,
  `prolong_heures` INTEGER,
  `prolong_demandee_at` DATETIME,
  `prolong_decision` VARCHAR(12),                                     
  `prolong_decidee_at` DATETIME,
  `retiree_par_account_id` BIGINT,
  `retiree_motif` TEXT,
  `retiree_at` DATETIME,
  `remplace_par_mission_id` BIGINT,
  `alerte_approche_at` DATETIME,
  `alerte_retard_at` DATETIME,
  `idem_key` VARCHAR(80),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `active_key` VARCHAR(40) GENERATED ALWAYS AS (IF(`statut` IN ('ACTIVE','SOUMISE','AMENDEE','SUSPENDUE'), CONCAT(`courrier_id`, ':', `type_mission`), NULL)) STORED,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_missions_active` UNIQUE (`active_key`),
  CONSTRAINT `uq_courrier_missions_idem` UNIQUE (`idem_key`),
  CONSTRAINT `fk_courrier_missions_courrier` FOREIGN KEY (`courrier_id`) REFERENCES `courriers`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_courrier_missions_from` FOREIGN KEY (`from_account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_courrier_missions_to` FOREIGN KEY (`to_account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_courrier_missions_retiree_par` FOREIGN KEY (`retiree_par_account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_courrier_missions_remplace` FOREIGN KEY (`remplace_par_mission_id`) REFERENCES `courrier_missions`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `ck_courrier_missions_delai` CHECK (`delai_heures` BETWEEN 1 AND 8760),
  CONSTRAINT `ck_courrier_missions_dates` CHECK (`date_limite` > `assigned_at`),
  CONSTRAINT `ck_courrier_missions_statut` CHECK (`statut` IN ('ACTIVE','SOUMISE','AMENDEE','TERMINEE','RETIREE','SUSPENDUE')),
  CONSTRAINT `ck_courrier_missions_type` CHECK (`type_mission` IN ('TRAITEMENT','EXPEDITION'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — missions de traitement / d''expédition avec délais, retraits et prolongations';
-- Colonnes dépendant de courrier_missions
-- 6. Contraintes (clés étrangères, unicités, CHECK)
CALL g06_con('courriers','uq_courriers_numero_entree','ADD CONSTRAINT `uq_courriers_numero_entree` UNIQUE (`numero_entree`)');
CALL g06_con('courriers','uq_courriers_numero_depart','ADD CONSTRAINT `uq_courriers_numero_depart` UNIQUE (`numero_depart`)');
CALL g06_con('courriers','uq_courriers_idem_key','ADD CONSTRAINT `uq_courriers_idem_key` UNIQUE (`idem_key`)');
CALL g06_con('courriers','fk_courriers_parent_id','ADD CONSTRAINT `fk_courriers_parent_id` FOREIGN KEY (`parent_id`) REFERENCES `courriers`(`id`) ON DELETE RESTRICT');
CALL g06_con('courriers','fk_courriers_responsable_account','ADD CONSTRAINT `fk_courriers_responsable_account` FOREIGN KEY (`responsable_account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE RESTRICT');
CALL g06_con('courriers','fk_courriers_holder_account','ADD CONSTRAINT `fk_courriers_holder_account` FOREIGN KEY (`holder_account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE RESTRICT');
CALL g06_con('courriers','fk_courriers_recep_account','ADD CONSTRAINT `fk_courriers_recep_account` FOREIGN KEY (`receptionniste_account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE RESTRICT');
CALL g06_con('courriers','fk_courriers_creator_account','ADD CONSTRAINT `fk_courriers_creator_account` FOREIGN KEY (`created_by_account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE RESTRICT');
CALL g06_con('courriers','ck_courriers_flux','ADD CONSTRAINT `ck_courriers_flux` CHECK (`flux` IS NULL OR `flux` IN (''ENTRANT'',''SORTANT''))');
CALL g06_con('courrier_reponses','fk_courrier_reponses_auteur_account','ADD CONSTRAINT `fk_courrier_reponses_auteur_account` FOREIGN KEY (`auteur_account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE RESTRICT');
CALL g06_con('courrier_reponses','fk_courrier_reponses_mission','ADD CONSTRAINT `fk_courrier_reponses_mission` FOREIGN KEY (`mission_id`) REFERENCES `courrier_missions`(`id`) ON DELETE RESTRICT');
CALL g06_con('courrier_reponses','uq_courrier_reponses_version','ADD CONSTRAINT `uq_courrier_reponses_version` UNIQUE (`courrier_id`,`version`)');
CALL g06_con('courrier_corrections','fk_courrier_corrections_account','ADD CONSTRAINT `fk_courrier_corrections_account` FOREIGN KEY (`account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE RESTRICT');
CALL g06_con('courrier_validations','fk_courrier_validations_account','ADD CONSTRAINT `fk_courrier_validations_account` FOREIGN KEY (`account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE RESTRICT');
CALL g06_con('courrier_envois','fk_courrier_envois_account','ADD CONSTRAINT `fk_courrier_envois_account` FOREIGN KEY (`account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE RESTRICT');
CALL g06_con('courrier_archives','fk_courrier_archives_account','ADD CONSTRAINT `fk_courrier_archives_account` FOREIGN KEY (`account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE RESTRICT');
CALL g06_con('courrier_pieces_jointes','fk_courrier_pj_account','ADD CONSTRAINT `fk_courrier_pj_account` FOREIGN KEY (`account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE RESTRICT');
CALL g06_con('courrier_historique','fk_courrier_historique_account','ADD CONSTRAINT `fk_courrier_historique_account` FOREIGN KEY (`account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE RESTRICT');
CALL g06_con('courrier_historique','uq_courrier_historique_idem','ADD CONSTRAINT `uq_courrier_historique_idem` UNIQUE (`idem_key`)');
CALL g06_con('courrier_notifications','fk_courrier_notifications_account','ADD CONSTRAINT `fk_courrier_notifications_account` FOREIGN KEY (`account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE CASCADE');
CALL g06_con('courrier_notifications','uq_courrier_notifications_dedup','ADD CONSTRAINT `uq_courrier_notifications_dedup` UNIQUE (`dedup_key`)');
CALL g06_con('courrier_historique','ck_courrier_historique_portee','ADD CONSTRAINT `ck_courrier_historique_portee` CHECK (`portee` IN (''STRUCTURE'',''CIRCUIT'',''ACTEUR'',''ADMIN''))');
-- Index
CALL g06_idx('federation_accounts','idx_federation_accounts_superior_id','`superior_id`');
CALL g06_idx('courriers','idx_courriers_struct_holder','`structure_proprietaire`,`holder_account_id`');
CALL g06_idx('courriers','idx_courriers_responsable','`responsable_account_id`');
CALL g06_idx('courriers','idx_courriers_statut_flux','`statut`,`flux`');
CALL g06_idx('courrier_missions','idx_courrier_missions_courrier','`courrier_id`');
CALL g06_idx('courrier_missions','idx_courrier_missions_to_statut','`to_account_id`,`statut`');
CALL g06_idx('courrier_missions','idx_courrier_missions_limite','`statut`,`date_limite`');
CALL g06_idx('courrier_historique','idx_courrier_historique_courrier_date','`courrier_id`,`created_at`');
CALL g06_idx('courrier_notifications','idx_courrier_notifications_account','`account_id`,`lu`');
-- 8. Séquences de numérotation (entrée / départ) par structure et par année
CREATE TABLE IF NOT EXISTS `courrier_sequences` (
  `structure_code` VARCHAR(20) NOT NULL,
  `kind` VARCHAR(10) NOT NULL,
  `annee` INT NOT NULL,
  `dernier` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`structure_code`,`kind`,`annee`),
  CONSTRAINT `ck_courrier_sequences_kind` CHECK (`kind` IN ('ENTREE','DEPART'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Compteurs de numérotation du courrier (entrée/départ)';

-- 7. Intangibilité : pas de suppression ordinaire ; l'historique et les versions de réponse sont inaltérables.
-- Seule une session ayant positionné @courrier_superadmin = '1' peut lever ces verrous (jamais utilisé par l'API : quarantaine à la place).
DELIMITER $$
DROP TRIGGER IF EXISTS trg_courrier_historique_nodel$$
CREATE TRIGGER trg_courrier_historique_nodel BEFORE DELETE ON `courrier_historique` FOR EACH ROW BEGIN
  IF COALESCE(@courrier_superadmin,'') <> '1' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Suppression interdite : archivez ou mettez en quarantaine (Super Administrateur uniquement).'; END IF;
END$$
DROP TRIGGER IF EXISTS trg_courrier_reponses_nodel$$
CREATE TRIGGER trg_courrier_reponses_nodel BEFORE DELETE ON `courrier_reponses` FOR EACH ROW BEGIN
  IF COALESCE(@courrier_superadmin,'') <> '1' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Suppression interdite : archivez ou mettez en quarantaine (Super Administrateur uniquement).'; END IF;
END$$
DROP TRIGGER IF EXISTS trg_courrier_missions_nodel$$
CREATE TRIGGER trg_courrier_missions_nodel BEFORE DELETE ON `courrier_missions` FOR EACH ROW BEGIN
  IF COALESCE(@courrier_superadmin,'') <> '1' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Suppression interdite : archivez ou mettez en quarantaine (Super Administrateur uniquement).'; END IF;
END$$
DROP TRIGGER IF EXISTS trg_courriers_nodel$$
CREATE TRIGGER trg_courriers_nodel BEFORE DELETE ON `courriers` FOR EACH ROW BEGIN
  IF COALESCE(@courrier_superadmin,'') <> '1' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Suppression interdite : archivez ou mettez en quarantaine (Super Administrateur uniquement).'; END IF;
END$$
DROP TRIGGER IF EXISTS trg_courrier_pieces_jointes_nodel$$
CREATE TRIGGER trg_courrier_pieces_jointes_nodel BEFORE DELETE ON `courrier_pieces_jointes` FOR EACH ROW BEGIN
  IF COALESCE(@courrier_superadmin,'') <> '1' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Suppression interdite : archivez ou mettez en quarantaine (Super Administrateur uniquement).'; END IF;
END$$
DROP TRIGGER IF EXISTS trg_courrier_archives_nodel$$
CREATE TRIGGER trg_courrier_archives_nodel BEFORE DELETE ON `courrier_archives` FOR EACH ROW BEGIN
  IF COALESCE(@courrier_superadmin,'') <> '1' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Suppression interdite : archivez ou mettez en quarantaine (Super Administrateur uniquement).'; END IF;
END$$
DROP TRIGGER IF EXISTS trg_courrier_corrections_nodel$$
CREATE TRIGGER trg_courrier_corrections_nodel BEFORE DELETE ON `courrier_corrections` FOR EACH ROW BEGIN
  IF COALESCE(@courrier_superadmin,'') <> '1' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Suppression interdite : archivez ou mettez en quarantaine (Super Administrateur uniquement).'; END IF;
END$$
DROP TRIGGER IF EXISTS trg_courrier_validations_nodel$$
CREATE TRIGGER trg_courrier_validations_nodel BEFORE DELETE ON `courrier_validations` FOR EACH ROW BEGIN
  IF COALESCE(@courrier_superadmin,'') <> '1' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Suppression interdite : archivez ou mettez en quarantaine (Super Administrateur uniquement).'; END IF;
END$$
DROP TRIGGER IF EXISTS trg_courrier_envois_nodel$$
CREATE TRIGGER trg_courrier_envois_nodel BEFORE DELETE ON `courrier_envois` FOR EACH ROW BEGIN
  IF COALESCE(@courrier_superadmin,'') <> '1' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Suppression interdite : archivez ou mettez en quarantaine (Super Administrateur uniquement).'; END IF;
END$$
DROP TRIGGER IF EXISTS trg_courrier_historique_noupd$$
CREATE TRIGGER trg_courrier_historique_noupd BEFORE UPDATE ON `courrier_historique` FOR EACH ROW BEGIN
  IF COALESCE(@courrier_superadmin,'') <> '1' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Modification interdite sur courrier_historique (enregistrement inalterable).'; END IF;
END$$
DROP TRIGGER IF EXISTS trg_courrier_reponses_ver$$
CREATE TRIGGER trg_courrier_reponses_ver BEFORE UPDATE ON `courrier_reponses` FOR EACH ROW BEGIN
  IF (NOT (NEW.contenu <=> OLD.contenu) OR NOT (NEW.version <=> OLD.version) OR NOT (NEW.courrier_id <=> OLD.courrier_id)) AND COALESCE(@courrier_superadmin,'') <> '1' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Une version de reponse ne peut pas etre modifiee : creez une nouvelle version.';
  END IF;
END$$
DELIMITER ;

-- 9. Catalogue des permissions du circuit (54 droits)
INSERT INTO `permissions` (`code`,`label`,`module`,`description`,`scope`,`category`) VALUES
('courrier.consulter_entrants','Consulter les courriers entrants','courrier','Voir le registre des courriers entrants de sa structure.','structure','Réception'),
('courrier.enregistrer_entrant','Enregistrer un courrier entrant','courrier','Saisir un courrier reçu (expéditeur, objet, pièces).','structure','Réception'),
('courrier.accuser_reception','Accuser réception','courrier','Confirmer officiellement la réception du courrier.','structure','Réception'),
('courrier.numeroter_entrant','Numéroter un courrier entrant','courrier','Générer le numéro unique d''entrée.','structure','Réception'),
('courrier.orienter','Orienter un courrier','courrier','Transmettre au Président, au Secrétaire ou au Trésorier.','structure','Réception'),
('courrier.consulter_envoyes','Consulter les courriers envoyés','courrier','Voir les courriers sortants de son circuit.','service','Rédaction'),
('courrier.rediger','Rédiger un courrier','courrier','Créer un courrier sortant ou une réponse.','service','Rédaction'),
('courrier.modifier_brouillon','Modifier un brouillon','courrier','Modifier un courrier non encore validé.','service','Rédaction'),
('courrier.joindre_pieces','Joindre des pièces','courrier','Ajouter des pièces jointes autorisées.','service','Rédaction'),
('courrier.transmettre','Transmettre un document','courrier','Faire avancer le document vers la personne suivante.','service','Circuit'),
('courrier.recevoir_document','Recevoir un document','courrier','Recevoir un document dans son espace personnel.','service','Circuit'),
('courrier.consulter_confie','Consulter un document confié','courrier','Lire les documents qui vous sont confiés.','service','Circuit'),
('courrier.ajouter_observations','Ajouter des observations','courrier','Consigner des observations sur un dossier.','service','Circuit'),
('courrier.donner_instructions','Donner des instructions','courrier','Instruire le collaborateur chargé du traitement.','service','Circuit'),
('courrier.confier_traitement','Confier un traitement','courrier','Créer une mission de traitement pour un collaborateur.','service','Circuit'),
('courrier.fixer_delai','Fixer un délai','courrier','Définir 24 h, 48 h, 72 h ou un délai personnalisé.','service','Circuit'),
('courrier.modifier_delai','Modifier un délai autorisé','courrier','Modifier l''échéance d''une mission de son circuit.','service','Circuit'),
('courrier.soumettre_approbation','Soumettre un travail pour approbation','courrier','Renvoyer le travail au responsable.','service','Circuit'),
('courrier.valider','Valider un document','courrier','Approuver le travail soumis.','service','Décision'),
('courrier.amender','Amender un document','courrier','Demander des modifications précises (cycle répétable).','service','Décision'),
('courrier.refuser','Refuser un travail','courrier','Refuser avec motif obligatoire : reprise complète.','service','Décision'),
('courrier.reprendre','Reprendre un dossier','courrier','Retirer une mission à son collaborateur.','service','Décision'),
('courrier.reaffecter','Réaffecter un document','courrier','Confier le dossier à un autre collaborateur de son périmètre.','service','Décision'),
('courrier.autoriser_prolongation','Autoriser une prolongation','courrier','Accorder ou refuser une demande de prolongation.','service','Décision'),
('courrier.signer','Signer un courrier','courrier','Apposer la signature officielle sur le courrier validé.','service','Expédition'),
('courrier.expedier','Expédier un courrier','courrier','Expédier le courrier définitif.','service','Expédition'),
('courrier.remise_main_propre','Enregistrer une remise en main propre','courrier','Consigner une remise physique avec preuve.','service','Expédition'),
('courrier.envoyer_email','Envoyer par e-mail','courrier','Envoyer le courrier signé par courrier électronique.','service','Expédition'),
('courrier.accuser_sortie','Accuser réception d''une sortie','courrier','Confirmer la remise ou l''expédition d''un courrier sortant.','structure','Expédition'),
('courrier.consulter_archives','Consulter les archives','courrier','Lire les documents archivés et leurs métadonnées (lecture seule).','structure','Archives'),
('courrier.archiver','Archiver un document','courrier','Classer un courrier terminé aux archives.','service','Archives'),
('courrier.consulter_statistiques','Consulter les statistiques','courrier','Voir les indicateurs du circuit.','structure','Suivi'),
('courrier.consulter_historique','Consulter l''historique autorisé','courrier','Voir les événements relevant de ses autorisations.','service','Suivi'),
('courrier.superviser','Superviser un circuit','courrier','Suivre le circuit de ses collaborateurs.','service','Suivi'),
('courrier.debloquer','Débloquer un circuit','courrier','Débloquer un dossier de son service.','service','Suivi'),
('courrier.voir_missions_collaborateurs','Voir les missions confiées à ses collaborateurs','courrier','Liste des missions de ses collaborateurs.','service','Supervision'),
('courrier.voir_echeances_collaborateurs','Voir les échéances de ses collaborateurs','courrier','Délais et temps restant.','service','Supervision'),
('courrier.voir_retards_service','Voir les retards de son service','courrier','Retards de ses propres collaborateurs uniquement.','service','Supervision'),
('courrier.reprendre_mission','Reprendre une mission confiée','courrier','Reprendre à son compte une mission en retard ou bloquée.','service','Supervision'),
('courrier.reaffecter_mission','Réaffecter une mission à un autre collaborateur','courrier','Réattribuer avec motif et nouveau délai.','service','Supervision'),
('courrier.consulter_motifs_refus','Consulter les motifs de refus','courrier','Lire les motifs de refus de son circuit.','service','Supervision'),
('courrier.consulter_observations_circuit','Consulter les observations de son propre circuit','courrier','Observations et instructions de son circuit.','service','Supervision'),
('courrier.consulter_versions','Consulter les versions successives','courrier','Versions des documents dont on est responsable.','service','Supervision'),
('courrier.sa_visibilite_globale','Visibilité globale','courrier','Voir tous les courriers de toutes les structures.','global','Super Administrateur'),
('courrier.sa_suivi_global','Suivi global de tous les documents','courrier','Position, détenteur, délais, historique.','global','Super Administrateur'),
('courrier.sa_gerer_affectations','Gestion de toutes les affectations','courrier','Retirer, suspendre, modifier une affectation.','global','Super Administrateur'),
('courrier.sa_reaffecter_interservices','Réaffectation interservices','courrier','Réaffecter entre services d''une même structure.','global','Super Administrateur'),
('courrier.sa_reaffecter_interstructures','Réaffectation interstructures','courrier','Réaffecter vers une autre structure.','global','Super Administrateur'),
('courrier.sa_gerer_permissions','Gestion de toutes les permissions','courrier','Cocher / décocher les droits de chaque utilisateur.','global','Super Administrateur'),
('courrier.sa_debloquer_tous','Déblocage de tous les circuits','courrier','Débloquer tout dossier.','global','Super Administrateur'),
('courrier.sa_consulter_audit','Consultation de tous les journaux d''audit','courrier','Historique complet.','global','Super Administrateur'),
('courrier.sa_gerer_archives','Gestion des archives','courrier','Administrer les archives.','global','Super Administrateur'),
('courrier.sa_gerer_utilisateurs','Gestion des utilisateurs et des accès','courrier','Rôles et rattachements du circuit.','global','Super Administrateur'),
('courrier.sa_suppression_controlee','Suppression exceptionnelle et contrôlée','courrier','Mise en quarantaine avec justification et confirmation renforcée.','global','Super Administrateur')
ON DUPLICATE KEY UPDATE `label`=VALUES(`label`), `description`=VALUES(`description`), `scope`=VALUES(`scope`), `category`=VALUES(`category`);

DROP PROCEDURE IF EXISTS g06_col; DROP PROCEDURE IF EXISTS g06_con; DROP PROCEDURE IF EXISTS g06_idx; DROP PROCEDURE IF EXISTS g06_dropcheck;
