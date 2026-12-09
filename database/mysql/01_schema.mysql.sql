-- ============================================================================
-- GEGISS — structure complète MySQL 8.0+ / MariaDB 10.4+  (généré, ne pas éditer à la main)
-- 169 tables relationnelles · InnoDB · utf8mb4 · clés étrangères · contraintes CHECK
-- Réimportable sans risque (CREATE TABLE IF NOT EXISTS).
-- Import : phpMyAdmin → base → Importer, ou  mysql -u USER -p BASE < gegiss_full.mysql.sql
-- ============================================================================
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION,ERROR_FOR_DIVISION_BY_ZERO,NO_ZERO_DATE,NO_ZERO_IN_DATE';


-- unions — Unions (niveau supérieur)
CREATE TABLE IF NOT EXISTS `unions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `nom` VARCHAR(150) NOT NULL,
  `code` VARCHAR(20) NOT NULL,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_unions_code` UNIQUE (`code`),
  CONSTRAINT `uq_unions_legacy` UNIQUE (`legacy_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Unions (niveau supérieur)';

-- federations — Fédérations / Missions / Associations
CREATE TABLE IF NOT EXISTS `federations` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `union_id` BIGINT NOT NULL,
  `nom` VARCHAR(150) NOT NULL,
  `code` VARCHAR(20) NOT NULL,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_federations_code` UNIQUE (`code`),
  CONSTRAINT `uq_federations_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_federations_union_id` FOREIGN KEY (`union_id`) REFERENCES `unions`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Fédérations / Missions / Associations';

-- districts — Districts pastoraux
CREATE TABLE IF NOT EXISTS `districts` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `federation_id` BIGINT NOT NULL,
  `nom` VARCHAR(150) NOT NULL,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_districts_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_districts_federation_id` FOREIGN KEY (`federation_id`) REFERENCES `federations`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Districts pastoraux';

-- churches — Églises locales (profil et abonnement)
CREATE TABLE IF NOT EXISTS `churches` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `district_id` BIGINT NOT NULL,
  `nom` VARCHAR(150) NOT NULL,
  `adresse` VARCHAR(255),
  `ville` VARCHAR(100),
  `pays` VARCHAR(100),
  `telephone` VARCHAR(40),
  `email` VARCHAR(150),
  `denomination` VARCHAR(150),
  `pasteur_principal` VARCHAR(150),
  `annee_fondation` INT,
  `culte_principal` VARCHAR(150),
  `langues` VARCHAR(150),
  `nb_membres_approx` INT,
  `registre_legal` VARCHAR(100),
  `activation_code_hash` VARCHAR(255),
  `subscription_plan` VARCHAR(30) NOT NULL DEFAULT 'free',
  `trial_ends_at` DATETIME,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_churches_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_churches_district_id` FOREIGN KEY (`district_id`) REFERENCES `districts`(`id`) ON DELETE CASCADE,
  KEY `idx_churches_district_id` (`district_id`),
  KEY `idx_churches_nom` (`nom`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Églises locales (profil et abonnement)';

-- currencies — Monnaies prises en charge
CREATE TABLE IF NOT EXISTS `currencies` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(3) NOT NULL,
  `label` VARCHAR(60) NOT NULL,
  `symbol` VARCHAR(8),
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_currencies_code` UNIQUE (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Monnaies prises en charge';

-- church_currencies — Monnaies utilisées par église
CREATE TABLE IF NOT EXISTS `church_currencies` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `currency` VARCHAR(3) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_church_currencies_church_id_currency` UNIQUE (`church_id`, `currency`),
  CONSTRAINT `fk_church_currencies_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Monnaies utilisées par église';

-- roles — Rôles applicatifs
CREATE TABLE IF NOT EXISTS `roles` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(40) NOT NULL,
  `label` VARCHAR(100) NOT NULL,
  `level` VARCHAR(20) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_roles_code` UNIQUE (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Rôles applicatifs';

-- permissions — Permissions par module et action
CREATE TABLE IF NOT EXISTS `permissions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(60) NOT NULL,
  `label` VARCHAR(150) NOT NULL,
  `module` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_permissions_code` UNIQUE (`code`),
  KEY `idx_permissions_module` (`module`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Permissions par module et action';

-- role_permissions — Rôle ↔ permission
CREATE TABLE IF NOT EXISTS `role_permissions` (
  `role_id` BIGINT NOT NULL,
  `permission_id` BIGINT NOT NULL,
  PRIMARY KEY (`role_id`, `permission_id`),
  CONSTRAINT `fk_role_permissions_role_id` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_role_permissions_permission_id` FOREIGN KEY (`permission_id`) REFERENCES `permissions`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Rôle ↔ permission';

-- users — Comptes utilisateurs
CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `login` VARCHAR(80) NOT NULL,
  `password_hash` TEXT NOT NULL,
  `full_name` VARCHAR(150) NOT NULL,
  `role_id` BIGINT NOT NULL,
  `union_id` BIGINT,
  `federation_id` BIGINT,
  `district_id` BIGINT,
  `church_id` BIGINT,
  `department` VARCHAR(100),
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `is_super` TINYINT(1) NOT NULL DEFAULT 0,
  `must_change_pw` TINYINT(1) NOT NULL DEFAULT 0,
  `failed_attempts` INT NOT NULL DEFAULT 0,
  `locked_until` DATETIME,
  `last_login_at` DATETIME,
  `last_login_ip` VARCHAR(45),
  `password_changed_at` DATETIME,
  `totp_secret_enc` VARCHAR(255),
  `face_enrolled` TINYINT(1) NOT NULL DEFAULT 0,
  `created_by` BIGINT,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_users_login` UNIQUE (`login`),
  CONSTRAINT `uq_users_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_users_role_id` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_users_union_id` FOREIGN KEY (`union_id`) REFERENCES `unions`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_users_federation_id` FOREIGN KEY (`federation_id`) REFERENCES `federations`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_users_district_id` FOREIGN KEY (`district_id`) REFERENCES `districts`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_users_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_users_created_by` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `ck_users_1` CHECK (CHAR_LENGTH(login) >= 3),
  KEY `idx_users_church_id` (`church_id`),
  KEY `idx_users_role_id` (`role_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Comptes utilisateurs';

-- user_module_rights — Droits fins par utilisateur et module
CREATE TABLE IF NOT EXISTS `user_module_rights` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `module` VARCHAR(40) NOT NULL,
  `can_view` TINYINT(1) NOT NULL DEFAULT 0,
  `can_add` TINYINT(1) NOT NULL DEFAULT 0,
  `can_edit` TINYINT(1) NOT NULL DEFAULT 0,
  `can_delete` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_user_module_rights_user_id_module` UNIQUE (`user_id`, `module`),
  CONSTRAINT `fk_user_module_rights_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Droits fins par utilisateur et module';

-- user_sessions — Sessions serveur (jetons hachés)
CREATE TABLE IF NOT EXISTS `user_sessions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `token_hash` VARCHAR(64) NOT NULL,
  `ip` VARCHAR(45),
  `user_agent` VARCHAR(255),
  `expires_at` DATETIME NOT NULL,
  `revoked_at` DATETIME,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_user_sessions_token_hash` UNIQUE (`token_hash`),
  CONSTRAINT `fk_user_sessions_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  KEY `idx_user_sessions_user_id` (`user_id`),
  KEY `idx_user_sessions_expires_at` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Sessions serveur (jetons hachés)';

-- login_attempts — Journal des tentatives de connexion
CREATE TABLE IF NOT EXISTS `login_attempts` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `login` VARCHAR(80),
  `ip` VARCHAR(45) NOT NULL,
  `success` TINYINT(1) NOT NULL,
  `reason` VARCHAR(60),
  `user_agent` VARCHAR(255),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_login_attempts_ip_created_at` (`ip`, `created_at`),
  KEY `idx_login_attempts_login_created_at` (`login`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Journal des tentatives de connexion';

-- password_resets — Réinitialisations de mot de passe
CREATE TABLE IF NOT EXISTS `password_resets` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `token_hash` VARCHAR(64) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `used_at` DATETIME,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_password_resets_token_hash` UNIQUE (`token_hash`),
  CONSTRAINT `fk_password_resets_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Réinitialisations de mot de passe';

-- api_tokens — Jetons d'API (hachés, avec portée)
CREATE TABLE IF NOT EXISTS `api_tokens` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `token_hash` VARCHAR(64) NOT NULL,
  `scopes` VARCHAR(255),
  `church_id` BIGINT,
  `last_used_at` DATETIME,
  `expires_at` DATETIME,
  `revoked_at` DATETIME,
  `created_by` BIGINT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_api_tokens_token_hash` UNIQUE (`token_hash`),
  CONSTRAINT `fk_api_tokens_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_api_tokens_created_by` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Jetons d''API (hachés, avec portée)';

-- blocked_ips — Adresses IP bloquées
CREATE TABLE IF NOT EXISTS `blocked_ips` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `ip` VARCHAR(45) NOT NULL,
  `reason` VARCHAR(200),
  `blocked_until` DATETIME,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_blocked_ips_ip` UNIQUE (`ip`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Adresses IP bloquées';

-- rate_limits — Compteurs de limitation de débit
CREATE TABLE IF NOT EXISTS `rate_limits` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `bucket` VARCHAR(64) NOT NULL,
  `ip` VARCHAR(45) NOT NULL,
  `window_start` DATETIME NOT NULL,
  `hits` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_rate_limits_bucket_ip_window_start` UNIQUE (`bucket`, `ip`, `window_start`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Compteurs de limitation de débit';

-- audit_logs — Journal d'audit inaltérable (insertion seule)
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT,
  `actor` VARCHAR(150),
  `church_id` BIGINT,
  `action` VARCHAR(60) NOT NULL,
  `entity` VARCHAR(60),
  `entity_id` VARCHAR(64),
  `detail` JSON,
  `ip` VARCHAR(45),
  `user_agent` VARCHAR(255),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_logs_entity_entity_id` (`entity`, `entity_id`),
  KEY `idx_audit_logs_user_id` (`user_id`),
  KEY `idx_audit_logs_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Journal d''audit inaltérable (insertion seule)';

-- security_alerts — Alertes de sécurité
CREATE TABLE IF NOT EXISTS `security_alerts` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT,
  `role` VARCHAR(40),
  `reason` VARCHAR(255) NOT NULL,
  `ip` VARCHAR(45),
  `resolved_at` DATETIME,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_security_alerts_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_security_alerts_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Alertes de sécurité';

-- data_trash — Corbeille (suppressions récupérables)
CREATE TABLE IF NOT EXISTS `data_trash` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `entity` VARCHAR(60) NOT NULL,
  `entity_id` VARCHAR(64),
  `church_id` BIGINT,
  `payload` JSON NOT NULL,
  `deleted_by` BIGINT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_data_trash_deleted_by` FOREIGN KEY (`deleted_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  KEY `idx_data_trash_entity` (`entity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Corbeille (suppressions récupérables)';

-- user_archives — Comptes archivés
CREATE TABLE IF NOT EXISTS `user_archives` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `login` VARCHAR(80),
  `full_name` VARCHAR(150),
  `church_id` BIGINT,
  `reason` VARCHAR(255),
  `replaced_by` BIGINT,
  `blocked_at` DATETIME,
  `snapshot` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_user_archives_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_user_archives_replaced_by` FOREIGN KEY (`replaced_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Comptes archivés';

-- uco_devices — Appareils enregistrés (espace UCO)
CREATE TABLE IF NOT EXISTS `uco_devices` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `token_hash` VARCHAR(64) NOT NULL,
  `registered_at` DATETIME,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_uco_devices_token_hash` UNIQUE (`token_hash`),
  CONSTRAINT `uq_uco_devices_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_uco_devices_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Appareils enregistrés (espace UCO)';

-- app_settings — Paramètres généraux (clé/valeur)
CREATE TABLE IF NOT EXISTS `app_settings` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `setting_key` VARCHAR(100) NOT NULL,
  `setting_value` JSON,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_app_settings_church_id_setting_key` UNIQUE (`church_id`, `setting_key`),
  CONSTRAINT `fk_app_settings_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Paramètres généraux (clé/valeur)';

-- relay_items — Relais de synchronisation messagerie/courrier
CREATE TABLE IF NOT EXISTS `relay_items` (
  `k` VARCHAR(48) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `id` VARCHAR(96) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `u` BIGINT NOT NULL,
  `srv` BIGINT NOT NULL,
  `a` VARCHAR(150) NOT NULL,
  `b` VARCHAR(150) NOT NULL DEFAULT '',
  `del` TINYINT NOT NULL DEFAULT 0,
  `body` MEDIUMTEXT,
  PRIMARY KEY (`k`, `id`),
  KEY `idx_relay_items_srv` (`srv`),
  KEY `idx_relay_items_a_srv` (`a`, `srv`),
  KEY `idx_relay_items_b_srv` (`b`, `srv`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Relais de synchronisation messagerie/courrier';

-- departments — Départements de l'église
CREATE TABLE IF NOT EXISTS `departments` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `code` VARCHAR(40),
  `icon` VARCHAR(20),
  `head_name` VARCHAR(150),
  `description` TEXT,
  `is_custom` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_departments_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_departments_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  KEY `idx_departments_church_id` (`church_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Départements de l''église';

-- members — Membres
CREATE TABLE IF NOT EXISTS `members` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `full_name` VARCHAR(150) NOT NULL,
  `gender` VARCHAR(10),
  `status` VARCHAR(30),
  `category` VARCHAR(40),
  `member_no` VARCHAR(40),
  `birth_date` DATE,
  `age` INT,
  `phone` VARCHAR(40),
  `address` VARCHAR(255),
  `department_id` BIGINT,
  `is_baptised` TINYINT(1) NOT NULL DEFAULT 0,
  `baptised_at` DATE,
  `joined_at` DATE,
  `from_baptism` TINYINT(1) NOT NULL DEFAULT 0,
  `created_by` VARCHAR(150),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_members_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_members_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_members_department_id` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
  KEY `idx_members_church_id` (`church_id`),
  KEY `idx_members_full_name` (`full_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Membres';

-- department_members — Départements ↔ membres
CREATE TABLE IF NOT EXISTS `department_members` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `department_id` BIGINT NOT NULL,
  `member_id` BIGINT NOT NULL,
  `role` VARCHAR(60),
  `since` DATE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_department_members_department_id_member_id` UNIQUE (`department_id`, `member_id`),
  CONSTRAINT `fk_department_members_department_id` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_department_members_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Départements ↔ membres';

-- member_numbers — Numéros d'identification des membres
CREATE TABLE IF NOT EXISTS `member_numbers` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `number` VARCHAR(40) NOT NULL,
  `sex` VARCHAR(10),
  `birth_date` DATE,
  `suffix` VARCHAR(20),
  `issued_on` DATE,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_member_numbers_number` UNIQUE (`number`),
  CONSTRAINT `uq_member_numbers_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_member_numbers_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_member_numbers_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Numéros d''identification des membres';

-- member_cards — Cartes membres (clé QR hachée)
CREATE TABLE IF NOT EXISTS `member_cards` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `member_id` BIGINT NOT NULL,
  `card_key_hash` VARCHAR(64) NOT NULL,
  `issued_at` DATETIME,
  `revoked_at` DATETIME,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_member_cards_card_key_hash` UNIQUE (`card_key_hash`),
  CONSTRAINT `fk_member_cards_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Cartes membres (clé QR hachée)';

-- card_prints — Impressions de cartes
CREATE TABLE IF NOT EXISTS `card_prints` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `member_id` BIGINT NOT NULL,
  `printed_by` BIGINT,
  `printed_at` DATETIME,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_card_prints_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_card_prints_printed_by` FOREIGN KEY (`printed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Impressions de cartes';

-- member_archives — Dossiers de membres archivés
CREATE TABLE IF NOT EXISTS `member_archives` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `full_name` VARCHAR(150),
  `snapshot` JSON,
  `archived_by` VARCHAR(150),
  `archived_on` DATE,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_member_archives_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_member_archives_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Dossiers de membres archivés';

-- status_requests — Demandes de changement de statut
CREATE TABLE IF NOT EXISTS `status_requests` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `full_name` VARCHAR(150),
  `request` VARCHAR(100),
  `status` VARCHAR(30),
  `requested_by` VARCHAR(150),
  `decided_at` DATETIME,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_status_requests_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_status_requests_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_status_requests_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Demandes de changement de statut';

-- member_transfers — Transferts de membres entre églises
CREATE TABLE IF NOT EXISTS `member_transfers` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `to_church_id` BIGINT,
  `member_id` BIGINT,
  `full_name` VARCHAR(150),
  `direction` VARCHAR(10),
  `status` VARCHAR(30),
  `ref` VARCHAR(40),
  `reason` TEXT,
  `transfer_date` DATE,
  `created_by` VARCHAR(150),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_member_transfers_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_member_transfers_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_member_transfers_to_church_id` FOREIGN KEY (`to_church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_member_transfers_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL,
  KEY `idx_member_transfers_church_id` (`church_id`),
  KEY `idx_member_transfers_to_church_id` (`to_church_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Transferts de membres entre églises';

-- baptisms — Baptêmes
CREATE TABLE IF NOT EXISTS `baptisms` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `full_name` VARCHAR(150) NOT NULL,
  `sex` VARCHAR(10),
  `age` INT,
  `baptism_date` DATE,
  `officiant` VARCHAR(150),
  `place` VARCHAR(150),
  `certificate_no` VARCHAR(60),
  `note` TEXT,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_baptisms_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_baptisms_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_baptisms_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL,
  KEY `idx_baptisms_church_id_baptism_date` (`church_id`, `baptism_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Baptêmes';

-- visitors — Visiteurs
CREATE TABLE IF NOT EXISTS `visitors` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `full_name` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(40),
  `address` VARCHAR(255),
  `sex` VARCHAR(10),
  `invited_by` VARCHAR(150),
  `note` TEXT,
  `first_visit_on` DATE,
  `created_by` VARCHAR(150),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_visitors_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_visitors_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Visiteurs';

-- visitor_visits — Passages des visiteurs
CREATE TABLE IF NOT EXISTS `visitor_visits` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `visitor_id` BIGINT NOT NULL,
  `visit_date` DATE NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_visitor_visits_visitor_id_visit_date` UNIQUE (`visitor_id`, `visit_date`),
  CONSTRAINT `fk_visitor_visits_visitor_id` FOREIGN KEY (`visitor_id`) REFERENCES `visitors`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Passages des visiteurs';

-- elders — Anciens d'église (anciennat)
CREATE TABLE IF NOT EXISTS `elders` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `full_name` VARCHAR(150),
  `role` VARCHAR(60),
  `start_date` DATE,
  `end_date` DATE,
  `status` VARCHAR(30),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_elders_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_elders_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_elders_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Anciens d''église (anciennat)';

-- elder_messages — Messages de l'anciennat
CREATE TABLE IF NOT EXISTS `elder_messages` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `elder_id` BIGINT,
  `from_elder` TINYINT(1) NOT NULL DEFAULT 0,
  `body` TEXT NOT NULL,
  `sent_at` DATETIME,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_elder_messages_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_elder_messages_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_elder_messages_elder_id` FOREIGN KEY (`elder_id`) REFERENCES `elders`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Messages de l''anciennat';

-- committee_members — Comité d'église
CREATE TABLE IF NOT EXISTS `committee_members` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `full_name` VARCHAR(150),
  `position` VARCHAR(100),
  `department` VARCHAR(100),
  `term_start` DATE,
  `term_end` DATE,
  `mode` VARCHAR(30),
  `renewals` INT NOT NULL DEFAULT 0,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_committee_members_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_committee_members_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_committee_members_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Comité d''église';

-- talents — Talents des membres
CREATE TABLE IF NOT EXISTS `talents` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `full_name` VARCHAR(150),
  `phone` VARCHAR(40),
  `talent` VARCHAR(150),
  `note` TEXT,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_talents_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_talents_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_talents_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Talents des membres';

-- member_notifications — Notifications aux membres
CREATE TABLE IF NOT EXISTS `member_notifications` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `member_id` BIGINT NOT NULL,
  `church_id` BIGINT,
  `source` VARCHAR(40),
  `type` VARCHAR(40),
  `title` VARCHAR(200),
  `message` TEXT,
  `detail` JSON,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_member_notifications_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_member_notifications_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE CASCADE,
  KEY `idx_member_notifications_member_id_is_read` (`member_id`, `is_read`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Notifications aux membres';

-- personal_ministries — Ministère personnel
CREATE TABLE IF NOT EXISTS `personal_ministries` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `ref` VARCHAR(40),
  `program_type` VARCHAR(60),
  `subject` VARCHAR(255),
  `content` TEXT,
  `person` VARCHAR(150),
  `program_date` DATE,
  `status` VARCHAR(30),
  `created_by` VARCHAR(150),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_personal_ministries_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_personal_ministries_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Ministère personnel';

-- pastoral_visits — Visites pastorales
CREATE TABLE IF NOT EXISTS `pastoral_visits` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `visit_date` DATE,
  `visitor` VARCHAR(150),
  `purpose` VARCHAR(255),
  `note` TEXT,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_pastoral_visits_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_pastoral_visits_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pastoral_visits_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Visites pastorales';

-- church_issues — Problèmes signalés
CREATE TABLE IF NOT EXISTS `church_issues` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `title` VARCHAR(200),
  `description` TEXT,
  `status` VARCHAR(30),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_church_issues_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_church_issues_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Problèmes signalés';

-- church_events — Événements de l'église
CREATE TABLE IF NOT EXISTS `church_events` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `event_date` DATE,
  `event_end` DATE,
  `place` VARCHAR(150),
  `description` TEXT,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_church_events_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_church_events_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  KEY `idx_church_events_church_id_event_date` (`church_id`, `event_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Événements de l''église';

-- pastor_assignments — Affectations des pasteurs
CREATE TABLE IF NOT EXISTS `pastor_assignments` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `federation_id` BIGINT,
  `structure` VARCHAR(60),
  `assignment_type` VARCHAR(40),
  `outgoing` VARCHAR(150),
  `incoming` VARCHAR(150),
  `replacement` VARCHAR(150),
  `decided_by` VARCHAR(150),
  `effective_on` DATE,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_pastor_assignments_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_pastor_assignments_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_pastor_assignments_federation_id` FOREIGN KEY (`federation_id`) REFERENCES `federations`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Affectations des pasteurs';

-- activities — Activités
CREATE TABLE IF NOT EXISTS `activities` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `department_id` BIGINT,
  `title` VARCHAR(200),
  `description` TEXT,
  `activity_date` DATE,
  `status` VARCHAR(30),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_activities_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_activities_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_activities_department_id` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Activités';

-- department_events — Événements de département
CREATE TABLE IF NOT EXISTS `department_events` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `department_id` BIGINT,
  `title` VARCHAR(200),
  `event_date` DATE,
  `place` VARCHAR(150),
  `note` TEXT,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_department_events_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_department_events_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_department_events_department_id` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Événements de département';

-- department_finance_entries — Finances des départements
CREATE TABLE IF NOT EXISTS `department_finance_entries` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `department_id` BIGINT,
  `entry_type` VARCHAR(20) NOT NULL,
  `label` VARCHAR(255),
  `responsible` VARCHAR(150),
  `amount` DECIMAL(16,2) NOT NULL DEFAULT 0,
  `currency` VARCHAR(3) NOT NULL DEFAULT 'USD',
  `entry_date` DATE,
  `status` VARCHAR(30),
  `transfer_ref` VARCHAR(60),
  `archived` TINYINT(1) NOT NULL DEFAULT 0,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_department_finance_entries_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_department_finance_entries_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_department_finance_entries_department_id` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
  CONSTRAINT `ck_department_finance_entries_1` CHECK (entry_type IN ('ENTREE','SORTIE','TRANSFERT')),
  KEY `idx_department_finance_entries_church_id_entry_date` (`church_id`, `entry_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Finances des départements';

-- ja_club_types — Types de clubs JA
CREATE TABLE IF NOT EXISTS `ja_club_types` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(40) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_ja_club_types_code` UNIQUE (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Types de clubs JA';

-- ja_clubs — Clubs Jeunesse Adventiste
CREATE TABLE IF NOT EXISTS `ja_clubs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `club_type_id` BIGINT,
  `name` VARCHAR(150) NOT NULL,
  `is_deleted` TINYINT(1) NOT NULL DEFAULT 0,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_ja_clubs_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_ja_clubs_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ja_clubs_club_type_id` FOREIGN KEY (`club_type_id`) REFERENCES `ja_club_types`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Clubs Jeunesse Adventiste';

-- ja_club_members — Membres des clubs JA
CREATE TABLE IF NOT EXISTS `ja_club_members` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `club_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `full_name` VARCHAR(150),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_ja_club_members_club_id` FOREIGN KEY (`club_id`) REFERENCES `ja_clubs`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ja_club_members_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Membres des clubs JA';

-- ja_logs — Journal de la jeunesse
CREATE TABLE IF NOT EXISTS `ja_logs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `action` VARCHAR(100),
  `detail` JSON,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_ja_logs_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Journal de la jeunesse';

-- worship_services — Cultes
CREATE TABLE IF NOT EXISTS `worship_services` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `service_date` DATE NOT NULL,
  `service_type` VARCHAR(60),
  `theme` VARCHAR(200),
  `preacher` VARCHAR(150),
  `attendance` INT,
  `note` TEXT,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_worship_services_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_worship_services_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  KEY `idx_worship_services_church_id_service_date` (`church_id`, `service_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Cultes';

-- weekly_programs — Programme de la semaine
CREATE TABLE IF NOT EXISTS `weekly_programs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `week_start` DATE,
  `day_name` VARCHAR(20),
  `time_label` VARCHAR(20),
  `activity` VARCHAR(200),
  `responsible` VARCHAR(150),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_weekly_programs_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_weekly_programs_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Programme de la semaine';

-- pastor_programs — Programme du pasteur
CREATE TABLE IF NOT EXISTS `pastor_programs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `pastor` VARCHAR(150),
  `program_date` DATE,
  `activity` VARCHAR(200),
  `note` TEXT,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_pastor_programs_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_pastor_programs_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Programme du pasteur';

-- worship_events — Gestion des cultes — événements
CREATE TABLE IF NOT EXISTS `worship_events` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `title` VARCHAR(200),
  `event_date` DATE,
  `status` VARCHAR(30),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_worship_events_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_worship_events_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Gestion des cultes — événements';

-- worship_program_items — Gestion des cultes — déroulement
CREATE TABLE IF NOT EXISTS `worship_program_items` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `event_id` BIGINT,
  `position` INT,
  `item` VARCHAR(200),
  `responsible` VARCHAR(150),
  `duration_min` INT,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_worship_program_items_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_worship_program_items_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_worship_program_items_event_id` FOREIGN KEY (`event_id`) REFERENCES `worship_events`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Gestion des cultes — déroulement';

-- worship_assignments — Gestion des cultes — responsables
CREATE TABLE IF NOT EXISTS `worship_assignments` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `event_id` BIGINT,
  `role` VARCHAR(100),
  `member_name` VARCHAR(150),
  `member_id` BIGINT,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_worship_assignments_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_worship_assignments_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_worship_assignments_event_id` FOREIGN KEY (`event_id`) REFERENCES `worship_events`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_worship_assignments_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Gestion des cultes — responsables';

-- sabbath_lessons — Leçons de l'école du sabbat
CREATE TABLE IF NOT EXISTS `sabbath_lessons` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `lesson_date` DATE,
  `title` VARCHAR(200),
  `teacher` VARCHAR(150),
  `content` TEXT,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_sabbath_lessons_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_sabbath_lessons_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Leçons de l''école du sabbat';

-- worship_music — Musique des cultes
CREATE TABLE IF NOT EXISTS `worship_music` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `event_id` BIGINT,
  `title` VARCHAR(200),
  `author` VARCHAR(150),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_worship_music_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_worship_music_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_worship_music_event_id` FOREIGN KEY (`event_id`) REFERENCES `worship_events`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Musique des cultes';

-- worship_groups — Groupes de culte
CREATE TABLE IF NOT EXISTS `worship_groups` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `name` VARCHAR(150),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_worship_groups_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_worship_groups_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Groupes de culte';

-- worship_rehearsals — Répétitions
CREATE TABLE IF NOT EXISTS `worship_rehearsals` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `rehearsal_date` DATE,
  `place` VARCHAR(150),
  `note` TEXT,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_worship_rehearsals_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_worship_rehearsals_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Répétitions';

-- church_announcements — Annonces de l'église
CREATE TABLE IF NOT EXISTS `church_announcements` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `title` VARCHAR(200),
  `body` TEXT,
  `published_on` DATE,
  `expires_on` DATE,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_church_announcements_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_church_announcements_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Annonces de l''église';

-- worship_collections — Collectes de culte
CREATE TABLE IF NOT EXISTS `worship_collections` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `event_id` BIGINT,
  `label` VARCHAR(150),
  `amount` DECIMAL(16,2),
  `currency` VARCHAR(3),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_worship_collections_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_worship_collections_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_worship_collections_event_id` FOREIGN KEY (`event_id`) REFERENCES `worship_events`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Collectes de culte';

-- worship_followups — Suivi des cultes
CREATE TABLE IF NOT EXISTS `worship_followups` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `event_id` BIGINT,
  `note` TEXT,
  `status` VARCHAR(30),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_worship_followups_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_worship_followups_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_worship_followups_event_id` FOREIGN KEY (`event_id`) REFERENCES `worship_events`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Suivi des cultes';

-- worship_logistics — Logistique des cultes
CREATE TABLE IF NOT EXISTS `worship_logistics` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `event_id` BIGINT,
  `item` VARCHAR(200),
  `quantity` INT,
  `status` VARCHAR(30),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_worship_logistics_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_worship_logistics_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_worship_logistics_event_id` FOREIGN KEY (`event_id`) REFERENCES `worship_events`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Logistique des cultes';

-- worship_attendance — Présences aux cultes
CREATE TABLE IF NOT EXISTS `worship_attendance` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `event_id` BIGINT,
  `member_id` BIGINT,
  `full_name` VARCHAR(150),
  `present` TINYINT(1) NOT NULL DEFAULT 1,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_worship_attendance_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_worship_attendance_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_worship_attendance_event_id` FOREIGN KEY (`event_id`) REFERENCES `worship_events`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_worship_attendance_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Présences aux cultes';

-- worship_templates — Modèles de déroulement
CREATE TABLE IF NOT EXISTS `worship_templates` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `name` VARCHAR(150),
  `content` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_worship_templates_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_worship_templates_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Modèles de déroulement';

-- attendance_records — Pointage de présence
CREATE TABLE IF NOT EXISTS `attendance_records` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `attendance_date` DATE,
  `status` VARCHAR(20),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_attendance_records_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_attendance_records_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_attendance_records_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Pointage de présence';

-- service_plans — Plans de service
CREATE TABLE IF NOT EXISTS `service_plans` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `plan_date` DATE,
  `title` VARCHAR(200),
  `content` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_service_plans_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_service_plans_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Plans de service';

-- church_notifications — Notifications d'église
CREATE TABLE IF NOT EXISTS `church_notifications` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `title` VARCHAR(200),
  `message` TEXT,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_church_notifications_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_church_notifications_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Notifications d''église';

-- music_plans — Plans de musique
CREATE TABLE IF NOT EXISTS `music_plans` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `plan_date` DATE,
  `content` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_music_plans_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_music_plans_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Plans de musique';

-- music_calendar — Calendrier de musique
CREATE TABLE IF NOT EXISTS `music_calendar` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `event_date` DATE,
  `title` VARCHAR(200),
  `content` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_music_calendar_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_music_calendar_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Calendrier de musique';

-- teachings — Enseignements publics
CREATE TABLE IF NOT EXISTS `teachings` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `title` VARCHAR(200) NOT NULL,
  `speaker` VARCHAR(150),
  `category` VARCHAR(40),
  `teaching_date` DATE,
  `media_url` VARCHAR(500),
  `youtube_url` VARCHAR(500),
  `file_mime` VARCHAR(100),
  `file_size` BIGINT,
  `download_allowed` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by` VARCHAR(150),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_teachings_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_teachings_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  KEY `idx_teachings_church_id_teaching_date` (`church_id`, `teaching_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Enseignements publics';

-- teaching_votes — Votes sur les enseignements
CREATE TABLE IF NOT EXISTS `teaching_votes` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `teaching_id` BIGINT NOT NULL,
  `voter` VARCHAR(150) NOT NULL,
  `vote` INT NOT NULL,
  `voted_at` DATETIME,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_teaching_votes_teaching_id_voter` UNIQUE (`teaching_id`, `voter`),
  CONSTRAINT `fk_teaching_votes_teaching_id` FOREIGN KEY (`teaching_id`) REFERENCES `teachings`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Votes sur les enseignements';

-- teaching_documents — Documents d'enseignement
CREATE TABLE IF NOT EXISTS `teaching_documents` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `teaching_id` BIGINT,
  `title` VARCHAR(200),
  `file_name` VARCHAR(255),
  `storage_path` VARCHAR(500),
  `mime` VARCHAR(100),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_teaching_documents_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_teaching_documents_teaching_id` FOREIGN KEY (`teaching_id`) REFERENCES `teachings`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Documents d''enseignement';

-- public_files — Fichiers publics
CREATE TABLE IF NOT EXISTS `public_files` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `file_name` VARCHAR(255),
  `storage_path` VARCHAR(500),
  `mime` VARCHAR(100),
  `size` BIGINT,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_public_files_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_public_files_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Fichiers publics';

-- hymn_files — Fichiers de cantiques
CREATE TABLE IF NOT EXISTS `hymn_files` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `title` VARCHAR(200),
  `storage_path` VARCHAR(500),
  `mime` VARCHAR(100),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_hymn_files_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_hymn_files_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Fichiers de cantiques';

-- finance_entries — Entrées et sorties financières
CREATE TABLE IF NOT EXISTS `finance_entries` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `entry_type` VARCHAR(20) NOT NULL,
  `category` VARCHAR(40) NOT NULL,
  `amount` DECIMAL(16,2) NOT NULL,
  `currency` CHAR(3) NOT NULL DEFAULT 'USD',
  `entry_date` DATE NOT NULL,
  `donor_id` BIGINT,
  `created_by` BIGINT,
  `label` VARCHAR(255),
  `source` VARCHAR(100),
  `status` VARCHAR(30) NOT NULL DEFAULT 'VALIDE',
  `reference` VARCHAR(40),
  `department_id` BIGINT,
  `validated_by` BIGINT,
  `validated_at` DATETIME,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_finance_entries_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_finance_entries_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_finance_entries_donor_id` FOREIGN KEY (`donor_id`) REFERENCES `members`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_finance_entries_created_by` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_finance_entries_department_id` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_finance_entries_validated_by` FOREIGN KEY (`validated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `ck_finance_entries_1` CHECK (entry_type IN ('ENTREE','SORTIE')),
  CONSTRAINT `ck_finance_entries_2` CHECK (amount >= 0),
  KEY `idx_finance_entries_church_id_entry_date` (`church_id`, `entry_date`),
  KEY `idx_finance_entries_entry_type` (`entry_type`),
  KEY `idx_finance_entries_donor_id` (`donor_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Entrées et sorties financières';

-- finance_accounts — Comptes / soldes par monnaie
CREATE TABLE IF NOT EXISTS `finance_accounts` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `currency` VARCHAR(3) NOT NULL,
  `label` VARCHAR(100),
  `balance` DECIMAL(16,2) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_finance_accounts_church_id_currency` UNIQUE (`church_id`, `currency`),
  CONSTRAINT `fk_finance_accounts_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Comptes / soldes par monnaie';

-- finance_transfers — Transferts financiers
CREATE TABLE IF NOT EXISTS `finance_transfers` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `direction` VARCHAR(10),
  `amount` DECIMAL(16,2),
  `currency` VARCHAR(3),
  `label` VARCHAR(255),
  `ref` VARCHAR(40),
  `status` VARCHAR(30),
  `is_final` TINYINT(1) NOT NULL DEFAULT 0,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_finance_transfers_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_finance_transfers_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_finance_transfers_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Transferts financiers';

-- budgets — Budgets
CREATE TABLE IF NOT EXISTS `budgets` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `budget_year` INT NOT NULL,
  `category` VARCHAR(60) NOT NULL,
  `planned_amount` DECIMAL(16,2) NOT NULL DEFAULT 0,
  `currency` VARCHAR(3) NOT NULL DEFAULT 'USD',
  `note` TEXT,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_budgets_church_id_budget_year_category_currency` UNIQUE (`church_id`, `budget_year`, `category`, `currency`),
  CONSTRAINT `uq_budgets_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_budgets_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Budgets';

-- church_needs — Besoins / demandes de financement
CREATE TABLE IF NOT EXISTS `church_needs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `description` TEXT,
  `estimated_cost` DECIMAL(16,2),
  `currency` VARCHAR(3),
  `priority` VARCHAR(20),
  `status` VARCHAR(30),
  `requested_by` VARCHAR(150),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_church_needs_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_church_needs_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Besoins / demandes de financement';

-- fiscal_closings — Clôtures annuelles
CREATE TABLE IF NOT EXISTS `fiscal_closings` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `fiscal_year` INT NOT NULL,
  `closed_on` DATE,
  `closed_by` VARCHAR(150),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_fiscal_closings_church_id_fiscal_year` UNIQUE (`church_id`, `fiscal_year`),
  CONSTRAINT `uq_fiscal_closings_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_fiscal_closings_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Clôtures annuelles';

-- finance_locks — Verrous de périodes financières
CREATE TABLE IF NOT EXISTS `finance_locks` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `period` VARCHAR(20) NOT NULL,
  `locked_by` VARCHAR(150),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_finance_locks_church_id_period` UNIQUE (`church_id`, `period`),
  CONSTRAINT `uq_finance_locks_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_finance_locks_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Verrous de périodes financières';

-- treasury_archives — Archives de trésorerie
CREATE TABLE IF NOT EXISTS `treasury_archives` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `record_type` VARCHAR(40),
  `ref_transfer` VARCHAR(60),
  `asset_id` BIGINT,
  `name` VARCHAR(150),
  `responsible` VARCHAR(150),
  `pastor` VARCHAR(150),
  `federation` VARCHAR(100),
  `pieces_count` INT,
  `record_date` DATE,
  `snapshot` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_treasury_archives_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_treasury_archives_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Archives de trésorerie';

-- clergy_services — Rémunération du clergé — services
CREATE TABLE IF NOT EXISTS `clergy_services` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `federation_id` BIGINT,
  `name` VARCHAR(150) NOT NULL,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_clergy_services_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_clergy_services_federation_id` FOREIGN KEY (`federation_id`) REFERENCES `federations`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Rémunération du clergé — services';

-- clergy_grades — Rémunération du clergé — grades
CREATE TABLE IF NOT EXISTS `clergy_grades` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `base_amount` DECIMAL(16,2),
  `currency` VARCHAR(3),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_clergy_grades_legacy` UNIQUE (`legacy_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Rémunération du clergé — grades';

-- clergy_members — Rémunération du clergé — personnel
CREATE TABLE IF NOT EXISTS `clergy_members` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `service_id` BIGINT,
  `grade_id` BIGINT,
  `full_name` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(40),
  `status` VARCHAR(30),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_clergy_members_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_clergy_members_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_clergy_members_service_id` FOREIGN KEY (`service_id`) REFERENCES `clergy_services`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_clergy_members_grade_id` FOREIGN KEY (`grade_id`) REFERENCES `clergy_grades`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Rémunération du clergé — personnel';

-- clergy_pay_cycles — Rémunération du clergé — cycles
CREATE TABLE IF NOT EXISTS `clergy_pay_cycles` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `federation_id` BIGINT,
  `period` VARCHAR(20) NOT NULL,
  `status` VARCHAR(30),
  `closed_at` DATETIME,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_clergy_pay_cycles_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_clergy_pay_cycles_federation_id` FOREIGN KEY (`federation_id`) REFERENCES `federations`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Rémunération du clergé — cycles';

-- clergy_advances — Avances sur salaire
CREATE TABLE IF NOT EXISTS `clergy_advances` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `member_id` BIGINT,
  `ref` VARCHAR(40),
  `full_name` VARCHAR(150),
  `amount` DECIMAL(16,2) NOT NULL,
  `currency` VARCHAR(3),
  `installments` INT,
  `monthly_amount` DECIMAL(16,2),
  `start_on` DATE,
  `reason` VARCHAR(255),
  `status` VARCHAR(30),
  `remaining` DECIMAL(16,2),
  `created_by` VARCHAR(150),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_clergy_advances_ref` UNIQUE (`ref`),
  CONSTRAINT `uq_clergy_advances_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_clergy_advances_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_clergy_advances_member_id` FOREIGN KEY (`member_id`) REFERENCES `clergy_members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Avances sur salaire';

-- clergy_advance_repayments — Remboursements d'avances
CREATE TABLE IF NOT EXISTS `clergy_advance_repayments` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `advance_id` BIGINT NOT NULL,
  `amount` DECIMAL(16,2) NOT NULL,
  `paid_on` DATE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_clergy_advance_repayments_advance_id` FOREIGN KEY (`advance_id`) REFERENCES `clergy_advances`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Remboursements d''avances';

-- clergy_documents — Documents de rémunération
CREATE TABLE IF NOT EXISTS `clergy_documents` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `name` VARCHAR(200),
  `kind` VARCHAR(60),
  `storage_path` VARCHAR(500),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_clergy_documents_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_clergy_documents_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Documents de rémunération';

-- reports — Rapports (église → fédération → union)
CREATE TABLE IF NOT EXISTS `reports` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `scope` VARCHAR(20) NOT NULL,
  `scope_id` BIGINT NOT NULL,
  `period_type` VARCHAR(20) NOT NULL,
  `period_start` DATE NOT NULL,
  `period_end` DATE NOT NULL,
  `report_type` VARCHAR(40) NOT NULL,
  `author_id` BIGINT NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'BROUILLON',
  `content_json` JSON,
  `pdf_url` TEXT,
  `submitted_at` DATETIME,
  `validated_at` DATETIME,
  `validated_by` BIGINT,
  `rejection_reason` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_reports_author_id` FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_reports_validated_by` FOREIGN KEY (`validated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `ck_reports_1` CHECK (status IN ('BROUILLON','SOUMIS','VALIDE','REJETE')),
  KEY `idx_reports_scope_scope_id` (`scope`, `scope_id`),
  KEY `idx_reports_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Rapports (église → fédération → union)';

-- report_validations — Validations de rapports
CREATE TABLE IF NOT EXISTS `report_validations` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `report_id` BIGINT NOT NULL,
  `validator_id` BIGINT NOT NULL,
  `action` VARCHAR(20) NOT NULL,
  `comment` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_report_validations_report_id` FOREIGN KEY (`report_id`) REFERENCES `reports`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_report_validations_validator_id` FOREIGN KEY (`validator_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Validations de rapports';

-- report_kpis — Indicateurs de rapport
CREATE TABLE IF NOT EXISTS `report_kpis` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `report_id` BIGINT NOT NULL,
  `kpi_code` VARCHAR(60) NOT NULL,
  `value` DECIMAL(16,2),
  `previous_value` DECIMAL(16,2),
  `variation_pct` DECIMAL(16,2),
  `meta_json` JSON,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_report_kpis_report_id` FOREIGN KEY (`report_id`) REFERENCES `reports`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Indicateurs de rapport';

-- assets — Biens de l'église
CREATE TABLE IF NOT EXISTS `assets` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `asset_type` VARCHAR(60),
  `deacon` VARCHAR(150),
  `condition` VARCHAR(30),
  `notes` TEXT,
  `amount` DECIMAL(16,2),
  `asset_date` DATE,
  `federation` VARCHAR(100),
  `step` VARCHAR(30),
  `status` VARCHAR(30),
  `is_archived` TINYINT(1) NOT NULL DEFAULT 0,
  `signature_data` TEXT,
  `registered_by` VARCHAR(150),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_assets_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_assets_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  KEY `idx_assets_church_id` (`church_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Biens de l''église';

-- asset_operations — Opérations sur les biens
CREATE TABLE IF NOT EXISTS `asset_operations` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `asset_id` BIGINT NOT NULL,
  `op_type` VARCHAR(60),
  `amount` DECIMAL(16,2),
  `note` TEXT,
  `performed_by` VARCHAR(150),
  `performed_at` DATETIME,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_asset_operations_asset_id` FOREIGN KEY (`asset_id`) REFERENCES `assets`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Opérations sur les biens';

-- asset_files — Pièces jointes des biens
CREATE TABLE IF NOT EXISTS `asset_files` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `asset_id` BIGINT NOT NULL,
  `file_name` VARCHAR(255),
  `mime` VARCHAR(100),
  `size` BIGINT,
  `storage_path` VARCHAR(500),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_asset_files_asset_id` FOREIGN KEY (`asset_id`) REFERENCES `assets`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Pièces jointes des biens';

-- asset_history — Historique des biens
CREATE TABLE IF NOT EXISTS `asset_history` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `asset_id` BIGINT NOT NULL,
  `action` VARCHAR(100),
  `actor` VARCHAR(150),
  `detail` JSON,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_asset_history_asset_id` FOREIGN KEY (`asset_id`) REFERENCES `assets`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Historique des biens';

-- asset_archives — Biens archivés
CREATE TABLE IF NOT EXISTS `asset_archives` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `asset_id` BIGINT,
  `church_id` BIGINT,
  `snapshot` JSON,
  `archived_by` VARCHAR(150),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_asset_archives_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_asset_archives_asset_id` FOREIGN KEY (`asset_id`) REFERENCES `assets`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Biens archivés';

-- documents — Documents du secrétariat
CREATE TABLE IF NOT EXISTS `documents` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `ref` VARCHAR(40),
  `doc_type` VARCHAR(80),
  `direction` VARCHAR(20),
  `subject` VARCHAR(255),
  `content` TEXT,
  `department` VARCHAR(150),
  `status` VARCHAR(30),
  `secretary` VARCHAR(150),
  `created_by` VARCHAR(150),
  `doc_date` DATE,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_documents_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_documents_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  KEY `idx_documents_church_id` (`church_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Documents du secrétariat';

-- document_attachments — Pièces jointes des documents
CREATE TABLE IF NOT EXISTS `document_attachments` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `document_id` BIGINT NOT NULL,
  `file_name` VARCHAR(255),
  `mime` VARCHAR(100),
  `size` BIGINT,
  `storage_path` VARCHAR(500),
  `sha256` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_document_attachments_document_id` FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Pièces jointes des documents';

-- correspondences — Correspondance entre églises / fédérations
CREATE TABLE IF NOT EXISTS `correspondences` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `from_church` VARCHAR(150) NOT NULL,
  `to_church` VARCHAR(150) NOT NULL,
  `church_id` BIGINT,
  `ref` VARCHAR(40),
  `corr_type` VARCHAR(80),
  `subject` VARCHAR(255),
  `content` TEXT,
  `member_snapshot` JSON,
  `status` VARCHAR(30),
  `sent_on` DATE,
  `created_by` VARCHAR(150),
  `treated_by` VARCHAR(150),
  `treated_on` DATE,
  `is_important` TINYINT(1) NOT NULL DEFAULT 0,
  `approval_required` TINYINT(1) NOT NULL DEFAULT 0,
  `mode` VARCHAR(30),
  `document_id` BIGINT,
  `trace` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_correspondences_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_correspondences_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_correspondences_document_id` FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON DELETE SET NULL,
  KEY `idx_correspondences_church_id` (`church_id`),
  KEY `idx_correspondences_to_church` (`to_church`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Correspondance entre églises / fédérations';

-- correspondence_attachments — Pièces jointes de la correspondance
CREATE TABLE IF NOT EXISTS `correspondence_attachments` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `correspondence_id` BIGINT NOT NULL,
  `file_name` VARCHAR(255),
  `mime` VARCHAR(100),
  `size` BIGINT,
  `storage_path` VARCHAR(500),
  `sha256` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_correspondence_attachments_correspondence_id` FOREIGN KEY (`correspondence_id`) REFERENCES `correspondences`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Pièces jointes de la correspondance';

-- contact_messages — Messages de contact / secrétariat
CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `person` VARCHAR(150),
  `author` VARCHAR(150),
  `subject` VARCHAR(255),
  `body` TEXT,
  `thread_id` VARCHAR(64),
  `recipient` VARCHAR(150),
  `reply_to` VARCHAR(64),
  `is_public` TINYINT(1) NOT NULL DEFAULT 0,
  `fed_audit` TINYINT(1) NOT NULL DEFAULT 0,
  `read_by` JSON,
  `sent_at` DATETIME,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_contact_messages_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_contact_messages_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL,
  KEY `idx_contact_messages_church_id` (`church_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Messages de contact / secrétariat';

-- courrier_directions — Courrier — directions
CREATE TABLE IF NOT EXISTS `courrier_directions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `nom` VARCHAR(150) NOT NULL,
  `code` VARCHAR(40),
  `description` TEXT,
  `directeur_principal_id` BIGINT,
  `statut` VARCHAR(20) NOT NULL DEFAULT 'ACTIF',
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_directions_code` UNIQUE (`code`),
  CONSTRAINT `uq_courrier_directions_legacy` UNIQUE (`legacy_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — directions';

-- courrier_directeurs — Courrier — directeurs
CREATE TABLE IF NOT EXISTS `courrier_directeurs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT,
  `direction_id` BIGINT,
  `nom` VARCHAR(150) NOT NULL,
  `matricule` VARCHAR(60),
  `fonction` VARCHAR(100),
  `telephone` VARCHAR(40),
  `email` VARCHAR(150),
  `statut` VARCHAR(20) NOT NULL DEFAULT 'ACTIF',
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_directeurs_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_courrier_directeurs_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_courrier_directeurs_direction_id` FOREIGN KEY (`direction_id`) REFERENCES `courrier_directions`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — directeurs';

-- courrier_secretaires — Courrier — secrétaires
CREATE TABLE IF NOT EXISTS `courrier_secretaires` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT,
  `directeur_id` BIGINT,
  `direction_id` BIGINT,
  `nom` VARCHAR(150) NOT NULL,
  `secretariat_principal` TINYINT(1) NOT NULL DEFAULT 0,
  `statut` VARCHAR(20) NOT NULL DEFAULT 'ACTIF',
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_secretaires_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_courrier_secretaires_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_courrier_secretaires_directeur_id` FOREIGN KEY (`directeur_id`) REFERENCES `courrier_directeurs`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_courrier_secretaires_direction_id` FOREIGN KEY (`direction_id`) REFERENCES `courrier_directions`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — secrétaires';

-- courriers — Courrier — courriers enregistrés
CREATE TABLE IF NOT EXISTS `courriers` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `eglise` VARCHAR(150),
  `church_id` BIGINT,
  `reference` VARCHAR(40) NOT NULL,
  `numero_officiel` VARCHAR(80),
  `type_courrier` VARCHAR(80),
  `sous_type` VARCHAR(80),
  `objet` VARCHAR(255) NOT NULL,
  `description` TEXT,
  `expediteur_nom` VARCHAR(150),
  `expediteur_organisation` VARCHAR(150),
  `expediteur_email` VARCHAR(150),
  `expediteur_telephone` VARCHAR(40),
  `destinataire_nom` VARCHAR(150),
  `destinataire_organisation` VARCHAR(150),
  `date_document` DATE,
  `date_reception` DATE,
  `date_limite` DATE,
  `priorite` VARCHAR(20),
  `confidentialite` VARCHAR(20),
  `direction_destinataire_id` BIGINT,
  `directeur_destinataire_id` BIGINT,
  `secretaire_destinataire_id` BIGINT,
  `statut` VARCHAR(30) NOT NULL DEFAULT 'ENREGISTRE',
  `cree_par` BIGINT,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courriers_reference` UNIQUE (`reference`),
  CONSTRAINT `uq_courriers_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_courriers_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_courriers_direction_destinataire_id` FOREIGN KEY (`direction_destinataire_id`) REFERENCES `courrier_directions`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_courriers_directeur_destinataire_id` FOREIGN KEY (`directeur_destinataire_id`) REFERENCES `courrier_directeurs`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_courriers_secretaire_destinataire_id` FOREIGN KEY (`secretaire_destinataire_id`) REFERENCES `courrier_secretaires`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_courriers_cree_par` FOREIGN KEY (`cree_par`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `ck_courriers_1` CHECK (statut IN ('BROUILLON','ENREGISTRE','TRANSMIS','RECU','LU','INSTRUCTION_DONNEE','EN_PREPARATION','REPONSE_SOUMISE','A_VALIDER','CORRECTION_DEMANDEE','EN_CORRECTION','REPONSE_RESOUMISE','VALIDE','REFUSE','PRET_A_ENVOYER','ENVOYE','ACCUSÉ_RECEPTION','EN_REPRESENTATION','REPRESENTATION_ACCEPTEE','REPRESENTATION_REFUSEE','REPRESENTATION_TERMINEE','ARCHIVE','CLOTURE')),
  KEY `idx_courriers_statut` (`statut`),
  KEY `idx_courriers_church_id` (`church_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — courriers enregistrés';

-- courrier_circuits — Courrier — circuit de traitement
CREATE TABLE IF NOT EXISTS `courrier_circuits` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `courrier_id` BIGINT NOT NULL,
  `numero_etape` INT,
  `type_acteur` VARCHAR(30),
  `acteur_id` BIGINT,
  `action_attendue` VARCHAR(200),
  `statut` VARCHAR(30),
  `date_entree` DATETIME,
  `date_traitement` DATETIME,
  `date_limite` DATETIME,
  `commentaire` TEXT,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_circuits_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_courrier_circuits_courrier_id` FOREIGN KEY (`courrier_id`) REFERENCES `courriers`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — circuit de traitement';

-- courrier_instructions — Courrier — instructions
CREATE TABLE IF NOT EXISTS `courrier_instructions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `courrier_id` BIGINT NOT NULL,
  `directeur_id` BIGINT,
  `secretaire_id` BIGINT,
  `instruction` TEXT,
  `priorite` VARCHAR(20),
  `obligatoire` TINYINT(1) NOT NULL DEFAULT 1,
  `date_instruction` DATETIME,
  `statut` VARCHAR(30),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_instructions_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_courrier_instructions_courrier_id` FOREIGN KEY (`courrier_id`) REFERENCES `courriers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_courrier_instructions_directeur_id` FOREIGN KEY (`directeur_id`) REFERENCES `courrier_directeurs`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_courrier_instructions_secretaire_id` FOREIGN KEY (`secretaire_id`) REFERENCES `courrier_secretaires`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — instructions';

-- courrier_reponses — Courrier — réponses
CREATE TABLE IF NOT EXISTS `courrier_reponses` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `courrier_id` BIGINT NOT NULL,
  `auteur_id` BIGINT,
  `version` INT,
  `contenu` TEXT,
  `fichier` VARCHAR(500),
  `statut` VARCHAR(30),
  `date_soumission` DATETIME,
  `date_validation` DATETIME,
  `valide_par` BIGINT,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_reponses_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_courrier_reponses_courrier_id` FOREIGN KEY (`courrier_id`) REFERENCES `courriers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_courrier_reponses_auteur_id` FOREIGN KEY (`auteur_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_courrier_reponses_valide_par` FOREIGN KEY (`valide_par`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — réponses';

-- courrier_corrections — Courrier — corrections demandées
CREATE TABLE IF NOT EXISTS `courrier_corrections` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `courrier_id` BIGINT NOT NULL,
  `reponse_id` BIGINT,
  `directeur_id` BIGINT,
  `secretaire_id` BIGINT,
  `commentaire` TEXT,
  `zone_concernee` VARCHAR(100),
  `statut` VARCHAR(30),
  `date_demande` DATETIME,
  `date_correction` DATETIME,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_corrections_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_courrier_corrections_courrier_id` FOREIGN KEY (`courrier_id`) REFERENCES `courriers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_courrier_corrections_reponse_id` FOREIGN KEY (`reponse_id`) REFERENCES `courrier_reponses`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_courrier_corrections_directeur_id` FOREIGN KEY (`directeur_id`) REFERENCES `courrier_directeurs`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_courrier_corrections_secretaire_id` FOREIGN KEY (`secretaire_id`) REFERENCES `courrier_secretaires`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — corrections demandées';

-- courrier_transferts — Courrier — transferts
CREATE TABLE IF NOT EXISTS `courrier_transferts` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `courrier_id` BIGINT NOT NULL,
  `de_directeur_id` BIGINT,
  `vers_directeur_id` BIGINT,
  `motif` TEXT,
  `statut` VARCHAR(30),
  `date_transfert` DATETIME,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_transferts_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_courrier_transferts_courrier_id` FOREIGN KEY (`courrier_id`) REFERENCES `courriers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_courrier_transferts_de_directeur_id` FOREIGN KEY (`de_directeur_id`) REFERENCES `courrier_directeurs`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_courrier_transferts_vers_directeur_id` FOREIGN KEY (`vers_directeur_id`) REFERENCES `courrier_directeurs`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — transferts';

-- courrier_pieces_jointes — Courrier — pièces jointes
CREATE TABLE IF NOT EXISTS `courrier_pieces_jointes` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `courrier_id` BIGINT NOT NULL,
  `reponse_id` BIGINT,
  `nom_fichier` VARCHAR(255),
  `type_fichier` VARCHAR(100),
  `taille` BIGINT,
  `chemin` VARCHAR(500),
  `sha256` VARCHAR(64),
  `ajoute_par` BIGINT,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_pieces_jointes_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_courrier_pieces_jointes_courrier_id` FOREIGN KEY (`courrier_id`) REFERENCES `courriers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_courrier_pieces_jointes_reponse_id` FOREIGN KEY (`reponse_id`) REFERENCES `courrier_reponses`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_courrier_pieces_jointes_ajoute_par` FOREIGN KEY (`ajoute_par`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — pièces jointes';

-- courrier_validations — Courrier — validations
CREATE TABLE IF NOT EXISTS `courrier_validations` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `courrier_id` BIGINT NOT NULL,
  `reponse_id` BIGINT,
  `directeur_id` BIGINT,
  `decision` VARCHAR(30),
  `commentaire` TEXT,
  `signature` TEXT,
  `date_validation` DATETIME,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_validations_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_courrier_validations_courrier_id` FOREIGN KEY (`courrier_id`) REFERENCES `courriers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_courrier_validations_reponse_id` FOREIGN KEY (`reponse_id`) REFERENCES `courrier_reponses`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_courrier_validations_directeur_id` FOREIGN KEY (`directeur_id`) REFERENCES `courrier_directeurs`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — validations';

-- courrier_envois — Courrier — envois
CREATE TABLE IF NOT EXISTS `courrier_envois` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `courrier_id` BIGINT NOT NULL,
  `destinataire` VARCHAR(150),
  `adresse` VARCHAR(255),
  `mode_envoi` VARCHAR(60),
  `envoye_par` BIGINT,
  `date_envoi` DATETIME,
  `preuve_envoi` VARCHAR(500),
  `commentaire` TEXT,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_envois_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_courrier_envois_courrier_id` FOREIGN KEY (`courrier_id`) REFERENCES `courriers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_courrier_envois_envoye_par` FOREIGN KEY (`envoye_par`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — envois';

-- courrier_representations — Courrier — représentations
CREATE TABLE IF NOT EXISTS `courrier_representations` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `courrier_id` BIGINT NOT NULL,
  `directeur_responsable_id` BIGINT,
  `directeur_representant_id` BIGINT,
  `mission` TEXT,
  `date_demande` DATETIME,
  `date_acceptation` DATETIME,
  `date_depart` DATETIME,
  `date_retour` DATETIME,
  `statut` VARCHAR(30),
  `compte_rendu` TEXT,
  `piece_justificative` VARCHAR(500),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_representations_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_courrier_representations_courrier_id` FOREIGN KEY (`courrier_id`) REFERENCES `courriers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_courrier_representations_directeur_responsable_id` FOREIGN KEY (`directeur_responsable_id`) REFERENCES `courrier_directeurs`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_courrier_representations_directeur_representant_id` FOREIGN KEY (`directeur_representant_id`) REFERENCES `courrier_directeurs`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — représentations';

-- courrier_archives — Courrier — archives
CREATE TABLE IF NOT EXISTS `courrier_archives` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `courrier_id` BIGINT NOT NULL,
  `reference_archive` VARCHAR(60),
  `emplacement` VARCHAR(150),
  `date_archivage` DATETIME,
  `archive_par` BIGINT,
  `copie_originale` TINYINT(1) NOT NULL DEFAULT 1,
  `observation` TEXT,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_archives_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_courrier_archives_courrier_id` FOREIGN KEY (`courrier_id`) REFERENCES `courriers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_courrier_archives_archive_par` FOREIGN KEY (`archive_par`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — archives';

-- courrier_historique — Courrier — historique
CREATE TABLE IF NOT EXISTS `courrier_historique` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `courrier_id` BIGINT NOT NULL,
  `user_id` BIGINT,
  `action` VARCHAR(60),
  `ancien_statut` VARCHAR(30),
  `nouveau_statut` VARCHAR(30),
  `description` TEXT,
  `adresse_ip` VARCHAR(45),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_historique_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_courrier_historique_courrier_id` FOREIGN KEY (`courrier_id`) REFERENCES `courriers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_courrier_historique_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — historique';

-- courrier_notifications — Courrier — notifications
CREATE TABLE IF NOT EXISTS `courrier_notifications` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `courrier_id` BIGINT NOT NULL,
  `user_id` BIGINT,
  `titre` VARCHAR(200),
  `message` TEXT,
  `lu` TINYINT(1) NOT NULL DEFAULT 0,
  `date_lecture` DATETIME,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_courrier_notifications_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_courrier_notifications_courrier_id` FOREIGN KEY (`courrier_id`) REFERENCES `courriers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_courrier_notifications_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier — notifications';

-- mails — Courrier (ancien modèle)
CREATE TABLE IF NOT EXISTS `mails` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `reference` VARCHAR(30) NOT NULL,
  `sender` VARCHAR(150) NOT NULL,
  `subject` VARCHAR(200) NOT NULL,
  `mail_type` VARCHAR(40),
  `direction_id` BIGINT,
  `received_by` BIGINT NOT NULL,
  `assigned_to` BIGINT,
  `forwarded_to` BIGINT,
  `status` VARCHAR(20) NOT NULL DEFAULT 'RECU',
  `received_at` DATETIME,
  `oriented_at` DATETIME,
  `treated_at` DATETIME,
  `archived_at` DATETIME,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_mails_reference` UNIQUE (`reference`),
  CONSTRAINT `fk_mails_direction_id` FOREIGN KEY (`direction_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mails_received_by` FOREIGN KEY (`received_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_mails_assigned_to` FOREIGN KEY (`assigned_to`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mails_forwarded_to` FOREIGN KEY (`forwarded_to`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `ck_mails_1` CHECK (status IN ('RECU','ORIENTE','TRAITE','ARCHIVE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Courrier (ancien modèle)';

-- mail_tracking — Suivi de l'ancien courrier
CREATE TABLE IF NOT EXISTS `mail_tracking` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `mail_id` BIGINT NOT NULL,
  `actor_id` BIGINT NOT NULL,
  `action` VARCHAR(40) NOT NULL,
  `comment` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_mail_tracking_mail_id` FOREIGN KEY (`mail_id`) REFERENCES `mails`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mail_tracking_actor_id` FOREIGN KEY (`actor_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Suivi de l''ancien courrier';

-- chat_messages — Discussions entre utilisateurs / membres
CREATE TABLE IF NOT EXISTS `chat_messages` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `sender_ref` VARCHAR(64),
  `recipient_ref` VARCHAR(64),
  `body` TEXT,
  `voice_path` VARCHAR(500),
  `read_at` DATETIME,
  `delivered_at` DATETIME,
  `sent_by` VARCHAR(150),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_chat_messages_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_chat_messages_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL,
  KEY `idx_chat_messages_church_id` (`church_id`),
  KEY `idx_chat_messages_sender_ref` (`sender_ref`),
  KEY `idx_chat_messages_recipient_ref` (`recipient_ref`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Discussions entre utilisateurs / membres';

-- private_chats — Discussions privées
CREATE TABLE IF NOT EXISTS `private_chats` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `sender_ref` VARCHAR(64),
  `recipient_ref` VARCHAR(64),
  `body` TEXT,
  `read_by` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_private_chats_legacy` UNIQUE (`legacy_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Discussions privées';

-- private_groups — Groupes privés
CREATE TABLE IF NOT EXISTS `private_groups` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(150),
  `members` JSON,
  `created_by` VARCHAR(150),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_private_groups_legacy` UNIQUE (`legacy_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Groupes privés';

-- private_group_messages — Messages de groupes privés
CREATE TABLE IF NOT EXISTS `private_group_messages` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `group_id` BIGINT NOT NULL,
  `sender_ref` VARCHAR(64),
  `body` TEXT,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_private_group_messages_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_private_group_messages_group_id` FOREIGN KEY (`group_id`) REFERENCES `private_groups`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Messages de groupes privés';

-- church_groups — Groupes de discussion d'église
CREATE TABLE IF NOT EXISTS `church_groups` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `admins` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_church_groups_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_church_groups_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Groupes de discussion d''église';

-- church_group_messages — Messages des groupes d'église
CREATE TABLE IF NOT EXISTS `church_group_messages` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `group_id` BIGINT,
  `church_id` BIGINT,
  `sender` VARCHAR(150),
  `body` TEXT,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_church_group_messages_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_church_group_messages_group_id` FOREIGN KEY (`group_id`) REFERENCES `church_groups`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_church_group_messages_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Messages des groupes d''église';

-- call_logs — Appels audio / vidéo
CREATE TABLE IF NOT EXISTS `call_logs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `caller_ref` VARCHAR(64),
  `callee_ref` VARCHAR(64),
  `call_type` VARCHAR(20),
  `status` VARCHAR(20),
  `started_at` DATETIME,
  `ended_at` DATETIME,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_call_logs_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_call_logs_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Appels audio / vidéo';

-- pastor_messages — Messages pastoraux
CREATE TABLE IF NOT EXISTS `pastor_messages` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `sender` VARCHAR(150),
  `body` TEXT,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_pastor_messages_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_pastor_messages_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Messages pastoraux';

-- member_peers — Contacts entre membres
CREATE TABLE IF NOT EXISTS `member_peers` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `member_id` BIGINT,
  `peer_member_id` BIGINT,
  `status` VARCHAR(20),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_member_peers_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_member_peers_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_member_peers_peer_member_id` FOREIGN KEY (`peer_member_id`) REFERENCES `members`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Contacts entre membres';

-- federation_accounts — Responsables de fédération (comptes)
CREATE TABLE IF NOT EXISTS `federation_accounts` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `federation_id` BIGINT,
  `fed_code` VARCHAR(20),
  `full_name` VARCHAR(150) NOT NULL,
  `login` VARCHAR(80),
  `password_hash` TEXT,
  `fed_role` VARCHAR(60),
  `position` VARCHAR(100),
  `fed_department` VARCHAR(100),
  `user_id` BIGINT,
  `direction_id` BIGINT,
  `matricule` VARCHAR(60),
  `function_title` VARCHAR(100),
  `phone` VARCHAR(40),
  `email` VARCHAR(150),
  `status` VARCHAR(20),
  `is_blocked` TINYINT(1) NOT NULL DEFAULT 0,
  `face_required` TINYINT(1) NOT NULL DEFAULT 0,
  `tasks` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_federation_accounts_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_federation_accounts_federation_id` FOREIGN KEY (`federation_id`) REFERENCES `federations`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_federation_accounts_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  KEY `idx_federation_accounts_federation_id` (`federation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Responsables de fédération (comptes)';

-- federation_chat — Discussions des fédérations
CREATE TABLE IF NOT EXISTS `federation_chat` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `from_fed` VARCHAR(64),
  `to_fed` VARCHAR(64),
  `from_account_id` BIGINT,
  `to_account_id` BIGINT,
  `topic` VARCHAR(200),
  `body` TEXT,
  `read_at` DATETIME,
  `delivered_at` DATETIME,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_federation_chat_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_federation_chat_from_account_id` FOREIGN KEY (`from_account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_federation_chat_to_account_id` FOREIGN KEY (`to_account_id`) REFERENCES `federation_accounts`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Discussions des fédérations';

-- federation_groups — Groupes inter-fédérations
CREATE TABLE IF NOT EXISTS `federation_groups` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(150) NOT NULL,
  `feds` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_federation_groups_legacy` UNIQUE (`legacy_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Groupes inter-fédérations';

-- federation_group_messages — Messages des groupes inter-fédérations
CREATE TABLE IF NOT EXISTS `federation_group_messages` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `group_id` BIGINT NOT NULL,
  `federation_code` VARCHAR(20),
  `sender` VARCHAR(150),
  `body` TEXT,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_federation_group_messages_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_federation_group_messages_group_id` FOREIGN KEY (`group_id`) REFERENCES `federation_groups`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Messages des groupes inter-fédérations';

-- federation_announcements — Annonces de fédération
CREATE TABLE IF NOT EXISTS `federation_announcements` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `federation_code` VARCHAR(20),
  `announcement_type` VARCHAR(40),
  `title` VARCHAR(200),
  `body` TEXT,
  `ends_on` DATE,
  `audience` JSON,
  `created_by` VARCHAR(150),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_federation_announcements_legacy` UNIQUE (`legacy_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Annonces de fédération';

-- federation_plans — Plans de fédération
CREATE TABLE IF NOT EXISTS `federation_plans` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `federation_id` BIGINT,
  `department` VARCHAR(100),
  `content` JSON,
  `created_by` VARCHAR(150),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_federation_plans_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_federation_plans_federation_id` FOREIGN KEY (`federation_id`) REFERENCES `federations`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Plans de fédération';

-- federation_audits — Audits de fédération
CREATE TABLE IF NOT EXISTS `federation_audits` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `federation_id` BIGINT,
  `church_id` BIGINT,
  `level` VARCHAR(20),
  `structure` VARCHAR(100),
  `union_name` VARCHAR(100),
  `position` VARCHAR(100),
  `audit_date` DATE,
  `content` JSON,
  `created_by` VARCHAR(150),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_federation_audits_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_federation_audits_federation_id` FOREIGN KEY (`federation_id`) REFERENCES `federations`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_federation_audits_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Audits de fédération';

-- church_offline_requests — Églises hors ligne
CREATE TABLE IF NOT EXISTS `church_offline_requests` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `reason` VARCHAR(255),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_church_offline_requests_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_church_offline_requests_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Églises hors ligne';

-- sabbath_classes — École du sabbat — classes
CREATE TABLE IF NOT EXISTS `sabbath_classes` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `name` VARCHAR(150),
  `section_id` VARCHAR(64),
  `member_ids` JSON,
  `amount_usd` DECIMAL(16,2),
  `amount_cdf` DECIMAL(16,2),
  `class_date` DATE,
  `remarks` TEXT,
  `created_by` VARCHAR(150),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_sabbath_classes_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_sabbath_classes_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='École du sabbat — classes';

-- sabbath_contributions — École du sabbat — contributions
CREATE TABLE IF NOT EXISTS `sabbath_contributions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `amount` DECIMAL(16,2),
  `currency` VARCHAR(3),
  `contribution_date` DATE,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_sabbath_contributions_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_sabbath_contributions_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sabbath_contributions_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='École du sabbat — contributions';

-- sabbath_visitors — École du sabbat — visiteurs
CREATE TABLE IF NOT EXISTS `sabbath_visitors` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `full_name` VARCHAR(150),
  `visit_date` DATE,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_sabbath_visitors_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_sabbath_visitors_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='École du sabbat — visiteurs';

-- sabbath_class_reports — École du sabbat — rapports de classes
CREATE TABLE IF NOT EXISTS `sabbath_class_reports` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `class_id` BIGINT,
  `report_date` DATE,
  `content` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_sabbath_class_reports_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_sabbath_class_reports_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sabbath_class_reports_class_id` FOREIGN KEY (`class_id`) REFERENCES `sabbath_classes`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='École du sabbat — rapports de classes';

-- sabbath_transfers — École du sabbat — transferts
CREATE TABLE IF NOT EXISTS `sabbath_transfers` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `from_class_id` BIGINT,
  `to_class_id` BIGINT,
  `transfer_date` DATE,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_sabbath_transfers_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_sabbath_transfers_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sabbath_transfers_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_sabbath_transfers_from_class_id` FOREIGN KEY (`from_class_id`) REFERENCES `sabbath_classes`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_sabbath_transfers_to_class_id` FOREIGN KEY (`to_class_id`) REFERENCES `sabbath_classes`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='École du sabbat — transferts';

-- choirs — Chorales
CREATE TABLE IF NOT EXISTS `choirs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `created_by` VARCHAR(150),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_choirs_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_choirs_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Chorales';

-- choir_members — Chorale — choristes
CREATE TABLE IF NOT EXISTS `choir_members` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `choir_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `full_name` VARCHAR(150) NOT NULL,
  `voice` VARCHAR(30),
  `status` VARCHAR(30),
  `joined_on` DATE,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_choir_members_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_choir_members_choir_id` FOREIGN KEY (`choir_id`) REFERENCES `choirs`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_choir_members_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Chorale — choristes';

-- choir_attendance — Chorale — présences
CREATE TABLE IF NOT EXISTS `choir_attendance` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `choir_id` BIGINT NOT NULL,
  `choir_member_id` BIGINT,
  `rehearsal_date` DATE,
  `present` TINYINT(1) NOT NULL DEFAULT 1,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_choir_attendance_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_choir_attendance_choir_id` FOREIGN KEY (`choir_id`) REFERENCES `choirs`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_choir_attendance_choir_member_id` FOREIGN KEY (`choir_member_id`) REFERENCES `choir_members`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Chorale — présences';

-- choir_contributions — Chorale — contributions
CREATE TABLE IF NOT EXISTS `choir_contributions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `choir_id` BIGINT NOT NULL,
  `choir_member_id` BIGINT,
  `amount` DECIMAL(16,2),
  `currency` VARCHAR(3),
  `paid_on` DATE,
  `label` VARCHAR(150),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_choir_contributions_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_choir_contributions_choir_id` FOREIGN KEY (`choir_id`) REFERENCES `choirs`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_choir_contributions_choir_member_id` FOREIGN KEY (`choir_member_id`) REFERENCES `choir_members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Chorale — contributions';

-- choir_assets — Chorale — patrimoine
CREATE TABLE IF NOT EXISTS `choir_assets` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `choir_id` BIGINT NOT NULL,
  `name` VARCHAR(200),
  `condition` VARCHAR(30),
  `quantity` INT,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_choir_assets_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_choir_assets_choir_id` FOREIGN KEY (`choir_id`) REFERENCES `choirs`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Chorale — patrimoine';

-- choir_minutes — Chorale — procès-verbaux
CREATE TABLE IF NOT EXISTS `choir_minutes` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `choir_id` BIGINT NOT NULL,
  `meeting_date` DATE,
  `content` TEXT,
  `author` VARCHAR(150),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_choir_minutes_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_choir_minutes_choir_id` FOREIGN KEY (`choir_id`) REFERENCES `choirs`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Chorale — procès-verbaux';

-- choir_letters — Chorale — courrier
CREATE TABLE IF NOT EXISTS `choir_letters` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `choir_id` BIGINT NOT NULL,
  `direction` VARCHAR(20),
  `subject` VARCHAR(255),
  `content` TEXT,
  `letter_date` DATE,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_choir_letters_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_choir_letters_choir_id` FOREIGN KEY (`choir_id`) REFERENCES `choirs`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Chorale — courrier';

-- choir_discipline — Chorale — discipline
CREATE TABLE IF NOT EXISTS `choir_discipline` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `choir_id` BIGINT NOT NULL,
  `choir_member_id` BIGINT,
  `sanction` VARCHAR(150),
  `reason` TEXT,
  `decided_on` DATE,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_choir_discipline_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_choir_discipline_choir_id` FOREIGN KEY (`choir_id`) REFERENCES `choirs`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_choir_discipline_choir_member_id` FOREIGN KEY (`choir_member_id`) REFERENCES `choir_members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Chorale — discipline';

-- choir_plans — Chorale — planification
CREATE TABLE IF NOT EXISTS `choir_plans` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `plan_date` DATE,
  `content` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_choir_plans_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_choir_plans_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Chorale — planification';

-- camp_registrations — Camp / adhésions
CREATE TABLE IF NOT EXISTS `camp_registrations` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `full_name` VARCHAR(150),
  `sex` VARCHAR(10),
  `phone` VARCHAR(40),
  `address` VARCHAR(255),
  `department` VARCHAR(100),
  `origin` VARCHAR(100),
  `category` VARCHAR(40),
  `age` INT,
  `joined_on` DATE,
  `is_choir_member` TINYINT(1) NOT NULL DEFAULT 0,
  `is_ja` TINYINT(1) NOT NULL DEFAULT 0,
  `school_class` VARCHAR(100),
  `financial_operations` INT,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_camp_registrations_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_camp_registrations_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_camp_registrations_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Camp / adhésions';

-- development_activities — Développement — activités
CREATE TABLE IF NOT EXISTS `development_activities` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `title` VARCHAR(200),
  `description` TEXT,
  `budget` DECIMAL(16,2),
  `currency` VARCHAR(3),
  `status` VARCHAR(30),
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_development_activities_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_development_activities_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Développement — activités';

-- development_transfers — Développement — transferts
CREATE TABLE IF NOT EXISTS `development_transfers` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `amount` DECIMAL(16,2),
  `currency` VARCHAR(3),
  `label` VARCHAR(255),
  `transfer_date` DATE,
  `status` VARCHAR(30),
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_development_transfers_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_development_transfers_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Développement — transferts';

-- gcv_records — Gestion communautaire — fiches
CREATE TABLE IF NOT EXISTS `gcv_records` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `title` VARCHAR(200),
  `content` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_gcv_records_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_gcv_records_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Gestion communautaire — fiches';

-- gcv_reports — Gestion communautaire — rapports
CREATE TABLE IF NOT EXISTS `gcv_reports` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `report_date` DATE,
  `content` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_gcv_reports_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_gcv_reports_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Gestion communautaire — rapports';

-- education_records — Éducation — fiches
CREATE TABLE IF NOT EXISTS `education_records` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `title` VARCHAR(200),
  `content` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_education_records_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_education_records_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Éducation — fiches';

-- progress_tracking — Parcours / suivi spirituel
CREATE TABLE IF NOT EXISTS `progress_tracking` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `step` VARCHAR(100),
  `status` VARCHAR(30),
  `tracked_on` DATE,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_progress_tracking_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_progress_tracking_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_progress_tracking_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Parcours / suivi spirituel';

-- community_visits — Visites communautaires
CREATE TABLE IF NOT EXISTS `community_visits` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT,
  `visit_date` DATE,
  `note` TEXT,
  `extra` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_community_visits_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_community_visits_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_community_visits_member_id` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Visites communautaires';

-- handover_records — Passations
CREATE TABLE IF NOT EXISTS `handover_records` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `outgoing` VARCHAR(150),
  `incoming` VARCHAR(150),
  `handover_date` DATE,
  `content` JSON,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_handover_records_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_handover_records_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Passations';

-- committee_diffusions — Diffusions du comité
CREATE TABLE IF NOT EXISTS `committee_diffusions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `subject` VARCHAR(200),
  `body` TEXT,
  `sent_at` DATETIME,
  `legacy_id` VARCHAR(64),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_committee_diffusions_legacy` UNIQUE (`legacy_id`),
  CONSTRAINT `fk_committee_diffusions_church_id` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Diffusions du comité';

-- about_content — Page « À propos »
CREATE TABLE IF NOT EXISTS `about_content` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `content` TEXT,
  `updated_by` VARCHAR(150),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Page « À propos »';

-- app_logs — Journal d'activité applicatif
CREATE TABLE IF NOT EXISTS `app_logs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT,
  `user_ref` VARCHAR(80),
  `role` VARCHAR(40),
  `detail` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_app_logs_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Journal d''activité applicatif';

-- schema_migrations — Versions du schéma
CREATE TABLE IF NOT EXISTS `schema_migrations` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `version` VARCHAR(40) NOT NULL,
  `description` VARCHAR(255),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `uq_schema_migrations_version` UNIQUE (`version`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Versions du schéma';

SET FOREIGN_KEY_CHECKS = 1;
