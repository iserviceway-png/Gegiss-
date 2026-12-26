-- GEGISS V1.75 — Transfert de membre : une seule exécution (idempotence). Additif ; aucune donnée existante modifiée ni supprimée.
-- idem_key : clé d'opération fournie par le client (unique) ; open_key : = member_id tant que le transfert est EXECUTE (unique) => un membre ne peut être transféré qu'une fois.
BEGIN;
ALTER TABLE "member_transfers" ADD COLUMN IF NOT EXISTS "idem_key" VARCHAR(80);
ALTER TABLE "member_transfers" ADD COLUMN IF NOT EXISTS "open_key" BIGINT;
ALTER TABLE "member_transfers" ADD COLUMN IF NOT EXISTS "executed_by" BIGINT;
ALTER TABLE "member_transfers" ADD COLUMN IF NOT EXISTS "executed_at" TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS "uq_member_transfers_idem" ON "member_transfers" ("idem_key") WHERE "idem_key" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "uq_member_transfers_open" ON "member_transfers" ("open_key") WHERE "open_key" IS NOT NULL;
COMMIT;
