-- GEGISS — migration 71 : double authentification (TOTP). ADDITIVE : aucune donnée existante n'est modifiée ni supprimée.
-- Retour arrière possible : voir la fin du fichier (en commentaire).
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_enabled BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_last_step BIGINT NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_enrolled_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS user_recovery_codes (
  id         BIGSERIAL PRIMARY KEY,
  user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash  VARCHAR(64) NOT NULL,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_user_recovery_codes_user ON user_recovery_codes(user_id);
-- RLS activée : l'API REST publique de Supabase (rôles anon/authenticated) ne peut pas lire ces empreintes.
-- Le rôle applicatif restreint `gegiss_app` (s'il existe, voir 03_security_roles) garde l'accès via une politique dédiée.
ALTER TABLE user_recovery_codes ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gegiss_app') THEN
    DROP POLICY IF EXISTS app_only ON user_recovery_codes;
    CREATE POLICY app_only ON user_recovery_codes TO gegiss_app USING (true) WITH CHECK (true);
  END IF;
END $$;

-- Retour arrière (à n'exécuter que si nécessaire ; les comptes perdent leur 2FA) :
--   DROP TABLE IF EXISTS user_recovery_codes;
--   ALTER TABLE users DROP COLUMN IF EXISTS totp_enrolled_at, DROP COLUMN IF EXISTS totp_last_step, DROP COLUMN IF EXISTS totp_enabled;
--   UPDATE users SET totp_secret_enc = NULL;
