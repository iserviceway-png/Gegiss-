-- Retour arrière de 23 : supprime le magasin de données (PERD les documents qu'il contient — sauvegarder avant).
BEGIN;
DROP TABLE IF EXISTS "app_records";
COMMIT;
