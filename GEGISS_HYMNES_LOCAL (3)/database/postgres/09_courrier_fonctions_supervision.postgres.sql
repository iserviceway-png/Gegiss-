-- GEGISS — Migration 09 (PostgreSQL) : fonctions dynamiques du circuit, sessions/présence, accès, journal de supervision. ADDITIVE, rejouable, réversible.
-- Prérequis : 06 et 07. Sauvegardez avant : pg_dump -Fc gegiss > avant_09.dump
BEGIN;
ALTER TABLE "federation_accounts" ADD COLUMN IF NOT EXISTS "courrier_access" VARCHAR(12) NOT NULL DEFAULT 'actif';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_fed_courrier_access') THEN
    ALTER TABLE "federation_accounts" ADD CONSTRAINT chk_fed_courrier_access CHECK ("courrier_access" IN ('actif','suspendu','desactive'));
  END IF; END $$;

CREATE TABLE IF NOT EXISTS "courrier_fonctions" (
  "id" BIGSERIAL PRIMARY KEY,
  "structure_code" VARCHAR(20) NOT NULL,
  "code" VARCHAR(40) NOT NULL,
  "intitule" VARCHAR(120) NOT NULL,
  "description" TEXT,
  "actif" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_by" BIGINT REFERENCES "federation_accounts"("id"),
  "created_at" TIMESTAMP NOT NULL DEFAULT (now() at time zone 'utc'),
  "updated_at" TIMESTAMP NOT NULL DEFAULT (now() at time zone 'utc'),
  CONSTRAINT uq_courrier_fonction UNIQUE ("structure_code", "code")
);
CREATE TABLE IF NOT EXISTS "courrier_fonction_attributions" (
  "id" BIGSERIAL PRIMARY KEY,
  "fonction_id" BIGINT NOT NULL REFERENCES "courrier_fonctions"("id"),
  "account_id" BIGINT NOT NULL REFERENCES "federation_accounts"("id"),
  "actif" BOOLEAN NOT NULL DEFAULT TRUE,
  "depuis" TIMESTAMP NOT NULL DEFAULT (now() at time zone 'utc'),
  "jusqua" TIMESTAMP,
  "attribue_par" BIGINT NOT NULL REFERENCES "federation_accounts"("id"),
  "created_at" TIMESTAMP NOT NULL DEFAULT (now() at time zone 'utc')
);
CREATE INDEX IF NOT EXISTS "idx_cfa_account" ON "courrier_fonction_attributions" ("account_id", "actif");
CREATE INDEX IF NOT EXISTS "idx_cfa_fonction" ON "courrier_fonction_attributions" ("fonction_id");
CREATE UNIQUE INDEX IF NOT EXISTS "uq_cfa_active" ON "courrier_fonction_attributions" ("fonction_id", "account_id") WHERE "actif";

CREATE TABLE IF NOT EXISTS "courrier_sessions" (
  "id" BIGSERIAL PRIMARY KEY,
  "sid" VARCHAR(32) NOT NULL UNIQUE,
  "account_id" BIGINT NOT NULL REFERENCES "federation_accounts"("id"),
  "started_at" TIMESTAMP NOT NULL DEFAULT (now() at time zone 'utc'),
  "expires_at" TIMESTAMP NOT NULL,
  "last_seen_at" TIMESTAMP NOT NULL DEFAULT (now() at time zone 'utc'),
  "last_action" VARCHAR(60),
  "last_action_at" TIMESTAMP,
  "ip" VARCHAR(45),
  "user_agent" VARCHAR(160),
  "ended_at" TIMESTAMP,
  "revoked_at" TIMESTAMP,
  "revoked_by" BIGINT REFERENCES "federation_accounts"("id"),
  "revoke_reason" VARCHAR(255)
);
CREATE INDEX IF NOT EXISTS "idx_csess_account" ON "courrier_sessions" ("account_id", "ended_at", "revoked_at");
CREATE INDEX IF NOT EXISTS "idx_csess_seen" ON "courrier_sessions" ("last_seen_at");

CREATE TABLE IF NOT EXISTS "courrier_supervision_log" (
  "id" BIGSERIAL PRIMARY KEY,
  "actor_id" BIGINT NOT NULL REFERENCES "federation_accounts"("id"),
  "actor_fonction" VARCHAR(120),
  "target_id" BIGINT REFERENCES "federation_accounts"("id"),
  "action" VARCHAR(40) NOT NULL,
  "permission" VARCHAR(60),
  "old_value" VARCHAR(255),
  "new_value" VARCHAR(255),
  "motif" VARCHAR(500),
  "resultat" VARCHAR(20) NOT NULL DEFAULT 'ok',
  "ip" VARCHAR(45),
  "created_at" TIMESTAMP NOT NULL DEFAULT (now() at time zone 'utc')
);
CREATE INDEX IF NOT EXISTS "idx_csup_target" ON "courrier_supervision_log" ("target_id", "created_at");
CREATE INDEX IF NOT EXISTS "idx_csup_actor" ON "courrier_supervision_log" ("actor_id");
DROP TRIGGER IF EXISTS trg_csup_nodel ON "courrier_supervision_log";
CREATE TRIGGER trg_csup_nodel BEFORE DELETE ON "courrier_supervision_log" FOR EACH ROW EXECUTE FUNCTION courrier_guard_delete();
DROP TRIGGER IF EXISTS trg_csup_noupd ON "courrier_supervision_log";
CREATE TRIGGER trg_csup_noupd BEFORE UPDATE ON "courrier_supervision_log" FOR EACH ROW EXECUTE FUNCTION courrier_guard_immutable();
CREATE INDEX IF NOT EXISTS "idx_cfonctions_actif" ON "courrier_fonctions" ("structure_code", "actif");
COMMIT;
