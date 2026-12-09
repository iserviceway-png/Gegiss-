-- GEGISS V1.90 — Comptes des départements/biens et caisses de chorales côté serveur (additif, idempotent, réversible).
-- department_finance_entries : identifiant d'origine unique PAR ÉGLISE (au lieu de global).
BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS "uq_department_finance_entries_church_legacy" ON "department_finance_entries" ("church_id", "legacy_id");
ALTER TABLE "department_finance_entries" DROP CONSTRAINT IF EXISTS "uq_department_finance_entries_legacy";
COMMIT;
