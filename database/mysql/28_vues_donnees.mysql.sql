-- GEGISS V1.106 — Vues lisibles (MySQL/MariaDB). NON EXÉCUTÉ : à valider avant tout usage.
START TRANSACTION;
CREATE OR REPLACE VIEW `v_donnees` AS
SELECT r.church_id, c.nom AS eglise, r.coll, r.rid,
       COALESCE(JSON_UNQUOTE(JSON_EXTRACT(r.data,'$.nom')), JSON_UNQUOTE(JSON_EXTRACT(r.data,'$.titre')), JSON_UNQUOTE(JSON_EXTRACT(r.data,'$.name'))) AS nom,
       r.data, r.created_at, r.updated_at
FROM app_records r JOIN churches c ON c.id = r.church_id;
-- École du Sabbat — classes
CREATE OR REPLACE VIEW `v_ecole_classes` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'ecoClasses';
-- École du Sabbat — visiteurs
CREATE OR REPLACE VIEW `v_ecole_visiteurs` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'ecoVisiteurs';
-- École du Sabbat — rapports
CREATE OR REPLACE VIEW `v_ecole_rapports` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'ecoRapports';
-- J.A. — clubs
CREATE OR REPLACE VIEW `v_ja_clubs` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'jaClubDefs';
-- J.A. — membres des clubs
CREATE OR REPLACE VIEW `v_ja_membres` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'jaMembres';
-- J.A. — présences
CREATE OR REPLACE VIEW `v_ja_presences` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'jaPres';
-- Musique — chorales
CREATE OR REPLACE VIEW `v_musique_chorales` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'musChoeurs';
-- Musique — choristes
CREATE OR REPLACE VIEW `v_musique_choristes` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'choChoristes';
-- Musique — présences
CREATE OR REPLACE VIEW `v_musique_presences` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'choPresences';
-- Musique — répertoires
CREATE OR REPLACE VIEW `v_musique_repertoire` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'choList';
-- Cultes
CREATE OR REPLACE VIEW `v_cultes` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'cultes';
-- Secrétariat — documents
CREATE OR REPLACE VIEW `v_secretariat_documents` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'docs';
-- Secrétariat — courriers
CREATE OR REPLACE VIEW `v_secretariat_courriers` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'corr';
-- Départements
CREATE OR REPLACE VIEW `v_departements` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'depts';
-- Comité
CREATE OR REPLACE VIEW `v_comite` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'comite';
-- Anciens d’église
CREATE OR REPLACE VIEW `v_anciens` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'anciens';
-- Biens
CREATE OR REPLACE VIEW `v_biens` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'biens';
-- Budget
CREATE OR REPLACE VIEW `v_budget` AS SELECT church_id, eglise, rid, nom, data, created_at, updated_at FROM `v_donnees` WHERE coll = 'budget';
COMMIT;
