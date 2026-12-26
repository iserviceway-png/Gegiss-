-- GEGISS — module « Affectation Pasteur » : tables (rejouable : CREATE TABLE IF NOT EXISTS)
-- Créé automatiquement par INSTALLER_MODULE_*.bat ; l'API crée aussi ces tables au premier appel si elles manquent.

CREATE TABLE IF NOT EXISTS `pastors` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `scope_key` VARCHAR(30) NOT NULL,
  `uid` VARCHAR(64) NOT NULL,
  `full_name` VARCHAR(160) NOT NULL,
  `sex` VARCHAR(1),
  `birth_date` DATE,
  `phone` VARCHAR(40),
  `email` VARCHAR(160),
  `ordination_date` DATE,
  `rank_label` VARCHAR(60),
  `status` VARCHAR(20) NOT NULL DEFAULT 'actif',
  `current_church` VARCHAR(200),
  `current_church_id` BIGINT,
  `notes` TEXT,
  `extra` JSON NULL,
  `created_by` VARCHAR(150),
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (`scope_key`, `uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `pastor_movements` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `scope_key` VARCHAR(30) NOT NULL,
  `uid` VARCHAR(64) NOT NULL,
  `pastor_uid` VARCHAR(64) NOT NULL,
  `pastor_name` VARCHAR(160),
  `direction` VARCHAR(10) NOT NULL,
  `kind` VARCHAR(30),
  `from_place` VARCHAR(200),
  `to_place` VARCHAR(200),
  `church_id` BIGINT,
  `decided_by` VARCHAR(160),
  `decision_ref` VARCHAR(120),
  `decision_on` DATE,
  `effective_on` DATE,
  `status` VARCHAR(15) NOT NULL DEFAULT 'prevu',
  `link_uid` VARCHAR(64),
  `note` TEXT,
  `extra` JSON NULL,
  `created_by` VARCHAR(150),
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (`scope_key`, `uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO `permissions` (`code`, `label`, `module`) VALUES
  ('pasteurs.view', 'Affectation Pasteur — Consulter', 'pasteurs'),
  ('pasteurs.add', 'Affectation Pasteur — Ajouter', 'pasteurs'),
  ('pasteurs.edit', 'Affectation Pasteur — Modifier', 'pasteurs'),
  ('pasteurs.delete', 'Affectation Pasteur — Supprimer', 'pasteurs');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`) SELECT r.id, p.id FROM `roles` r CROSS JOIN `permissions` p WHERE r.`code` IN ('admin','secretaire','pasteur','federation','union') AND p.`module` = 'pasteurs';
