-- GEGISS 02/12-H : acces Chorale / Ecole du Sabbat (codes enregistres par le superadmin) + reparation des fiches membres sans identifiant
BEGIN;
CREATE TABLE IF NOT EXISTS portal_space_access (
  id           BIGSERIAL PRIMARY KEY,
  kind         VARCHAR(10)  NOT NULL CHECK (kind IN ('chorale','ecole')),
  church_id    INTEGER      NOT NULL REFERENCES churches(id) ON DELETE CASCADE,
  ref_id       BIGINT       NOT NULL,
  ref_name     VARCHAR(150) NOT NULL,
  role         VARCHAR(20)  NOT NULL CHECK (role IN ('president','tresorier','secretaire','moniteur')),
  pin_hash     VARCHAR(255) NOT NULL,
  active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_by   VARCHAR(150),
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login   TIMESTAMPTZ,
  CONSTRAINT uq_space_access UNIQUE (kind, ref_id, role)
);
CREATE INDEX IF NOT EXISTS idx_space_access_church ON portal_space_access (church_id, kind);
-- fiches membres arrivees sans identifiant d'origine : on leur en donne un (srv + numero), rien n'est supprime
UPDATE members SET legacy_id = 'srv' || id WHERE legacy_id IS NULL OR btrim(legacy_id) = '';
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gegiss_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON portal_space_access TO gegiss_app;
    GRANT USAGE, SELECT ON SEQUENCE portal_space_access_id_seq TO gegiss_app;
  END IF;
END $$;
COMMIT;
