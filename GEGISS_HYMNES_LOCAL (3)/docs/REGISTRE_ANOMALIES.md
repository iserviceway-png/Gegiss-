# GEGISS — Registre des anomalies et risques ouverts (V1.68, mis à jour le 2026-11-13)

Règle : aucune ligne n'est supprimée tant qu'elle n'est pas corrigée **et** prouvée par un test. Statuts : OUVERT · CORRIGÉ+TESTÉ · NON TESTÉ (code écrit, jamais exécuté dans le milieu cible).

## A. Corrigé et prouvé par test (Étape 0)
| Réf | Sujet | Preuve |
|---|---|---|
| C1 | `membres.legacy_id` partagé entre églises | `etape0_securite.test.js`, migration 10 (PostgreSQL) |
| C2 | Élévation de privilèges via users.php (dominance) | `etape0_securite.test.js` (54) |
| C3 | transactions.php accessible sans session | idem |
| H2, H4, H5 | Journalisation connexion échouée, etc. | idem |
| Hiérarchie | Le Super Administrateur garde tous ses pouvoirs ; l'Administrateur garde ses pouvoirs légitimes | `hierarchie_super_admin.test.js` : 32/32, rôle SQL propriétaire **et** rôle RLS `gegiss_app` |

## B. Risques conservés (demande de validation V1.65, points 2)
| Réf | Gravité | Sujet | Statut |
|---|---|---|---|
| H1 | Haute | Les modules locaux (Finances, Secrétariat, etc.) restent côté navigateur : non protégés côté serveur | OUVERT (migration module par module) |
| H3 | Haute | Jeton d'application partagé (`API_TOKEN`) : porte d'appareil, pas une identité | OUVERT (Étape 4) |
| M1–M7 | Moyenne | Points moyens de l'audit V1.64 (conservés tels que consignés dans `RAPPORT_AUDIT_V1.64.md`) | OUVERT |

## C. Nouveaux constats de la poursuite de l'audit
| Réf | Gravité | Constat | Correction recommandée | Statut |
|---|---|---|---|---|
| R1 | Critique | `relay.php` : clé unique partagée, pas de cloisonnement, écrasement possible | Session de compte + église déduite côté serveur ; propriété par ligne ; lignes historiques conservées « en attente » | **CORRIGÉ+TESTÉ en environnement de test PostgreSQL** (58/58 propriétaire et rôle RLS ; sondes S1–S8 refusées). **Non validé en production** ; reste ouvert pour tout appareil/documentation utilisant l'ancien relais (plus de chemin de synchronisation sans compte) |
| R2 | Critique | `DV.srvBackup` envoyait la base complète en clair au relais ; restauration forgée possible | Sauvegardes chiffrées AES-256-GCM, par église, hors web, restauration en deux temps + sauvegarde de sécurité | **CORRIGÉ+TESTÉ en environnement de test PostgreSQL** (serveur 84/84 propriétaire, 85/85 RLS ; navigateur 12/12 ; scripts de restauration de base 24/24). **Non validé en production ni sous MySQL** |
| D1 | Haute | Pas de RLS sur users, user_sessions, login_attempts, audit_logs, data_trash, user_module_rights, roles, role_permissions | Politiques RLS + tests sur `gegiss_app` | OUVERT |
| D2 | Haute | `gegiss_app` a des droits d'écriture sur roles, role_permissions, security_alerts, users | Réduire les GRANT au strict nécessaire | OUVERT |
| D3 | Moyenne | `FORCE ROW LEVEL SECURITY` absent (le propriétaire contourne) ; `DB_SSLMODE=prefer` | FORCE RLS ; `verify-full` hors socket local | OUVERT |
| U3 | Moyenne | `users.php?a=import_local` : collision possible de `legacy_id` | Unicité par église + test | OUVERT |
| S1 | Moyenne | Script de restauration non transactionnel, sans sauvegarde de sécurité préalable, contrôle sha256 facultatif | Transaction unique + sauvegarde préalable + sha256 obligatoire | CORRIGÉ+TESTÉ (test 24/24, base séparée ; MySQL non transactionnel, non testé) |
| S2 | Moyenne | Phrase secrète de sauvegarde stockée au même endroit que `.env` | Séparer le secret (hors serveur) | PARTIEL : contrôle que la phrase ≠ autres secrets ajouté ; stockage hors serveur à la charge de l'exploitant (documenté) |
| S3 | Moyenne | `rotate-secrets` : effets de bord, laisse un `.env.bak` | Supprimer/protéger la copie ; avertissement | PARTIEL : avertissements ajoutés (FED_TOKEN_SECRET, cartes QR) ; copie `.env.bak` à vérifier |
| S4 | Basse | `setup-db-users` : mot de passe en ligne de commande | Lecture depuis stdin/fichier 0600 | OUVERT |
| S5 | Basse | `create-admin` non audité | Écrire dans audit_logs | OUVERT |
| P1 | Moyenne | Écart entre droits par défaut des rôles côté serveur (seul `admin` a des droits réels) et côté client | Étape 3 (harmonisation) | OUVERT |
| X1 | Moyenne | XSS stocké : dépend de l'échappement côté client ; sonde navigateur non réalisée | Test navigateur dédié | OUVERT |
| T1 | Basse | Rétention de `data_trash` non bornée | Purge planifiée | OUVERT |
| Q1 | Haute | Espace membre : code (PIN 4 chiffres) haché côté client dans la fiche (`m.pinh`), verrouillage côté client, clé QR locale | Corrigé en mode serveur (code 6 chiffres haché serveur, verrou serveur, QR signé serveur) — prouvé par 72 tests serveur + 24 navigateur. Hors mode serveur : ancien comportement conservé (donc risque H1 inchangé) | CORRIGÉ+TESTÉ (mode serveur) |
| Q2 | Basse | `espace_membre.php?a=churches` expose id + nom des églises (jeton d'application + limite par IP) | Remplacer par un code d'église remis avec le code personnel | OUVERT |
| Q3 | Basse | Finances du membre non disponibles côté serveur (message explicite) ; expiration annuelle du QR non reprise | Suivre la migration du module Finances | OUVERT |
| Q4 | Basse | Anciennes cartes `GEG1` refusées en mode serveur (réimpression nécessaire) | Communication aux églises avant bascule | OUVERT |

## D. Non validé — à ne pas considérer comme acquis
- **Nginx** : configurations écrites et testées statiquement (test d'allowlist) ; **non validées** tant qu'un test réel Nginx + PHP-FPM n'a pas été fait (Étape 5).
- **MySQL** : migrations et code compatible écrits, **jamais exécutés** (aucun serveur MySQL disponible). Aucune migration MySQL en production sans sauvegarde vérifiée et autorisation expresse du responsable.
- **Production** : rien n'est déployé ; aucune mise en production sans autorisation.
- Sauvegardes de sécurité conservées intactes : `backups/avant-audit-20261111-0136.tgz`, `avant-audit2-20261111-0855.tgz`, `avant-etape1-20261111-1400.tgz`.

## E. Décisions du responsable (2026-11-12)
- ÉTAPE 1 : validée **conditionnellement** (développement/test uniquement) ; pas une certification de sécurité ni une autorisation de production.
- Code personnel à 6 chiffres confirmé ; procédure de renouvellement : `PROCEDURE_RENOUVELLEMENT_CODES_MEMBRES.md`.
- Q2 : décision **reportée** ; analyse : `ANALYSE_Q2_CODE_EGLISE.md` ; rien modifié.
- R1/R2 : diagnostic prouvé par sondes (`PLAN_ETAPE2_DIAGNOSTIC_R1_R2.md`) ; corrections en attente d'autorisation.
- Toujours ouverts : H1, H3, R1, R2, D1–D3, U3, S1–S5, P1, X1, T1, Q2–Q4 ; Nginx, PHP-FPM, MySQL réel, scan caméra réel et tests de charge **non validés** (les tests PostgreSQL ne valent pas validation MySQL).
- Preuves conservées : `mon-projet-gegiss/docs/preuves/non_regression_etape1_20261112.txt`.
- 2026-11-12 (Étape 2, préparation) : services de test redémarrés et vérifiés ; sondes S1–S8 rejouées (`docs/preuves/sondes_relay_R1_R2_20261112.txt`) → R1 et R2 **toujours critiques, non corrigés** ; sauvegarde `avant-etape2-20261112-0115.tgz` (+ dump base de test) vérifiée par SHA-256 ; les trois sauvegardes précédentes revérifiées intactes. Traitement des appareils sans compte : en attente de votre choix (`OPTIONS_R1_APPAREILS_SANS_COMPTE.md`).

## F. Étape 2 (V1.67) — nouveaux constats et limites (2026-11-12)
| Réf | Gravité | Constat | Statut |
|---|---|---|---|
| R3 | Moyenne | Relais : prise d'identifiant (squatting) | **ATTÉNUÉ+TESTÉ (test PostgreSQL)** : insertion atomique (aucune erreur 500, aucun écrasement), réponse identique « identifiant indisponible » (plus d'oracle sur l'existence/propriétaire), suspension 429 après abus, journalisation. **LIMITE RESTANTE** : le premier écrivain garde l'identifiant ; un tiers connaissant à l'avance l'identifiant futur d'un message peut le bloquer (déni, jamais d'altération). Correction structurelle (identifiants préfixés par l'église) : à décider |
| R4 | Moyenne | Le client marquait « envoyés » des éléments refusés | **CORRIGÉ+TESTÉ** (navigateur 6/6) : le serveur renvoie la liste `accepted` ; seuls ces éléments sont marqués envoyés ; les refusés restent marqués « refusés », non renvoyés en boucle, signalés dans la barre, renvoyés dès modification |
| R5 | Moyenne | Lignes « en attente » : examen par le Super Administrateur | **CORRIGÉ+TESTÉ** : écran « En attente » (Super seulement), propositions non automatiques, confirmation si l'église choisie n'est pas partie prenante, rattachement par lot journalisé, aucune suppression ; le Super ne reçoit plus ces lignes dans sa synchronisation et ne peut plus les réécrire (défaut découvert pendant l'étape) — serveur 82/82, navigateur 11/11 |
| R6 | Basse | `relay_items` sans RLS (cloisonnement uniquement applicatif, testé) | OUVERT |
| R7 | Moyenne | Appareils sans compte serveur : plus de synchronisation (volontaire). Option 2 (jeton d'appareil par église) **à étudier à part, non développée** | OUVERT (décision du responsable) |
| B1 | Moyenne | La restauration n'efface jamais : un retour arrière via la sauvegarde de sécurité remet les valeurs mais ne supprime pas les enregistrements créés par la restauration | LIMITE ASSUMÉE |
| B2 | Haute | Perte de `BACKUP_ENC_KEY` = sauvegardes serveur illisibles ; copie hors serveur indispensable | À la charge de l'exploitant (documenté) |
| B3 | Basse | La rotation de `FED_TOKEN_SECRET` invalide les sessions et les cartes QR des membres | DOCUMENTÉ |
| B4 | Moyenne | Import de fichier en mode serveur pouvant mettre des fiches à la corbeille | **CORRIGÉ+TESTÉ** (navigateur 18/18) : fusion seulement (« Remplacer » absent/refusé), comptes/droits/codes/clés du fichier non importés, fiches existantes non écrasées, membres d'une autre église écartés, import avant connexion refusé, garde-fou anti-suppression de masse (≥5 fiches et ≥30 %) côté application. Limite : un fichier client n'a pas de signature (authenticité non vérifiable) |
| B5 | Moyenne | MySQL : migration 12, code et restauration jamais exécutés | **NON VALIDÉ** — audit statique (0 anomalie), migration 12 idempotente écrite, batterie `tests/mysql/` prête (validée en mode de contrôle PostgreSQL 25/25) ; voir `docs/MYSQL_AUDIT_V1.68.md` |
| B6 | — | Nginx/PHP-FPM réels, scan caméra réel, tests de charge, production | NON VALIDÉ |
| Q2 | Basse | Code d'église : **aucune modification** (en attente de votre autorisation) | OUVERT |
Toujours ouverts : H1, H3, M1–M7, D1–D3, U3, S4, S5, P1, X1, T1, Q2–Q4.
Sauvegardes de sécurité conservées : avant-audit, avant-audit2, avant-etape1, avant-etape2 (+ base), avant-client-sauv (toutes intactes).

## G. Étape 3 (V1.68) — nouveaux constats (2026-11-13)
| Réf | Gravité | Constat | Statut |
|---|---|---|---|
| N1 | Moyenne | Sous MySQL il n'existe pas de RLS : l'isolation entre églises repose uniquement sur les contrôles applicatifs | NON VALIDÉ sous MySQL |
| N2 | Moyenne | Collation `utf8mb4_unicode_ci` (MySQL) insensible à la casse et aux accents : collisions possibles sur login / legacy_id / noms ; clés de fédération du relais déjà comparées en `utf8mb4_bin` | OUVERT (à tester sous MySQL) |
| N3 | Moyenne | `INSERT IGNORE` remplacé par `ON DUPLICATE KEY UPDATE` ; mode SQL de session imposé (STRICT, ONLY_FULL_GROUP_BY) : peut révéler des requêtes tolérées auparavant sous MySQL | NON VALIDÉ |
| N4 | Basse | Restauration MySQL : jamais par-dessus une base non vide (non transactionnel) ; branche de contrôle des compteurs AUTO_INCREMENT écrite, non exécutée (version PostgreSQL testée, contrôle positif inclus) | NON VALIDÉ |
| N5 | Basse | Un fichier de sauvegarde client importé n'est pas signé : contrôle limité à la nettoyage/fusion ; la signature des exports client est à étudier | OUVERT |
| N6 | Moyenne | Garde-fou anti-suppression de masse : une suppression volontaire de ≥5 fiches et ≥30 % en une seule opération est bloquée (à faire fiche par fiche) | DOCUMENTÉ |
Toujours ouverts : H1, H3, M1–M7, D1–D3, U3, S4, S5, P1, X1, T1, Q2–Q4, R6, R7 (option 2 à étudier), B1–B3, B6, N1–N6.
Sauvegardes de sécurité conservées (intactes) : avant-audit, avant-audit2, avant-etape1, avant-etape2 (+base), avant-client-sauv, avant-etape3 (+base).

## Module Baptême V1.69
| Réf. | Gravité | Constat | État |
|---|---|---|---|
| BA1 | Haute | Un baptisé enregistré créait/mettait à jour un membre par rapprochement du NOM (homonymes fusionnés, orthographes différentes dupliquées) | CORRIGÉ + testé (intégration par identifiant, confirmation humaine) |
| BA2 | Moyenne | Tout baptisé devenait « Membre » sans étape d'intégration administrative | CORRIGÉ + testé |
| BA3 | Moyenne | Table serveur `baptisms` jamais alimentée (rapports serveur à 0) | CORRIGÉ (API + reprise), PostgreSQL testé |
| BA4 | Basse | Colonne « Âge » = années depuis le baptême | CORRIGÉ (renommée « Années depuis le baptême ») |
| BA5 | Moyenne | `baptemes.php` absent de la liste blanche nginx (404 en production) | CORRIGÉ + testé (test_nginx_allowlist) |
| BA6 | Moyenne | Une mise à jour serveur sans référence effaçait la référence du dossier | CORRIGÉ + testé (trouvé par les tests) |
| N7 | Moyenne | Droits fins valider / enregistrer / intégrer appliqués côté application seulement ; le serveur applique `bapteme` et `membres` existants | OUVERT (nécessiterait d'étendre le système de rôles : non autorisé) |
| N8 | Basse | Certificats stockés dans les données du navigateur (≤ 700 Ko), non envoyés au serveur | OUVERT |
| N9 | Basse | Les anciens baptêmes liés par le nom restent liés tels quels (aucune donnée historique modifiée) ; doublons éventuels seulement signalés | DOCUMENTÉ |

## Ajustements d'interface V1.70 (2026-11-14)
- Détail : `docs/AJUSTEMENTS_UI_V1.70.md`. Aucun changement de données ni de droits. Point à confirmer : la réception des fonds de départements n'est plus proposée dans Finance (reste dans les menus de départements).

## V1.71 — GEGISS PAY (15/11/2026)
- **Corrigé pendant les tests** : (a) guillemet mal échappé dans deux requêtes SQL PostgreSQL (échec opérateur, annulation) → erreur 503 ; (b) mise à jour de colonne booléenne par entier (changement de numéro principal) → erreur ; (c) deux demandes simultanées de même clé d'idempotence : la perdante renvoyait 503, elle renvoie maintenant la demande gagnante.
- **Ouvert (à votre décision)** : validation réelle des trois opérateurs (contrats, identifiants) ; exécution des migrations 14/15 sous MySQL ; vérification du solde en direct selon API opérateur ; import automatique des relevés de règlement ; vérification de numéro par OTP.

## V1.72 — Baptême : permissions et certificats (15/11/2026)
- **BP-P1 (Haute) CORRIGÉ + testé** : droits locaux périmés jamais revalidés (boutons visibles puis masqués ; droit retiré toujours actif). Revalidation serveur à la connexion, au démarrage, toutes les 45 s, au retour d'onglet.
- **BP-P2 (Moyenne) CORRIGÉ + testé** : `baptemes.php` save vérifiait le contenu avant le droit ; refus 403 immédiat.
- **BP-C1 CORRIGÉ + aperçus** : en-tête des 3 modèles coupé pour noms longs ; en-tête auto-ajusté.
- **Ouverts** : N7, N8, N9 (voir plus haut) ; GEGISS PAY opérateurs réels et MySQL 14/15 ; Q2 et Option 2 en attente d'autorisation.
- **V1.72 (suite)** : GEGISS PAY n'était visible que dans l'espace membre en mode serveur et pour le droit Finance → bouton permanent visible pour tous (BP-G1, testé). Baptême : test de stabilité en **mode local** sur 10 s, tous onglets, actualisation, reconnexion, droit retiré (13/13, `bapteme_local_stabilite`).
- **BP-U1 (V1.72, 15/11 soir)** : le module Baptême d'un utilisateur autorisé affichait moins de boutons que celui de l'administrateur (droits fins locaux, droits Ajouter/Modifier/Supprimer). Désormais **même affichage que l'administrateur** pour tout utilisateur ayant accès au module (onglet « Droits » réservé à l'administrateur). Les droits réels restent contrôlés **à chaque action** (message de refus) et par le serveur (403). Tests : `bapteme_local_stabilite` section 4, `bapteme_flux`.

## V1.73 — Multiplateforme (16/11/2026)
- **MP-1 CORRIGÉ + testé** : bandeau supérieur débordait horizontalement sur téléphone (390 et 360 px) → règle CSS additive.
- **MP-2 OUVERT** : APK/AAB/EXE non construits (aucun accès réseau/SDK ici) ; construction via `.github/workflows/build-apps.yml`.
- **MP-3 OUVERT** : tests sur appareil réel (Android, Windows 10/11), mises à jour automatiques et synchronisation inter-appareils non exécutés.
- **MP-4 OUVERT** : notifications push application fermée (FCM) non réalisées ; notifications locales seulement.
- **MP-5 OUVERT** : données locales (modules non migrés) propres à chaque installation, comme dans chaque navigateur.

## V1.74 — Finance / Fédération
- Carte statistique masquée lorsque la zone Finance est verrouillée (corrigé, test ajouté).
- Limite : données financières locales au navigateur (pas de table serveur).

## V1.75 — Audit global et transfert de membre
- Transfert de membre sans idempotence serveur/base → migration 16 + `membres.php?a=transfer` (corrigé, testé PostgreSQL ; MySQL non exécuté).
- « Too much recursion » : non reproduit ; garde-fou diagnostic sur `go()` ajouté (aucun masquage du message).
- `go()` sur vue interdite : 3 essais → blocage + déconnexion, y compris administrateur (comportement existant, inchangé).
