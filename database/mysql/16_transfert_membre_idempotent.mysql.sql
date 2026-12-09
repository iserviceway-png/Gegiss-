-- GEGISS V1.75 — Transfert de membre : une seule exécution. MySQL/MariaDB. NON EXÉCUTÉ : aucun serveur MySQL disponible. À jouer UNE seule fois (ALTER non idempotents).
-- Les index UNIQUE MySQL acceptent plusieurs NULL : idem_key / open_key restent NULL pour les lignes historiques.
ALTER TABLE `member_transfers`
  ADD COLUMN `idem_key` VARCHAR(80) NULL,
  ADD COLUMN `open_key` BIGINT NULL,
  ADD COLUMN `executed_by` BIGINT NULL,
  ADD COLUMN `executed_at` TIMESTAMP NULL,
  ADD UNIQUE KEY `uq_member_transfers_idem` (`idem_key`),
  ADD UNIQUE KEY `uq_member_transfers_open` (`open_key`);
