-- Retour arrière de 22 (échoue s'il existe deux lignes de même identifiant d'origine dans deux églises).
BEGIN;
DROP INDEX IF EXISTS "uq_department_finance_entries_church_legacy";
ALTER TABLE "department_finance_entries" ADD CONSTRAINT "uq_department_finance_entries_legacy" UNIQUE ("legacy_id");
COMMIT;
