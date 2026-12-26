-- Retour arrière 24 : retire les colonnes de verrouillage financier (les sessions restent valides).
BEGIN;
ALTER TABLE "user_sessions" DROP COLUMN IF EXISTS "fin_unlocked_at";
ALTER TABLE "user_sessions" DROP COLUMN IF EXISTS "fin_fail_count";
ALTER TABLE "user_sessions" DROP COLUMN IF EXISTS "fin_block_until";
COMMIT;
