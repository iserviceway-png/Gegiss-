-- GEGISS V1.65 (étape 0) — l'identifiant d'origine d'une fiche membre n'est unique QU'AU SEIN d'une église.
-- Avant : unique dans toute la base → deux églises migrant depuis des copies d'une même sauvegarde se bloquaient mutuellement.
-- Idempotent. Aucune donnée modifiée.
BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS "uq_members_church_legacy" ON "members" ("church_id", "legacy_id");
ALTER TABLE "members" DROP CONSTRAINT IF EXISTS "uq_members_legacy";
COMMIT;
