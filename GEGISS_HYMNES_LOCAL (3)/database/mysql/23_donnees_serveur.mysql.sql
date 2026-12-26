-- GEGISS V1.91 — MySQL/MariaDB. NON EXÉCUTÉ : aucun serveur MySQL disponible lors du développement.
CREATE TABLE IF NOT EXISTS `app_records` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `church_id` BIGINT UNSIGNED NOT NULL,
  `coll` VARCHAR(40) NOT NULL,
  `rid` VARCHAR(80) NOT NULL,
  `data` JSON NOT NULL,
  `created_by` BIGINT UNSIGNED NULL,
  `updated_by` BIGINT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `uq_app_records` UNIQUE (`church_id`, `coll`, `rid`),
  KEY `idx_app_records_church_coll_upd` (`church_id`, `coll`, `updated_at`),
  CONSTRAINT `fk_app_records_church` FOREIGN KEY (`church_id`) REFERENCES `churches` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
