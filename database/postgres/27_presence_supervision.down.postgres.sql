-- Retour arrière 27 : retire les colonnes ajoutées (aucune donnée métier touchée).
BEGIN;
DROP INDEX IF EXISTS "idx_audit_logs_created_at";
ALTER TABLE "member_access" DROP COLUMN IF EXISTS "is_active";
DROP INDEX IF EXISTS "idx_user_sessions_last_seen";
ALTER TABLE "user_sessions" DROP COLUMN IF EXISTS "impersonator_id";
ALTER TABLE "user_sessions" DROP COLUMN IF EXISTS "last_view";
ALTER TABLE "user_sessions" DROP COLUMN IF EXISTS "last_seen";
COMMIT;
