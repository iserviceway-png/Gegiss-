-- GEGISS — migration 71 (MySQL / XAMPP) : double authentification (TOTP). ADDITIVE.
-- Si une colonne existe déjà, MySQL signale une erreur « Duplicate column » : sans gravité, passez à la ligne suivante.
ALTER TABLE users ADD COLUMN totp_enabled TINYINT(1) NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN totp_last_step BIGINT NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN totp_enrolled_at DATETIME NULL;
CREATE TABLE IF NOT EXISTS user_recovery_codes (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id    BIGINT NOT NULL,
  code_hash  VARCHAR(64) NOT NULL,
  used_at    DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_recovery_codes_user (user_id),
  CONSTRAINT fk_urc_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
