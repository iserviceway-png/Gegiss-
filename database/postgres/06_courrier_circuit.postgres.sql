-- GEGISS — Migration 06 : circuit de courrier Fédération ↔ Union (ADDITIVE, réversible : voir 06_courrier_circuit.down.postgres.sql)
-- Aucune table existante n'est supprimée ni renommée ; aucune donnée existante n'est modifiée.
-- Sauvegardez avant : pg_dump -Fc gegiss > avant_06.dump
BEGIN;

/* 1. Comptes responsables : rôle courrier + supérieur hiérarchique (secrétaire → responsable) */
ALTER TABLE "federation_accounts" ADD COLUMN IF NOT EXISTS "courrier_role" VARCHAR(30);
ALTER TABLE "federation_accounts" ADD COLUMN IF NOT EXISTS "superior_id" BIGINT;
ALTER TABLE "federation_accounts" ADD COLUMN IF NOT EXISTS "structure_code" VARCHAR(20);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_federation_accounts_superior_id') THEN
    ALTER TABLE "federation_accounts" ADD CONSTRAINT "fk_federation_accounts_superior_id" FOREIGN KEY ("superior_id") REFERENCES "federation_accounts"("id") ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ck_federation_accounts_courrier_role') THEN
    ALTER TABLE "federation_accounts" ADD CONSTRAINT "ck_federation_accounts_courrier_role" CHECK ("courrier_role" IS NULL OR "courrier_role" IN ('REC_ENTRANT','PRESIDENT','SECRETAIRE','TRESORIER','ASSISTANT','REC_SORTANT','ARCHIVISTE','SUPERADMIN'));
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS "idx_federation_accounts_superior_id" ON "federation_accounts" ("superior_id");

/* 2. Dictionnaire des permissions : description / périmètre / catégorie (la table permissions existe déjà) */
ALTER TABLE "permissions" ADD COLUMN IF NOT EXISTS "description" TEXT;
ALTER TABLE "permissions" ADD COLUMN IF NOT EXISTS "scope" VARCHAR(30);
ALTER TABLE "permissions" ADD COLUMN IF NOT EXISTS "category" VARCHAR(40);

/* 3. Statuts du courrier élargis (liste d'origine conservée) */
ALTER TABLE "courriers" DROP CONSTRAINT IF EXISTS "ck_courriers_1";
ALTER TABLE "courriers" ADD CONSTRAINT "ck_courriers_1" CHECK (statut IN ('BROUILLON','ENREGISTRE','TRANSMIS','RECU','LU','INSTRUCTION_DONNEE','EN_PREPARATION','REPONSE_SOUMISE','A_VALIDER','CORRECTION_DEMANDEE','EN_CORRECTION','REPONSE_RESOUMISE','VALIDE','REFUSE','PRET_A_ENVOYER','ENVOYE','ACCUSÉ_RECEPTION','EN_REPRESENTATION','REPRESENTATION_ACCEPTEE','REPRESENTATION_REFUSEE','REPRESENTATION_TERMINEE','ARCHIVE','CLOTURE',
  'RECEPTION_ACCUSEE','ORIENTE','EN_MISSION','AMENDEMENT_DEMANDE','REPRISE_DEMANDEE','EXPEDIE_MAIN_PROPRE','ENVOYE_EMAIL','SORTIE_CONFIRMEE','RECEPTION_DESTINATAIRE_CONFIRMEE','QUARANTAINE'));

/* 4. Courrier : structures, numérotation entrée/départ, détenteur actuel, idempotence */
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "flux" VARCHAR(10);                 -- ENTRANT | SORTANT
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "structure_proprietaire" VARCHAR(20);
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "structure_src" VARCHAR(20);
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "structure_dst" VARCHAR(20);
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "numero_entree" VARCHAR(40);       -- distinct du numéro de départ (numero_officiel / numero_depart)
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "numero_depart" VARCHAR(40);
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "phase" VARCHAR(30);
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "responsable_account_id" BIGINT;
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "holder_account_id" BIGINT;
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "receptionniste_account_id" BIGINT;
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "created_by_account_id" BIGINT;
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "recu_at" TIMESTAMPTZ;
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "accuse_at" TIMESTAMPTZ;
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "orientation_role" VARCHAR(20);
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "parent_id" BIGINT;                -- courrier initial → réponse
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "cycle" INTEGER NOT NULL DEFAULT 1; -- nouvelle phase de préparation après refus
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "archived_at" TIMESTAMPTZ;
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "idem_key" VARCHAR(80);
ALTER TABLE "courriers" ADD COLUMN IF NOT EXISTS "quarantine_reason" TEXT;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='uq_courriers_numero_entree') THEN ALTER TABLE "courriers" ADD CONSTRAINT "uq_courriers_numero_entree" UNIQUE ("numero_entree"); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='uq_courriers_numero_depart') THEN ALTER TABLE "courriers" ADD CONSTRAINT "uq_courriers_numero_depart" UNIQUE ("numero_depart"); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='uq_courriers_idem_key') THEN ALTER TABLE "courriers" ADD CONSTRAINT "uq_courriers_idem_key" UNIQUE ("idem_key"); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_courriers_parent_id') THEN ALTER TABLE "courriers" ADD CONSTRAINT "fk_courriers_parent_id" FOREIGN KEY ("parent_id") REFERENCES "courriers"("id") ON DELETE RESTRICT; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_courriers_responsable_account') THEN ALTER TABLE "courriers" ADD CONSTRAINT "fk_courriers_responsable_account" FOREIGN KEY ("responsable_account_id") REFERENCES "federation_accounts"("id") ON DELETE RESTRICT; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_courriers_holder_account') THEN ALTER TABLE "courriers" ADD CONSTRAINT "fk_courriers_holder_account" FOREIGN KEY ("holder_account_id") REFERENCES "federation_accounts"("id") ON DELETE RESTRICT; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_courriers_recep_account') THEN ALTER TABLE "courriers" ADD CONSTRAINT "fk_courriers_recep_account" FOREIGN KEY ("receptionniste_account_id") REFERENCES "federation_accounts"("id") ON DELETE RESTRICT; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_courriers_creator_account') THEN ALTER TABLE "courriers" ADD CONSTRAINT "fk_courriers_creator_account" FOREIGN KEY ("created_by_account_id") REFERENCES "federation_accounts"("id") ON DELETE RESTRICT; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ck_courriers_flux') THEN ALTER TABLE "courriers" ADD CONSTRAINT "ck_courriers_flux" CHECK ("flux" IS NULL OR "flux" IN ('ENTRANT','SORTANT')); END IF;
END $$;
CREATE INDEX IF NOT EXISTS "idx_courriers_struct_holder" ON "courriers" ("structure_proprietaire","holder_account_id");
CREATE INDEX IF NOT EXISTS "idx_courriers_responsable" ON "courriers" ("responsable_account_id");
CREATE INDEX IF NOT EXISTS "idx_courriers_statut_flux" ON "courriers" ("statut","flux");

/* 5. Missions / affectations avec délais (nouvelle table : aucune table existante ne porte délais, retraits et prolongations) */
CREATE TABLE IF NOT EXISTS "courrier_missions" (
  "id" BIGINT GENERATED BY DEFAULT AS IDENTITY,
  "courrier_id" BIGINT NOT NULL,
  "type_mission" VARCHAR(20) NOT NULL DEFAULT 'TRAITEMENT',          -- TRAITEMENT | EXPEDITION
  "from_account_id" BIGINT NOT NULL,                                  -- responsable qui confie
  "to_account_id" BIGINT NOT NULL,                                    -- collaborateur chargé du traitement
  "instruction" TEXT,
  "priorite" VARCHAR(20) NOT NULL DEFAULT 'Normale',
  "assigned_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "delai_heures" INTEGER NOT NULL,
  "date_limite" TIMESTAMPTZ NOT NULL,
  "statut" VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',                     -- ACTIVE | SOUMISE | AMENDEE | TERMINEE | RETIREE | SUSPENDUE
  "cycle" INTEGER NOT NULL DEFAULT 1,
  "prolong_motif" TEXT,
  "prolong_heures" INTEGER,
  "prolong_demandee_at" TIMESTAMPTZ,
  "prolong_decision" VARCHAR(12),                                     -- ACCORDEE | REFUSEE
  "prolong_decidee_at" TIMESTAMPTZ,
  "retiree_par_account_id" BIGINT,
  "retiree_motif" TEXT,
  "retiree_at" TIMESTAMPTZ,
  "remplace_par_mission_id" BIGINT,
  "alerte_approche_at" TIMESTAMPTZ,
  "alerte_retard_at" TIMESTAMPTZ,
  "idem_key" VARCHAR(80),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  CONSTRAINT "uq_courrier_missions_idem" UNIQUE ("idem_key"),
  CONSTRAINT "fk_courrier_missions_courrier" FOREIGN KEY ("courrier_id") REFERENCES "courriers"("id") ON DELETE RESTRICT,
  CONSTRAINT "fk_courrier_missions_from" FOREIGN KEY ("from_account_id") REFERENCES "federation_accounts"("id") ON DELETE RESTRICT,
  CONSTRAINT "fk_courrier_missions_to" FOREIGN KEY ("to_account_id") REFERENCES "federation_accounts"("id") ON DELETE RESTRICT,
  CONSTRAINT "fk_courrier_missions_retiree_par" FOREIGN KEY ("retiree_par_account_id") REFERENCES "federation_accounts"("id") ON DELETE RESTRICT,
  CONSTRAINT "fk_courrier_missions_remplace" FOREIGN KEY ("remplace_par_mission_id") REFERENCES "courrier_missions"("id") ON DELETE RESTRICT,
  CONSTRAINT "ck_courrier_missions_delai" CHECK ("delai_heures" BETWEEN 1 AND 8760),
  CONSTRAINT "ck_courrier_missions_dates" CHECK ("date_limite" > "assigned_at"),
  CONSTRAINT "ck_courrier_missions_statut" CHECK ("statut" IN ('ACTIVE','SOUMISE','AMENDEE','TERMINEE','RETIREE','SUSPENDUE')),
  CONSTRAINT "ck_courrier_missions_type" CHECK ("type_mission" IN ('TRAITEMENT','EXPEDITION'))
);
COMMENT ON TABLE "courrier_missions" IS 'Courrier — missions de traitement / d''expédition avec délais, retraits et prolongations';
CREATE INDEX IF NOT EXISTS "idx_courrier_missions_courrier" ON "courrier_missions" ("courrier_id");
CREATE INDEX IF NOT EXISTS "idx_courrier_missions_to_statut" ON "courrier_missions" ("to_account_id","statut");
CREATE INDEX IF NOT EXISTS "idx_courrier_missions_limite" ON "courrier_missions" ("date_limite") WHERE "statut" IN ('ACTIVE','AMENDEE');
-- une seule mission active par courrier et par type
CREATE UNIQUE INDEX IF NOT EXISTS "uq_courrier_missions_active" ON "courrier_missions" ("courrier_id","type_mission") WHERE "statut" IN ('ACTIVE','SOUMISE','AMENDEE','SUSPENDUE');
DROP TRIGGER IF EXISTS trg_courrier_missions_updated ON "courrier_missions";
CREATE TRIGGER trg_courrier_missions_updated BEFORE UPDATE ON "courrier_missions" FOR EACH ROW EXECUTE FUNCTION set_updated_at();

/* 6. Réponses (versions), corrections, validations, envois, historique, notifications : colonnes liées aux comptes fédéraux */
ALTER TABLE "courrier_reponses" ADD COLUMN IF NOT EXISTS "auteur_account_id" BIGINT;
ALTER TABLE "courrier_reponses" ADD COLUMN IF NOT EXISTS "mission_id" BIGINT;
ALTER TABLE "courrier_reponses" ADD COLUMN IF NOT EXISTS "cycle" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "courrier_reponses" ADD COLUMN IF NOT EXISTS "sha256" VARCHAR(64);
ALTER TABLE "courrier_corrections" ADD COLUMN IF NOT EXISTS "account_id" BIGINT;
ALTER TABLE "courrier_corrections" ADD COLUMN IF NOT EXISTS "type_decision" VARCHAR(12);   -- AMENDER | REFUSER
ALTER TABLE "courrier_validations" ADD COLUMN IF NOT EXISTS "account_id" BIGINT;
ALTER TABLE "courrier_envois" ADD COLUMN IF NOT EXISTS "account_id" BIGINT;
ALTER TABLE "courrier_envois" ADD COLUMN IF NOT EXISTS "recu_par" VARCHAR(150);
ALTER TABLE "courrier_envois" ADD COLUMN IF NOT EXISTS "remis_par" VARCHAR(150);
ALTER TABLE "courrier_envois" ADD COLUMN IF NOT EXISTS "date_remise" TIMESTAMPTZ;
ALTER TABLE "courrier_envois" ADD COLUMN IF NOT EXISTS "message_id" VARCHAR(120);
ALTER TABLE "courrier_envois" ADD COLUMN IF NOT EXISTS "sortie_confirmee_at" TIMESTAMPTZ;
ALTER TABLE "courrier_envois" ADD COLUMN IF NOT EXISTS "sortie_confirmee_par" BIGINT;
ALTER TABLE "courrier_envois" ADD COLUMN IF NOT EXISTS "reception_destinataire_at" TIMESTAMPTZ;   -- distinct de l'envoi
ALTER TABLE "courrier_archives" ADD COLUMN IF NOT EXISTS "account_id" BIGINT;
ALTER TABLE "courrier_archives" ADD COLUMN IF NOT EXISTS "sha256" VARCHAR(64);
ALTER TABLE "courrier_archives" ADD COLUMN IF NOT EXISTS "structure_code" VARCHAR(20);
ALTER TABLE "courrier_pieces_jointes" ADD COLUMN IF NOT EXISTS "account_id" BIGINT;
ALTER TABLE "courrier_pieces_jointes" ADD COLUMN IF NOT EXISTS "officielle" BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE "courrier_historique" ADD COLUMN IF NOT EXISTS "account_id" BIGINT;
ALTER TABLE "courrier_historique" ADD COLUMN IF NOT EXISTS "acteur_nom" VARCHAR(150);
ALTER TABLE "courrier_historique" ADD COLUMN IF NOT EXISTS "structure_code" VARCHAR(20);
ALTER TABLE "courrier_historique" ADD COLUMN IF NOT EXISTS "portee" VARCHAR(12) NOT NULL DEFAULT 'STRUCTURE';  -- STRUCTURE | CIRCUIT | ACTEUR | ADMIN
ALTER TABLE "courrier_historique" ADD COLUMN IF NOT EXISTS "circuit_account_id" BIGINT;                         -- responsable propriétaire du circuit privé
ALTER TABLE "courrier_historique" ADD COLUMN IF NOT EXISTS "description_privee" TEXT;                           -- détails réservés au circuit
ALTER TABLE "courrier_historique" ADD COLUMN IF NOT EXISTS "contexte" JSONB;
ALTER TABLE "courrier_historique" ADD COLUMN IF NOT EXISTS "idem_key" VARCHAR(80);
ALTER TABLE "courrier_notifications" ADD COLUMN IF NOT EXISTS "account_id" BIGINT;
ALTER TABLE "courrier_notifications" ADD COLUMN IF NOT EXISTS "type_alerte" VARCHAR(30);
ALTER TABLE "courrier_notifications" ADD COLUMN IF NOT EXISTS "dedup_key" VARCHAR(100);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_courrier_reponses_auteur_account') THEN ALTER TABLE "courrier_reponses" ADD CONSTRAINT "fk_courrier_reponses_auteur_account" FOREIGN KEY ("auteur_account_id") REFERENCES "federation_accounts"("id") ON DELETE RESTRICT; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_courrier_reponses_mission') THEN ALTER TABLE "courrier_reponses" ADD CONSTRAINT "fk_courrier_reponses_mission" FOREIGN KEY ("mission_id") REFERENCES "courrier_missions"("id") ON DELETE RESTRICT; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='uq_courrier_reponses_version') THEN ALTER TABLE "courrier_reponses" ADD CONSTRAINT "uq_courrier_reponses_version" UNIQUE ("courrier_id","version"); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_courrier_corrections_account') THEN ALTER TABLE "courrier_corrections" ADD CONSTRAINT "fk_courrier_corrections_account" FOREIGN KEY ("account_id") REFERENCES "federation_accounts"("id") ON DELETE RESTRICT; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_courrier_validations_account') THEN ALTER TABLE "courrier_validations" ADD CONSTRAINT "fk_courrier_validations_account" FOREIGN KEY ("account_id") REFERENCES "federation_accounts"("id") ON DELETE RESTRICT; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_courrier_envois_account') THEN ALTER TABLE "courrier_envois" ADD CONSTRAINT "fk_courrier_envois_account" FOREIGN KEY ("account_id") REFERENCES "federation_accounts"("id") ON DELETE RESTRICT; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_courrier_archives_account') THEN ALTER TABLE "courrier_archives" ADD CONSTRAINT "fk_courrier_archives_account" FOREIGN KEY ("account_id") REFERENCES "federation_accounts"("id") ON DELETE RESTRICT; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_courrier_pj_account') THEN ALTER TABLE "courrier_pieces_jointes" ADD CONSTRAINT "fk_courrier_pj_account" FOREIGN KEY ("account_id") REFERENCES "federation_accounts"("id") ON DELETE RESTRICT; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_courrier_historique_account') THEN ALTER TABLE "courrier_historique" ADD CONSTRAINT "fk_courrier_historique_account" FOREIGN KEY ("account_id") REFERENCES "federation_accounts"("id") ON DELETE RESTRICT; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='uq_courrier_historique_idem') THEN ALTER TABLE "courrier_historique" ADD CONSTRAINT "uq_courrier_historique_idem" UNIQUE ("idem_key"); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_courrier_notifications_account') THEN ALTER TABLE "courrier_notifications" ADD CONSTRAINT "fk_courrier_notifications_account" FOREIGN KEY ("account_id") REFERENCES "federation_accounts"("id") ON DELETE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='uq_courrier_notifications_dedup') THEN ALTER TABLE "courrier_notifications" ADD CONSTRAINT "uq_courrier_notifications_dedup" UNIQUE ("dedup_key"); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ck_courrier_historique_portee') THEN ALTER TABLE "courrier_historique" ADD CONSTRAINT "ck_courrier_historique_portee" CHECK ("portee" IN ('STRUCTURE','CIRCUIT','ACTEUR','ADMIN')); END IF;
END $$;
CREATE INDEX IF NOT EXISTS "idx_courrier_historique_courrier_date" ON "courrier_historique" ("courrier_id","created_at");
CREATE INDEX IF NOT EXISTS "idx_courrier_notifications_account" ON "courrier_notifications" ("account_id","lu");

/* 7. Intangibilité : historique, versions de réponse, pièces officielles, missions et courriers ne se modifient/suppriment pas ordinairement.
      Seule une session ayant positionné app.courrier_superadmin='1' (API, Super Administrateur + motif + confirmation) peut lever ce verrou. */
CREATE OR REPLACE FUNCTION courrier_guard_delete() RETURNS trigger AS $$
BEGIN
  IF COALESCE(current_setting('app.courrier_superadmin', true), '') = '1' THEN RETURN OLD; END IF;
  RAISE EXCEPTION 'Suppression interdite sur % : archivez ou mettez en quarantaine (Super Administrateur uniquement).', TG_TABLE_NAME USING ERRCODE = '42501';
END; $$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION courrier_guard_immutable() RETURNS trigger AS $$
BEGIN
  IF COALESCE(current_setting('app.courrier_superadmin', true), '') = '1' THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'Modification interdite sur % (enregistrement inaltérable).', TG_TABLE_NAME USING ERRCODE = '42501';
END; $$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION courrier_guard_versions() RETURNS trigger AS $$
BEGIN
  -- Une version de réponse conserve son contenu ; seuls le statut et les dates de décision évoluent.
  IF NEW.contenu IS DISTINCT FROM OLD.contenu OR NEW.version IS DISTINCT FROM OLD.version OR NEW.courrier_id IS DISTINCT FROM OLD.courrier_id THEN
    IF COALESCE(current_setting('app.courrier_superadmin', true), '') <> '1' THEN
      RAISE EXCEPTION 'Une version de réponse ne peut pas être modifiée : créez une nouvelle version.' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END; $$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS trg_courrier_historique_nodel ON "courrier_historique";
CREATE TRIGGER trg_courrier_historique_nodel BEFORE DELETE ON "courrier_historique" FOR EACH ROW EXECUTE FUNCTION courrier_guard_delete();
DROP TRIGGER IF EXISTS trg_courrier_historique_noupd ON "courrier_historique";
CREATE TRIGGER trg_courrier_historique_noupd BEFORE UPDATE ON "courrier_historique" FOR EACH ROW EXECUTE FUNCTION courrier_guard_immutable();
DROP TRIGGER IF EXISTS trg_courrier_reponses_nodel ON "courrier_reponses";
CREATE TRIGGER trg_courrier_reponses_nodel BEFORE DELETE ON "courrier_reponses" FOR EACH ROW EXECUTE FUNCTION courrier_guard_delete();
DROP TRIGGER IF EXISTS trg_courrier_reponses_ver ON "courrier_reponses";
CREATE TRIGGER trg_courrier_reponses_ver BEFORE UPDATE ON "courrier_reponses" FOR EACH ROW EXECUTE FUNCTION courrier_guard_versions();
DROP TRIGGER IF EXISTS trg_courrier_missions_nodel ON "courrier_missions";
CREATE TRIGGER trg_courrier_missions_nodel BEFORE DELETE ON "courrier_missions" FOR EACH ROW EXECUTE FUNCTION courrier_guard_delete();
DROP TRIGGER IF EXISTS trg_courriers_nodel ON "courriers";
CREATE TRIGGER trg_courriers_nodel BEFORE DELETE ON "courriers" FOR EACH ROW EXECUTE FUNCTION courrier_guard_delete();
DROP TRIGGER IF EXISTS trg_courrier_pj_nodel ON "courrier_pieces_jointes";
CREATE TRIGGER trg_courrier_pj_nodel BEFORE DELETE ON "courrier_pieces_jointes" FOR EACH ROW EXECUTE FUNCTION courrier_guard_delete();
DROP TRIGGER IF EXISTS trg_courrier_archives_nodel ON "courrier_archives";
CREATE TRIGGER trg_courrier_archives_nodel BEFORE DELETE ON "courrier_archives" FOR EACH ROW EXECUTE FUNCTION courrier_guard_delete();
DROP TRIGGER IF EXISTS trg_courrier_corrections_nodel ON "courrier_corrections";
CREATE TRIGGER trg_courrier_corrections_nodel BEFORE DELETE ON "courrier_corrections" FOR EACH ROW EXECUTE FUNCTION courrier_guard_delete();
DROP TRIGGER IF EXISTS trg_courrier_validations_nodel ON "courrier_validations";
CREATE TRIGGER trg_courrier_validations_nodel BEFORE DELETE ON "courrier_validations" FOR EACH ROW EXECUTE FUNCTION courrier_guard_delete();
DROP TRIGGER IF EXISTS trg_courrier_envois_nodel ON "courrier_envois";
CREATE TRIGGER trg_courrier_envois_nodel BEFORE DELETE ON "courrier_envois" FOR EACH ROW EXECUTE FUNCTION courrier_guard_delete();

/* 8. Séquences de numérotation (entrée / départ) sans collision, par structure et par année */
CREATE TABLE IF NOT EXISTS "courrier_sequences" (
  "structure_code" VARCHAR(20) NOT NULL,
  "kind" VARCHAR(10) NOT NULL,           -- ENTREE | DEPART
  "annee" INTEGER NOT NULL,
  "dernier" INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY ("structure_code","kind","annee"),
  CONSTRAINT "ck_courrier_sequences_kind" CHECK ("kind" IN ('ENTREE','DEPART'))
);
COMMENT ON TABLE "courrier_sequences" IS 'Compteurs de numérotation du courrier (entrée/départ) par structure et par année';


/* 9. Catalogue des permissions du circuit (nom, description, périmètre, catégorie) — 54 droits cochables individuellement */
INSERT INTO "permissions" ("code","label","module","description","scope","category") VALUES
('courrier.consulter_entrants','Consulter les courriers entrants','courrier','Voir le registre des courriers entrants de sa structure.','structure','Réception'),
('courrier.enregistrer_entrant','Enregistrer un courrier entrant','courrier','Saisir un courrier reçu (expéditeur, objet, pièces).','structure','Réception'),
('courrier.accuser_reception','Accuser réception','courrier','Confirmer officiellement la réception du courrier.','structure','Réception'),
('courrier.numeroter_entrant','Numéroter un courrier entrant','courrier','Générer le numéro unique d''entrée.','structure','Réception'),
('courrier.orienter','Orienter un courrier','courrier','Transmettre au Président, au Secrétaire ou au Trésorier.','structure','Réception'),
('courrier.consulter_envoyes','Consulter les courriers envoyés','courrier','Voir les courriers sortants de son circuit.','service','Rédaction'),
('courrier.rediger','Rédiger un courrier','courrier','Créer un courrier sortant ou une réponse.','service','Rédaction'),
('courrier.modifier_brouillon','Modifier un brouillon','courrier','Modifier un courrier non encore validé.','service','Rédaction'),
('courrier.joindre_pieces','Joindre des pièces','courrier','Ajouter des pièces jointes autorisées.','service','Rédaction'),
('courrier.transmettre','Transmettre un document','courrier','Faire avancer le document vers la personne suivante.','service','Circuit'),
('courrier.recevoir_document','Recevoir un document','courrier','Recevoir un document dans son espace personnel.','service','Circuit'),
('courrier.consulter_confie','Consulter un document confié','courrier','Lire les documents qui vous sont confiés.','service','Circuit'),
('courrier.ajouter_observations','Ajouter des observations','courrier','Consigner des observations sur un dossier.','service','Circuit'),
('courrier.donner_instructions','Donner des instructions','courrier','Instruire le collaborateur chargé du traitement.','service','Circuit'),
('courrier.confier_traitement','Confier un traitement','courrier','Créer une mission de traitement pour un collaborateur.','service','Circuit'),
('courrier.fixer_delai','Fixer un délai','courrier','Définir 24 h, 48 h, 72 h ou un délai personnalisé.','service','Circuit'),
('courrier.modifier_delai','Modifier un délai autorisé','courrier','Modifier l''échéance d''une mission de son circuit.','service','Circuit'),
('courrier.soumettre_approbation','Soumettre un travail pour approbation','courrier','Renvoyer le travail au responsable.','service','Circuit'),
('courrier.valider','Valider un document','courrier','Approuver le travail soumis.','service','Décision'),
('courrier.amender','Amender un document','courrier','Demander des modifications précises (cycle répétable).','service','Décision'),
('courrier.refuser','Refuser un travail','courrier','Refuser avec motif obligatoire : reprise complète.','service','Décision'),
('courrier.reprendre','Reprendre un dossier','courrier','Retirer une mission à son collaborateur.','service','Décision'),
('courrier.reaffecter','Réaffecter un document','courrier','Confier le dossier à un autre collaborateur de son périmètre.','service','Décision'),
('courrier.autoriser_prolongation','Autoriser une prolongation','courrier','Accorder ou refuser une demande de prolongation.','service','Décision'),
('courrier.signer','Signer un courrier','courrier','Apposer la signature officielle sur le courrier validé.','service','Expédition'),
('courrier.expedier','Expédier un courrier','courrier','Expédier le courrier définitif.','service','Expédition'),
('courrier.remise_main_propre','Enregistrer une remise en main propre','courrier','Consigner une remise physique avec preuve.','service','Expédition'),
('courrier.envoyer_email','Envoyer par e-mail','courrier','Envoyer le courrier signé par courrier électronique.','service','Expédition'),
('courrier.accuser_sortie','Accuser réception d''une sortie','courrier','Confirmer la remise ou l''expédition d''un courrier sortant.','structure','Expédition'),
('courrier.consulter_archives','Consulter les archives','courrier','Lire les documents archivés et leurs métadonnées (lecture seule).','structure','Archives'),
('courrier.archiver','Archiver un document','courrier','Classer un courrier terminé aux archives.','service','Archives'),
('courrier.consulter_statistiques','Consulter les statistiques','courrier','Voir les indicateurs du circuit.','structure','Suivi'),
('courrier.consulter_historique','Consulter l''historique autorisé','courrier','Voir les événements relevant de ses autorisations.','service','Suivi'),
('courrier.superviser','Superviser un circuit','courrier','Suivre le circuit de ses collaborateurs.','service','Suivi'),
('courrier.debloquer','Débloquer un circuit','courrier','Débloquer un dossier de son service.','service','Suivi'),
('courrier.voir_missions_collaborateurs','Voir les missions confiées à ses collaborateurs','courrier','Liste des missions de ses collaborateurs.','service','Supervision'),
('courrier.voir_echeances_collaborateurs','Voir les échéances de ses collaborateurs','courrier','Délais et temps restant.','service','Supervision'),
('courrier.voir_retards_service','Voir les retards de son service','courrier','Retards de ses propres collaborateurs uniquement.','service','Supervision'),
('courrier.reprendre_mission','Reprendre une mission confiée','courrier','Reprendre à son compte une mission en retard ou bloquée.','service','Supervision'),
('courrier.reaffecter_mission','Réaffecter une mission à un autre collaborateur','courrier','Réattribuer avec motif et nouveau délai.','service','Supervision'),
('courrier.consulter_motifs_refus','Consulter les motifs de refus','courrier','Lire les motifs de refus de son circuit.','service','Supervision'),
('courrier.consulter_observations_circuit','Consulter les observations de son propre circuit','courrier','Observations et instructions de son circuit.','service','Supervision'),
('courrier.consulter_versions','Consulter les versions successives','courrier','Versions des documents dont on est responsable.','service','Supervision'),
('courrier.sa_visibilite_globale','Visibilité globale','courrier','Voir tous les courriers de toutes les structures.','global','Super Administrateur'),
('courrier.sa_suivi_global','Suivi global de tous les documents','courrier','Position, détenteur, délais, historique.','global','Super Administrateur'),
('courrier.sa_gerer_affectations','Gestion de toutes les affectations','courrier','Retirer, suspendre, modifier une affectation.','global','Super Administrateur'),
('courrier.sa_reaffecter_interservices','Réaffectation interservices','courrier','Réaffecter entre services d''une même structure.','global','Super Administrateur'),
('courrier.sa_reaffecter_interstructures','Réaffectation interstructures','courrier','Réaffecter vers une autre structure.','global','Super Administrateur'),
('courrier.sa_gerer_permissions','Gestion de toutes les permissions','courrier','Cocher / décocher les droits de chaque utilisateur.','global','Super Administrateur'),
('courrier.sa_debloquer_tous','Déblocage de tous les circuits','courrier','Débloquer tout dossier.','global','Super Administrateur'),
('courrier.sa_consulter_audit','Consultation de tous les journaux d''audit','courrier','Historique complet.','global','Super Administrateur'),
('courrier.sa_gerer_archives','Gestion des archives','courrier','Administrer les archives.','global','Super Administrateur'),
('courrier.sa_gerer_utilisateurs','Gestion des utilisateurs et des accès','courrier','Rôles et rattachements du circuit.','global','Super Administrateur'),
('courrier.sa_suppression_controlee','Suppression exceptionnelle et contrôlée','courrier','Mise en quarantaine avec justification et confirmation renforcée.','global','Super Administrateur')
ON CONFLICT ("code") DO UPDATE SET "label"=EXCLUDED."label", "description"=EXCLUDED."description", "scope"=EXCLUDED."scope", "category"=EXCLUDED."category";

/* 10. Droits de la base : le rôle applicatif ne peut PAS supprimer dans le circuit (défense en profondeur, en plus des déclencheurs) */
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='gegiss_app') THEN
    EXECUTE 'REVOKE DELETE ON "courriers","courrier_historique","courrier_reponses","courrier_corrections","courrier_validations","courrier_envois","courrier_archives","courrier_pieces_jointes" FROM gegiss_app';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE ON "courrier_missions","courrier_sequences" TO gegiss_app';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='gegiss_ro') THEN
    EXECUTE 'GRANT SELECT ON "courrier_missions","courrier_sequences" TO gegiss_ro';
  END IF;
END $$;


/* 11. Compatibilité avec l'isolation par église (05, optionnelle) : les courriers du circuit Fédération ↔ Union n'ont pas d'église
       (church_id NULL) ; ils sont réservés par l'API (structure + rôle + droits). Sans cette règle, le rôle applicatif ne pourrait pas les lire. */
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='gegiss_app') THEN
    EXECUTE 'DROP POLICY IF EXISTS rls_courrier_federal ON "courriers"';
    EXECUTE 'CREATE POLICY rls_courrier_federal ON "courriers" TO gegiss_app USING ("church_id" IS NULL AND "structure_proprietaire" IS NOT NULL) WITH CHECK ("church_id" IS NULL AND "structure_proprietaire" IS NOT NULL)';
  END IF;
END $$;

COMMIT;
