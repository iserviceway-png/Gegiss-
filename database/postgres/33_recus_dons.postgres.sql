-- GEGISS 02/12-G : registre des recus Dimes et Offrandes (numerotation automatique par eglise) - idempotent, ne supprime rien
BEGIN;
CREATE TABLE IF NOT EXISTS donation_receipts (
  id            BIGSERIAL PRIMARY KEY,
  church_id     INTEGER NOT NULL REFERENCES churches(id) ON DELETE CASCADE,
  receipt_no    INTEGER NOT NULL,
  member_id     INTEGER,
  donor_name    VARCHAR(200) NOT NULL,
  donor_key     VARCHAR(220) NOT NULL,
  address       VARCHAR(250),
  church_label  VARCHAR(200),
  period_from   DATE NOT NULL,
  period_to     DATE NOT NULL,
  natures       VARCHAR(20) NOT NULL DEFAULT 'tout',
  amounts       JSONB NOT NULL DEFAULT '{}'::jsonb,
  verify_code   VARCHAR(16) NOT NULL,
  issued_by     INTEGER,
  sent_at       TIMESTAMPTZ,
  sent_by       INTEGER,
  mail_at       TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_receipt_no UNIQUE (church_id, receipt_no),
  CONSTRAINT uq_receipt_scope UNIQUE (church_id, donor_key, period_from, period_to, natures)
);
CREATE INDEX IF NOT EXISTS idx_receipts_member ON donation_receipts (church_id, member_id);
COMMENT ON TABLE donation_receipts IS 'Recus Dimes et Offrandes emis par la Finance (numero 000001... par eglise)';
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gegiss_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON donation_receipts TO gegiss_app;
    GRANT USAGE, SELECT ON SEQUENCE donation_receipts_id_seq TO gegiss_app;
  END IF;
END $$;
COMMIT;
