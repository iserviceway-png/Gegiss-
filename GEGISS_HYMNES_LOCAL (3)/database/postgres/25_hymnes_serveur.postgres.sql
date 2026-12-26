-- GEGISS V1.97 — « Nos Hymnes » sur le serveur (table hymn_packages — la table hymn_files du schéma d’origine, vide et inutilisée, est laissée intacte) : un fichier (APK ou page HTML) par église. Additif, idempotent, réversible.
-- Le contenu du fichier est sur disque (hors public_html) ; la base garde la fiche (nom, type, taille, empreinte SHA-256, identifiant public).
BEGIN;
CREATE TABLE IF NOT EXISTS "hymn_packages" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL REFERENCES "churches" ("id") ON DELETE CASCADE,
  "kind" VARCHAR(8) NOT NULL CHECK ("kind" IN ('apk', 'html')),
  "file_name" VARCHAR(255) NOT NULL,
  "storage_path" VARCHAR(500) NOT NULL,
  "mime" VARCHAR(120) NOT NULL,
  "size_bytes" BIGINT NOT NULL CHECK ("size_bytes" > 0),
  "sha256" CHAR(64) NOT NULL,
  "public_id" CHAR(32) NOT NULL,
  "downloads" INTEGER NOT NULL DEFAULT 0,
  "uploaded_by" BIGINT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "uq_hymn_packages_church" UNIQUE ("church_id"),
  CONSTRAINT "uq_hymn_packages_public" UNIQUE ("public_id")
);
COMMIT;
