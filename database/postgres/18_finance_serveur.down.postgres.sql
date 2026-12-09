-- Annulation 18. Rétablit l'unicité globale de legacy_id (ÉCHOUE sans rien perdre si deux églises portent le même identifiant d'origine) ; aucune écriture n'est supprimée.
BEGIN;
DROP TRIGGER IF EXISTS trg_finance_entries_audit ON "finance_entries";
ALTER TABLE "finance_entries" ADD CONSTRAINT "uq_finance_entries_legacy" UNIQUE ("legacy_id");
DROP INDEX IF EXISTS "uq_finance_entries_church_legacy";
COMMIT;
