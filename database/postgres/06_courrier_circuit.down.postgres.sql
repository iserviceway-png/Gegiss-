-- Retour arrière de la migration 06 (à n'utiliser qu'APRÈS sauvegarde : les données des nouvelles colonnes/tables sont perdues).
BEGIN;
DROP POLICY IF EXISTS rls_courrier_federal ON "courriers";
DELETE FROM "permissions" WHERE "code" LIKE 'courrier.%' AND "module" = 'courrier';
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='gegiss_app') THEN
    EXECUTE 'GRANT DELETE ON "courriers","courrier_historique","courrier_reponses","courrier_corrections","courrier_validations","courrier_envois","courrier_archives","courrier_pieces_jointes" TO gegiss_app';
  END IF;
END $$;
SET LOCAL app.courrier_superadmin = '1';
DROP TABLE IF EXISTS "courrier_sequences";
DROP TRIGGER IF EXISTS trg_courrier_historique_nodel ON "courrier_historique";
DROP TRIGGER IF EXISTS trg_courrier_historique_noupd ON "courrier_historique";
DROP TRIGGER IF EXISTS trg_courrier_reponses_nodel ON "courrier_reponses";
DROP TRIGGER IF EXISTS trg_courrier_reponses_ver ON "courrier_reponses";
DROP TRIGGER IF EXISTS trg_courriers_nodel ON "courriers";
DROP TRIGGER IF EXISTS trg_courrier_pj_nodel ON "courrier_pieces_jointes";
DROP TRIGGER IF EXISTS trg_courrier_archives_nodel ON "courrier_archives";
DROP TRIGGER IF EXISTS trg_courrier_corrections_nodel ON "courrier_corrections";
DROP TRIGGER IF EXISTS trg_courrier_validations_nodel ON "courrier_validations";
DROP TRIGGER IF EXISTS trg_courrier_envois_nodel ON "courrier_envois";
DROP FUNCTION IF EXISTS courrier_guard_delete() CASCADE; DROP FUNCTION IF EXISTS courrier_guard_immutable() CASCADE; DROP FUNCTION IF EXISTS courrier_guard_versions() CASCADE;
ALTER TABLE "courrier_reponses" DROP CONSTRAINT IF EXISTS "uq_courrier_reponses_version";
ALTER TABLE "courrier_historique" DROP COLUMN IF EXISTS "account_id", DROP COLUMN IF EXISTS "acteur_nom", DROP COLUMN IF EXISTS "structure_code", DROP COLUMN IF EXISTS "portee", DROP COLUMN IF EXISTS "circuit_account_id", DROP COLUMN IF EXISTS "description_privee", DROP COLUMN IF EXISTS "contexte", DROP COLUMN IF EXISTS "idem_key";
ALTER TABLE "courrier_notifications" DROP COLUMN IF EXISTS "account_id", DROP COLUMN IF EXISTS "type_alerte", DROP COLUMN IF EXISTS "dedup_key";
ALTER TABLE "courrier_pieces_jointes" DROP COLUMN IF EXISTS "account_id", DROP COLUMN IF EXISTS "officielle";
ALTER TABLE "courrier_archives" DROP COLUMN IF EXISTS "account_id", DROP COLUMN IF EXISTS "sha256", DROP COLUMN IF EXISTS "structure_code";
ALTER TABLE "courrier_envois" DROP COLUMN IF EXISTS "account_id", DROP COLUMN IF EXISTS "recu_par", DROP COLUMN IF EXISTS "remis_par", DROP COLUMN IF EXISTS "date_remise", DROP COLUMN IF EXISTS "message_id", DROP COLUMN IF EXISTS "sortie_confirmee_at", DROP COLUMN IF EXISTS "sortie_confirmee_par", DROP COLUMN IF EXISTS "reception_destinataire_at";
ALTER TABLE "courrier_validations" DROP COLUMN IF EXISTS "account_id";
ALTER TABLE "courrier_corrections" DROP COLUMN IF EXISTS "account_id", DROP COLUMN IF EXISTS "type_decision";
ALTER TABLE "courrier_reponses" DROP COLUMN IF EXISTS "auteur_account_id", DROP COLUMN IF EXISTS "mission_id", DROP COLUMN IF EXISTS "cycle", DROP COLUMN IF EXISTS "sha256";
DROP TABLE IF EXISTS "courrier_missions";
ALTER TABLE "courriers" DROP COLUMN IF EXISTS "flux", DROP COLUMN IF EXISTS "structure_proprietaire", DROP COLUMN IF EXISTS "structure_src", DROP COLUMN IF EXISTS "structure_dst", DROP COLUMN IF EXISTS "numero_entree", DROP COLUMN IF EXISTS "numero_depart", DROP COLUMN IF EXISTS "phase", DROP COLUMN IF EXISTS "responsable_account_id", DROP COLUMN IF EXISTS "holder_account_id", DROP COLUMN IF EXISTS "receptionniste_account_id", DROP COLUMN IF EXISTS "created_by_account_id", DROP COLUMN IF EXISTS "recu_at", DROP COLUMN IF EXISTS "accuse_at", DROP COLUMN IF EXISTS "orientation_role", DROP COLUMN IF EXISTS "parent_id", DROP COLUMN IF EXISTS "cycle", DROP COLUMN IF EXISTS "archived_at", DROP COLUMN IF EXISTS "idem_key", DROP COLUMN IF EXISTS "quarantine_reason";
ALTER TABLE "courriers" DROP CONSTRAINT IF EXISTS "ck_courriers_1";
ALTER TABLE "courriers" ADD CONSTRAINT "ck_courriers_1" CHECK (statut IN ('BROUILLON','ENREGISTRE','TRANSMIS','RECU','LU','INSTRUCTION_DONNEE','EN_PREPARATION','REPONSE_SOUMISE','A_VALIDER','CORRECTION_DEMANDEE','EN_CORRECTION','REPONSE_RESOUMISE','VALIDE','REFUSE','PRET_A_ENVOYER','ENVOYE','ACCUSÉ_RECEPTION','EN_REPRESENTATION','REPRESENTATION_ACCEPTEE','REPRESENTATION_REFUSEE','REPRESENTATION_TERMINEE','ARCHIVE','CLOTURE'));
ALTER TABLE "permissions" DROP COLUMN IF EXISTS "description", DROP COLUMN IF EXISTS "scope", DROP COLUMN IF EXISTS "category";
ALTER TABLE "federation_accounts" DROP COLUMN IF EXISTS "courrier_role", DROP COLUMN IF EXISTS "superior_id", DROP COLUMN IF EXISTS "structure_code";
COMMIT;
