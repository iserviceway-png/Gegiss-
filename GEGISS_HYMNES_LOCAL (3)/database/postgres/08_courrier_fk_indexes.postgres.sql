-- GEGISS — Migration 08 (PostgreSQL) : index manquants sur clés étrangères du circuit de courrier (performance). ADDITIVE, réversible.
-- MySQL/InnoDB crée automatiquement un index pour chaque clé étrangère : aucun équivalent MySQL nécessaire.
BEGIN;
CREATE INDEX IF NOT EXISTS idx_courrier_archives_account_id ON courrier_archives (account_id);
CREATE INDEX IF NOT EXISTS idx_courrier_corrections_account_id ON courrier_corrections (account_id);
CREATE INDEX IF NOT EXISTS idx_courrier_delegations_director_id ON courrier_delegations (director_id);
CREATE INDEX IF NOT EXISTS idx_courrier_delegations_granted_by ON courrier_delegations (granted_by);
CREATE INDEX IF NOT EXISTS idx_courrier_delegations_revoked_by ON courrier_delegations (revoked_by);
CREATE INDEX IF NOT EXISTS idx_courrier_envois_account_id ON courrier_envois (account_id);
CREATE INDEX IF NOT EXISTS idx_courrier_historique_account_id ON courrier_historique (account_id);
CREATE INDEX IF NOT EXISTS idx_courrier_missions_from_account_id ON courrier_missions (from_account_id);
CREATE INDEX IF NOT EXISTS idx_courrier_missions_remplace_par_mission_id ON courrier_missions (remplace_par_mission_id);
CREATE INDEX IF NOT EXISTS idx_courrier_missions_retiree_par_account_id ON courrier_missions (retiree_par_account_id);
CREATE INDEX IF NOT EXISTS idx_courrier_pieces_jointes_account_id ON courrier_pieces_jointes (account_id);
CREATE INDEX IF NOT EXISTS idx_courrier_reponses_auteur_account_id ON courrier_reponses (auteur_account_id);
CREATE INDEX IF NOT EXISTS idx_courrier_reponses_mission_id ON courrier_reponses (mission_id);
CREATE INDEX IF NOT EXISTS idx_courrier_validations_account_id ON courrier_validations (account_id);
CREATE INDEX IF NOT EXISTS idx_courriers_created_by_account_id ON courriers (created_by_account_id);
CREATE INDEX IF NOT EXISTS idx_courriers_holder_account_id ON courriers (holder_account_id);
CREATE INDEX IF NOT EXISTS idx_courriers_parent_id ON courriers (parent_id);
CREATE INDEX IF NOT EXISTS idx_courriers_receptionniste_account_id ON courriers (receptionniste_account_id);
COMMIT;
