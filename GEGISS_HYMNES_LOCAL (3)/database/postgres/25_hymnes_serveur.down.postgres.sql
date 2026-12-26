-- Retour arrière de 25 : supprime la table des fiches « Nos Hymnes » (les fichiers sur disque ne sont PAS effacés — sauvegarder avant).
BEGIN;
DROP TABLE IF EXISTS "hymn_packages";
COMMIT;
