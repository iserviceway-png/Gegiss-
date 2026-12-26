-- GEGISS — module « Procès-verbaux » : tables (rejouable : CREATE TABLE IF NOT EXISTS)
-- Créé automatiquement par INSTALLER_MODULE_*.bat ; l'API crée aussi ces tables au premier appel si elles manquent.

CREATE TABLE IF NOT EXISTS `gov_settings` (
  `church_id` BIGINT NOT NULL PRIMARY KEY,
  `rate` NUMERIC(14,2) NOT NULL DEFAULT 2850,
  `counters` JSON NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `gov_meetings` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `church_id` BIGINT NOT NULL,
  `uid` VARCHAR(64) NOT NULL,
  `mtype` VARCHAR(40),
  `title` VARCHAR(250),
  `meeting_at` VARCHAR(40),
  `place` VARCHAR(250),
  `status` VARCHAR(30),
  `extra` JSON NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (`church_id`, `uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `pv_records` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `church_id` BIGINT NOT NULL,
  `uid` VARCHAR(64) NOT NULL,
  `title` VARCHAR(250),
  `status` VARCHAR(30),
  `locked` SMALLINT NOT NULL DEFAULT 0,
  `signed_sg` SMALLINT NOT NULL DEFAULT 0,
  `signed_pres` SMALLINT NOT NULL DEFAULT 0,
  `doc_hash` VARCHAR(120),
  `ged_sent` SMALLINT NOT NULL DEFAULT 0,
  `extra` JSON NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (`church_id`, `uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `pv_admin_meetings` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `church_id` BIGINT NOT NULL,
  `uid` VARCHAR(64) NOT NULL,
  `title` VARCHAR(250),
  `meeting_at` VARCHAR(40),
  `place` VARCHAR(250),
  `status` VARCHAR(30),
  `extra` JSON NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (`church_id`, `uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO `permissions` (`code`, `label`, `module`) VALUES
  ('pvgouv.view', 'Procès-verbaux — Consulter', 'pvgouv'),
  ('pvgouv.add', 'Procès-verbaux — Ajouter', 'pvgouv'),
  ('pvgouv.edit', 'Procès-verbaux — Modifier', 'pvgouv'),
  ('pvgouv.delete', 'Procès-verbaux — Supprimer', 'pvgouv');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`) SELECT r.id, p.id FROM `roles` r CROSS JOIN `permissions` p WHERE r.`code` IN ('admin','secretaire','pasteur','ancien','ancien_sup','tresorier','federation','union') AND p.`module` = 'pvgouv';
