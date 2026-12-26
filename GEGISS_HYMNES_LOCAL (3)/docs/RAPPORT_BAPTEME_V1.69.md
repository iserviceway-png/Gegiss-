# Rapport — fusion du module Baptême et liaison avec Membres (V1.69)

Environnement de test uniquement. Rien déployé en production. Base : PostgreSQL. **MySQL : écrit, jamais exécuté.**
Sauvegardes avant modification (vérifiées) : `backups/avant-bapteme-20261113.tgz`, `avant-bapteme-base-gegiss_t-20261113.sql.gz`, `avant-bapteme.sha256`. Toutes les anciennes sauvegardes sont intactes.

## Réserve préalable
Le « document décrivant la nouvelle organisation » n'a pas été reçu : seule la mission l'a été. La structure a été construite à partir de la mission (sections 2 à 6). Si le document contient d'autres rubriques, elles s'ajouteront sans rien retirer.

## A. Anciennes fonctionnalités conservées
Registre des baptisés avec ses 7 rubriques (nom, date, âge, pasteur, observation, membre actif, église), formulaire, liste, impression, filtres, corbeille, rapports fédéraux/UCO (comptage unique des baptisés), archive de transfert, parcours/étapes de suivi, liste de contrôle « Baptême » des cérémonies, droits `bapteme` existants. Les enregistrements historiques ne sont pas réécrits (test : ancien baptisé et sa fiche membre identiques avant/après toutes les opérations).
Seuls changements de comportement existant, demandés par la mission ou autorisés : (1) l'enregistrement d'un baptisé ne crée/modifie plus de membre par le nom ; (2) libellé « Âge » → « Années depuis le baptême » (amélioration B) ; (3) date de baptême future et doublon exact (même nom, date, église) refusés ; (4) texte d'aide mis à jour.

## B. Nouvelles fonctionnalités
Tableau de bord (chiffres réels), liste des baptisés avec recherche/filtres, fiche individuelle avec historique administratif, candidats (tous les champs demandés), préparation spirituelle et leçons, validation, cérémonies, confirmation du baptême célébré, enregistrement définitif (référence `BAP-AAAA-NNN`), intégration aux membres (rattachement ou création, avec confirmation), certificat (n° + document PDF/JPG/PNG ≤ 700 Ko), rapport de doublons (A–D autorisées : droits fins, libellé âge, reprise serveur, rapport de doublons), API serveur, onglet Serveur.
Choix du rattachement à un membre existant : confirmation par l'utilisateur (recommandation retenue, aucune préférence exprimée).

## C. Fichiers modifiés / ajoutés
Modifiés : `public_html/index.html` (4 retraits ciblés + bloc d'extension ajouté en fin de fichier), `security/nginx/gegiss.conf`, `env-templates/gegiss.nginx.conf`, `tests/run_tests.sh`, `docs/INSTALLATION.md`, `README.md`, `docs/REGISTRE_ANOMALIES.md`.
Ajoutés : `public_html/api/baptemes.php`, `database/{postgres,mysql}/13_bapteme_dossier*.sql`, `docs/BAPTEME_INVENTAIRE_AVANT_FUSION.md`, `docs/BAPTEME_V1.69.md`, `docs/RAPPORT_BAPTEME_V1.69.md`, 4 tests.

## D. Tables et relations
Une seule table serveur : `baptisms` (existante). Ajouts nullables : `reference`, `baptism_type`, `dossier_status`, `integrated_at`. Relation `baptisms.member_id → members.id` (existante, `ON DELETE SET NULL`) désormais alimentée ; index uniques : un dossier par membre, référence unique par église, identifiant d'origine unique par église ; déclencheur d'audit. Côté application : `membreId` ↔ `baptId`. Pas de seconde source de vérité.

## E. Migrations
`13_bapteme_dossier` : appliquée sur la base de test (PostgreSQL), rejouable, réversible (`.down`), sans modification de données (empreinte identique). MySQL/MariaDB : script écrit (colonnes, index, 3 déclencheurs), audit statique sans anomalie, **non exécuté**. Aucune migration de données historiques.

## F. Tests réalisés (PostgreSQL, navigateur réel Chromium)
- `bapteme_serveur.test.js` : 39/39 (droits, validation, doublons, cloisonnement entre églises, lien unique, aucune cascade, journal) ; rejoué avec le rôle à sécurité par ligne (RLS) : 39/39.
- `bapteme_flux.test.js` : 58/58 (mode local : inscription, préparation, leçons, validation, cérémonie, confirmation, dossier, intégration nouveau membre, rattachement à un membre existant, prévention des doublons, double soumission, données incomplètes, tentative sur personne déjà intégrée, recherche, historique, tableau de bord, doublons, certificat, permissions, suppressions sans cascade, ancien enregistrement intact).
- `bapteme_serveur.test.js` (navigateur + serveur) : 18/18 (envoi, lien serveur, rattachement, échec réseau puis reprise, envois répétés, reprise rejouée, suppression).
- `test_migration13.sh` : 12/12.
- Non-régression complète (migrations rejouées sur base neuve, toutes les suites serveur et navigateur existantes) : **TOUS LES TESTS RÉUSSIS** (11 suites serveur, restauration 26/26, migration 12/12, audit MySQL statique 0 anomalie, liste blanche nginx 0 anomalie, 11 suites navigateur existantes + 3 nouvelles). Trace : `docs/preuves/non_regression_bapteme_20261113.txt`.

## G. Bugs corrigés
BA1–BA6 du registre (dont : `baptemes.php` absent de la liste blanche nginx, trouvé par le test d'allowlist ; référence effacée par une mise à jour sans référence, trouvé par mon test serveur).

## H. Non exécuté / non prouvé
MySQL (aucun serveur). Droits fins appliqués côté application seulement (N7). Certificats non envoyés au serveur (N8). Statistiques fédérées existantes : code inchangé, vérifiées seulement par cohérence du tableau de bord avec le registre, pas par un test dédié des rapports fédérés. Clics réels à la souris sur « double clic » : testés par appels rapprochés des fonctions (le garde-fou global existant de l'application s'ajoute). Pas de déploiement en production.

## I. Risques et points à approuver
1. N7 : étendre le serveur pour appliquer aussi les 3 droits fins (touche au système de rôles : à autoriser séparément).
2. N8 : envoi des certificats au serveur (stockage de fichiers à concevoir).
3. N9 : anciens baptêmes liés par le nom dans le passé : conservés ; doublons éventuels seulement signalés (onglet « Doublons »), fusion à décider cas par cas.
4. Reprise serveur des dossiers existants : à lancer par un administrateur (onglet Serveur) après vérification à blanc.
5. Validation MySQL toujours en attente (batterie prête) ; Q2 et option 2 non touchés.

## J. Baptême et Membres fonctionnent-ils ensemble ?
Oui, en PostgreSQL de test : prouvé par les 58 + 18 + 39 contrôles ci-dessus (une personne = une fiche membre + un dossier baptismal lié ; aucun second membre ; informations administratives du membre inchangées ; suppression de l'un sans effet sur l'autre). Pas prouvé en MySQL ni en production.
