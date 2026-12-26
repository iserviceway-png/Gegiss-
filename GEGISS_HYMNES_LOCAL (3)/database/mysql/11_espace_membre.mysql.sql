-- GEGISS V1.66 (étape 1) — Espace membre autonome (MySQL/MariaDB). NON EXÉCUTÉ (aucun serveur MySQL disponible lors du développement).
-- Tables NOUVELLES uniquement. Idempotent (CREATE TABLE IF NOT EXISTS). Pas de RLS sous MySQL : le cloisonnement est assuré par l'API.
CREATE TABLE IF NOT EXISTS `member_access` (
  `member_id` BIGINT NOT NULL,
  `church_id` BIGINT NOT NULL,
  `pin_hash` VARCHAR(255),
  `pin_set_at` DATETIME,
  `failed_attempts` INT NOT NULL DEFAULT 0,
  `locked_until` DATETIME,
  `qr_version` INT NOT NULL DEFAULT 1,
  `qr_active` TINYINT(1) NOT NULL DEFAULT 1,
  `last_login_at` DATETIME,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`member_id`),
  KEY `idx_member_access_church` (`church_id`),
  CONSTRAINT `fk_member_access_member` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_member_access_church` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `member_requests` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `church_id` BIGINT NOT NULL,
  `member_id` BIGINT NOT NULL,
  `kind` VARCHAR(40) NOT NULL,
  `subject` VARCHAR(150) NOT NULL,
  `message` TEXT,
  `status` VARCHAR(20) NOT NULL DEFAULT 'nouvelle',
  `response` TEXT,
  `handled_by` BIGINT,
  `handled_at` DATETIME,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_member_requests_church` (`church_id`, `status`),
  KEY `idx_member_requests_member` (`member_id`),
  CONSTRAINT `fk_member_requests_member` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_member_requests_church` FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
