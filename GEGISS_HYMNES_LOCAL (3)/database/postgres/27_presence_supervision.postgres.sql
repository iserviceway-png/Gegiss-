-- GEGISS V1.105 — Présence en direct, « connecté en tant que » (traçabilité) et compte membre actif/inactif. Additif, idempotent, réversible.
BEGIN;
ALTER TABLE "user_sessions" ADD COLUMN IF NOT EXISTS "last_seen" TIMESTAMPTZ NULL;
ALTER TABLE "user_sessions" ADD COLUMN IF NOT EXISTS "last_view" VARCHAR(60) NULL;
ALTER TABLE "user_sessions" ADD COLUMN IF NOT EXISTS "impersonator_id" BIGINT NULL;
CREATE INDEX IF NOT EXISTS "idx_user_sessions_last_seen" ON "user_sessions" ("last_seen");
ALTER TABLE "member_access" ADD COLUMN IF NOT EXISTS "is_active" BOOLEAN NOT NULL DEFAULT TRUE;
CREATE INDEX IF NOT EXISTS "idx_audit_logs_created_at" ON "audit_logs" ("created_at");
COMMIT;
