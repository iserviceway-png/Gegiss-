-- GEGISS V1.100 — MySQL/MariaDB. NON EXÉCUTÉ : aucun serveur MySQL disponible lors du développement.
CREATE TABLE IF NOT EXISTS `app_global_records` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `coll` VARCHAR(40) NOT NULL,
  `rid` VARCHAR(80) NOT NULL,
  `data` JSON NOT NULL,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  `created_by` BIGINT UNSIGNED NULL,
  `updated_by` BIGINT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `uq_app_global_records` UNIQUE (`coll`, `rid`),
  KEY `idx_app_global_records_coll_upd` (`coll`, `updated_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
