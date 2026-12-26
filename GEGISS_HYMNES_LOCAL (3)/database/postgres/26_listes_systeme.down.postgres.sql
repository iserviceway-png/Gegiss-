-- Retour arrière de 26 : supprime la table des listes du système (les listes restent dans les navigateurs ; sauvegarder avant).
BEGIN;
DROP TABLE IF EXISTS "app_global_records";
COMMIT;
