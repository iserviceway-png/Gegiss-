# Module Baptême — inventaire et analyse avant fusion (Phase 1)

Date : 2026-11-13. Aucune modification de code, de base ou de données n'a été faite pour cette mission.
Sauvegarde préalable : `/home/claude/work/backups/avant-bapteme-20261113.tgz` (+ dump `avant-bapteme-base-gegiss_t-20261113.sql.gz`, `avant-bapteme.sha256`). Vérifiée : lecture de l'archive, `gunzip -t`, sha256, restauration du dump dans une base temporaire (179 tables), puis suppression de cette base.

## 1. Transcription de la structure existante (telle quelle)

### 1.1 Formulaire et liste Baptême (`public_html/index.html`, l.780)
```js
bapteme:{c:'bapteme',t:'Baptême',
 f:[['nom','Nom du baptisé'],['date','Date baptisé','date'],['age','Âge'],['pasteur','Nom du Pasteur'],
    ['observation','Observation','area'],['actif','Membre actif de l’église',['Oui','Non']],['eglise','Nom de l’église']],
 cols:['nom','date','age','pasteur','observation','actif','eglise']}
```
- Collection client : `db.bapteme` (tableau, créé par `dflt()` l.316 et forcé à l'existence l.5643/5922).
- Liste : `list('bapteme')` (l.792) avec compteur « N baptisé(s) », bouton « + Ajouter » (si droit `add`), bouton ✎ (si droit `edit`).
- Formulaire : `frm('bapteme')` (l.793) ; l'âge est en lecture seule et calculé par `ageFromBapt(date)` (l.788 : nombre d'années écoulées entre la date de baptême et aujourd'hui).
- Enregistrement : `sv('bapteme')` (l.802) : calcule `age`, met `actif='Oui'` par défaut, `eglise=curEgl()` si vide, puis cherche un membre de même nom (`ensNorm`) dans la même église : s'il existe, met à jour `bapt`, `age`, `statut='Membre'`, `egl` ; sinon crée un membre (`statut:'Membre'`, sexe/catégorie vides).
- Menu : entrée « Baptême » (icône 💧, module `bapteme`, groupe « Église »), texte d'aide l.7682, bouton rapide « Enregistrer un baptisé » (l.8081).

### 1.2 Synchronisation Baptême → Membres existante (l.4621–4632, « Extensions 10 »)
`window.syncBaptises()` s'exécute à chaque ouverture des vues `membres`/`bapteme`, à chaque `sv('bapteme')` et au chargement : pour chaque baptisé, clé de nom = mots normalisés triés ; fiche membre de la même église avec la même clé → complète `bapt` et pose `baptId` ; sinon crée un membre (`uid10()`, `fromBapteme:true`, `baptId`, statut `Membre` ou `Inactif` selon « actif »). Aucune étape d'intégration administrative distincte.

### 1.3 Autres endroits qui lisent ou embarquent `db.bapteme`
| Zone | Lignes (index.html) | Usage |
|---|---|---|
| Impression de la liste | 9719–9761 | `bapTable` / `v25BapPrint`, filtre période et église |
| Archive d'un membre transféré | 10032–10049 | copie les baptêmes du même nom dans `archMembres.baptemes` |
| Parcours / chronologie d'un membre | 15789–15800 | événement « Baptême — Registre des baptêmes » (lit aussi `b.lieu`, champ absent du formulaire) |
| Étapes de suivi | 15789–15800, 16133, 16207 | étape « Préparation au baptême », statut de suivi « Intégré (en préparation au baptême) » |
| Cérémonies (module Cultes/Cérémonies) | 16111–16114, 16268 | liste de contrôle « Baptême » ; le texte renvoie aux fiches/certificats « du module Baptême existant » |
| Dossier de transfert | 17868–17946 | embarque la fiche et le registre de baptême |
| Rapports fédéraux / UCO | 2816–2829, 20087, 20158–20231, 20275, 20448 | baptisés comptés une seule fois (id ou nom+date+église), par an, nouveaux de la période |
| Droits | 307–311, 345 | module `bapteme` ; actions `view/add/edit/delete` via `canAct` ; secrétaire l'a par défaut |
| Corbeille / journal | 15598 | catégorie `bapteme` |

### 1.4 Structure Membres (l.781)
```js
membres:{c:'membres',t:'Membres',
 f:[['nom','Nom complet'],['sexe','Sexe',['M','F']],['bapt','Date baptême','date'],['categorie','Catégorie',['Hommes','Femmes','Enfants']],
    ['age','Âge'],['tel','Téléphone'],['adr','Adresse'],['dept','Département','depts'],
    ['statut','Statut',['Membre','Inactif','Transfert demandé','Transféré','Censuré','Radié','Témoignage']],['date','Date d’adhésion','date']],
 cols:['nom','sexe','bapt','categorie','age','tel','dept','statut','date']}
```
Champs supplémentaires portés par la fiche : `baptId`, `fromBapteme`, `censDuree/censDebut/censFin`, `pin`, `active`, etc.

### 1.5 Côté serveur / base (PostgreSQL ; équivalent MySQL présent)
- `members` : `is_baptised`, `baptised_at`, `from_baptism`, `joined_at`, `legacy_id` (UNIQUE), `extra` jsonb. Écrite par `api/membres.php` (champ `bapt` ⇒ `is_baptised`/`baptised_at`).
- `baptisms` : `id, church_id, member_id (FK members, ON DELETE SET NULL), full_name, sex, age, baptism_date, officiant, place, certificate_no, note, extra jsonb, legacy_id (UNIQUE), created_at, updated_at` ; index église+date, member_id ; trigger `updated_at` ; RLS `rls_church` ; droits applicatifs DML.
- **État réel dans `gegiss_t` : `baptisms` = 0 ligne, `members` = 90.** Aucune API n'écrit dans `baptisms` ; seul `api/rapports.php` (`rp_baptises`) la lit. `trg_members_audit` existe sur `members`, aucun trigger d'audit sur `baptisms`.
- Les baptêmes du formulaire ne vivent donc aujourd'hui que dans le jeu de données client (`db.bapteme`).

## 2. Écart entre la mission et l'existant

| Fonction citée dans la mission | État constaté |
|---|---|
| Registre des baptisés (nom, date, âge, pasteur, observation, actif, église) | **Présent** |
| Tableau de bord Baptême, liste des candidats, inscription de candidats (postnom, prénom, sexe, naissance, résidence, téléphone, responsable du suivi, désir exprimé, origine), suivi spirituel, leçons, validation, programmation de cérémonie propre au module, certificats, historique propre | **Absents du module Baptême.** Seuls existent : l'étape « Préparation au baptême » dans le parcours de suivi, la liste de contrôle « Baptême » du module Cérémonies, la colonne `certificate_no` (serveur) et les rapports/impression. |
| Intégration Baptême → Membres | **Présente mais automatique et par nom** (voir 1.2) |
| « Document que je viens de fournir » | **Non reçu** : seule la mission est jointe. Les cahiers des charges précédents ne contiennent que les règles de statistiques des baptisés (comptage unique, vraies données, date et église du baptême). |

Je ne peux donc pas « conserver » des rubriques de candidats qui n'existent pas ; elles seraient à créer, en complément, sans toucher à l'ancien registre.

## 3. Anomalies et risques constatés (non corrigés)
1. Rapprochement par nom : deux homonymes dans la même église sont fusionnés ; une orthographe différente crée un doublon. Deux chemins différents (`sv` avec `ensNorm`, `syncBaptises` avec `nameKey`) peuvent donner des résultats différents.
2. Tout baptisé enregistré devient immédiatement « Membre » : contraire à la règle « pas de membre définitif sans intégration administrative ».
3. Le lien n'est qu'un `baptId` côté client ; pas de relation fiable ; `baptisms.member_id` n'est jamais rempli.
4. `ageFromBapt` calcule le temps écoulé depuis le baptême mais s'affiche comme « Âge ».
5. La chronologie lit `b.lieu` ; le formulaire n'a pas ce champ (`place` côté serveur).
6. Données Baptême côté client uniquement (risque H1 déjà au registre) ; `baptisms` serveur vide ⇒ les rapports serveur donnent 0.
7. Droits : seulement `view/add/edit/delete` ; rien pour valider, enregistrer définitivement ou intégrer.
8. Pas de journal d'audit serveur sur `baptisms`.

## 4. Plan proposé (à autoriser — rien n'est exécuté)

**Conservé tel quel** : les 7 champs et le formulaire du registre, la liste, l'impression, le menu et les droits actuels, les rapports/UCO, l'archive et le dossier de transfert, les identifiants de membres, toutes les données historiques (aucun enregistrement existant n'est réécrit).

**Fusionné (une seule source de vérité)** : la collection `db.bapteme` reste le registre ; chaque enregistrement reçoit des champs *additifs* facultatifs : `ref` (référence du dossier), `etape` (candidat → préparation → validé → programmé → célébré → enregistré définitivement → intégré), `lieu`, `type`, `certificat`, `membreId`, historique des étapes. Les enregistrements anciens sans `etape` sont lus comme « enregistré » sans être modifiés. Côté serveur, la table `baptisms` existante (déjà liée à `members`) est utilisée ; pas de seconde table.

**Modifications techniques prévues**
1. Remplacer le rapprochement par nom par un lien par identifiant (`membreId` ↔ `baptId`) ; à l'intégration, recherche d'une fiche existante (nom normalisé + église + date de naissance/téléphone si connus) avec confirmation humaine en cas de doute ; rattachement sans écraser les champs administratifs.
2. Intégration comme membre = action distincte, explicite, protégée contre le double clic et la répétition (idempotente).
3. Nouvelles vues dans le module Baptême : tableau de bord (chiffres réels), liste des baptisés avec filtres, fiche individuelle, candidats (nouvelle sous-structure avec les champs que vous citez), préparation/leçons, validation, programmation.
4. Migration serveur additive et réversible (colonnes facultatives ou `extra`, index, trigger d'audit sur `baptisms`), PostgreSQL d'abord ; MySQL écrit mais non validé.
5. Endpoint serveur d'écriture/lecture des baptêmes avec validation côté serveur, journalisation et permissions.

**Améliorations supplémentaires proposées (chacune soumise à votre accord)**
- A. Droits fins `valider`, `enregistrer définitivement`, `intégrer aux membres` (touche au système de rôles : demande une autorisation explicite). Risque : changement de ce que voient les comptes existants ; défaut proposé = admin/pasteur/secrétaire comme aujourd'hui.
- B. Libellé de la colonne « Âge » : le renommer ou le corriger (problème 4). Risque : changement visible.
- C. Reprise des baptêmes déjà saisis vers `baptisms` côté serveur (problème 6). Touche aux données historiques : uniquement par copie, sur votre autorisation.
- D. Cas des doublons déjà présents (membres créés par l'ancienne synchronisation) : rapport de détection seulement, sans fusion automatique.

**Tests prévus** : ceux de la section 10 de la mission, plus non-régression complète, sur PostgreSQL de test uniquement.

**Décisions nécessaires** : voir le message de présentation.
