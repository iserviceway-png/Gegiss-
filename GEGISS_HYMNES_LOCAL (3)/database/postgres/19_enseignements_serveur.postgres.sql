-- GEGISS V1.87 — Écouter les enseignements côté serveur (additif, idempotent, réversible). Aucune ligne n'est modifiée ni supprimée.
-- teachings : identifiant d'origine unique PAR église. teaching_documents : type, taille, empreinte, compteur de téléchargements.
-- teaching_votes : nature de l'impression et commentaire (avis du public).
BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS "uq_teachings_church_legacy" ON "teachings" ("church_id", "legacy_id");
ALTER TABLE "teachings" DROP CONSTRAINT IF EXISTS "uq_teachings_legacy";
ALTER TABLE "teaching_documents" ADD COLUMN IF NOT EXISTS "kind" VARCHAR(10);
ALTER TABLE "teaching_documents" ADD COLUMN IF NOT EXISTS "size_bytes" BIGINT;
ALTER TABLE "teaching_documents" ADD COLUMN IF NOT EXISTS "sha256" CHAR(64);
ALTER TABLE "teaching_documents" ADD COLUMN IF NOT EXISTS "downloads" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "teaching_votes" ADD COLUMN IF NOT EXISTS "kind" VARCHAR(20);
ALTER TABLE "teaching_votes" ADD COLUMN IF NOT EXISTS "comment" TEXT;
ALTER TABLE "teaching_votes" ADD COLUMN IF NOT EXISTS "voter_name" VARCHAR(150);
COMMIT;
