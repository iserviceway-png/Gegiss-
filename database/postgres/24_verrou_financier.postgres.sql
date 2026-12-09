-- GEGISS V1.92 — Verrouillage financier côté serveur : état de déverrouillage par session. Additif, idempotent, réversible.
BEGIN;
ALTER TABLE "user_sessions" ADD COLUMN IF NOT EXISTS "fin_unlocked_at" TIMESTAMPTZ NULL;
ALTER TABLE "user_sessions" ADD COLUMN IF NOT EXISTS "fin_fail_count" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "user_sessions" ADD COLUMN IF NOT EXISTS "fin_block_until" TIMESTAMPTZ NULL;
COMMIT;
