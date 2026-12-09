-- GEGISS V1.92 (MySQL — NON EXÉCUTÉ) : verrouillage financier par session. MySQL n'a pas ADD COLUMN IF NOT EXISTS : à ne lancer qu'une fois.
ALTER TABLE `user_sessions` ADD COLUMN `fin_unlocked_at` DATETIME NULL, ADD COLUMN `fin_fail_count` INT NOT NULL DEFAULT 0, ADD COLUMN `fin_block_until` DATETIME NULL;
