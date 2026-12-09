# GEGISS V1.67 — Rapport de l'ÉTAPE 2 (R1 relais authentifié, R2 sauvegardes chiffrées)

Date : 2026-11-12. Périmètre : **environnement de test PostgreSQL uniquement**. Rien déployé, aucune migration en production, aucune donnée réelle supprimée, Q2 non touché, option 2 non développée.
Légende : **Écrit** (code présent) · **Exécuté** (lancé) · **Testé** (test automatisé réussi) · **Validé** (prouvé dans le milieu cible : *aucun point n'est validé en production*).

## 1. Décisions appliquées
- R1, option 1 : le relais n'accepte qu'une **session de compte** ; l'église est **déduite du compte côté serveur**. L'ancienne clé partagée n'est plus acceptée nulle part (aucun repli). Appareils sans compte : **pas de synchronisation** tant qu'une solution sûre n'existe pas (option 2 = étude séparée, non développée).
- Lignes historiques : propriétaire **non déduit du nom d'église** ; conservées « en attente », invisibles/intouchables pour les églises, listables/adoptables uniquement par le Super Administrateur (journalisé). Aucune suppression.
- R2 : AES-256-GCM, stockage hors web, clé dédiée `BACKUP_ENC_KEY`, intégrité/authenticité (AAD : église, auteur, type, date), restauration en deux temps, sauvegarde de sécurité automatique, comptes/droits/sessions/codes jamais écrasés.

## 2. Sauvegardes avant modification (toutes conservées, intactes)
`avant-audit`, `avant-audit2`, `avant-etape1`, `avant-etape2` (+ dump de la base de test, SHA-256 vérifié), `avant-client-sauv-20261112.tgz` (avant la modification de l'interface). Aucune n'a été modifiée ni supprimée.

## 3. Fichiers modifiés / créés
- Migration `database/{postgres,mysql}/12_relais_session_sauvegardes.*.sql` + `.down` (additive : 4 colonnes nullables sur `relay_items`, table `server_backups`, droits `sauvegarde.*`, aucun DELETE accordé au rôle applicatif ; RLS si présent).
- `public_html/api/relay.php` (réécrit), `api/sauvegardes.php` (nouveau), `api/membres.php` (retire pin/pwd), `api/espace_membre.php`, `config/backupcrypt.php` (nouveau), `config/db.php` (garde-fous production), `config/memberauth.php`.
- `public_html/index.html` : relais en mode serveur (session, sans clé) ; sauvegarde/restauration serveur via `sauvegardes.php` (mode local inchangé) ; `GS.srvApi`.
- Scripts : `security/scripts/restore-db.sh` (transaction unique, .sha256 obligatoire, sauvegarde de sécurité), `backup-db.sh`, `rotate-secrets.sh` ; modèles `.env`, configurations Nginx (liste blanche : `espace_membre|sauvegardes`).
- Tests (nouveaux) : `server/relais_session`, `server/sauvegardes_restauration`, `browser/sauvegardes_serveur`, `tools/test_restauration_base.sh`, `tools/bk_probe.php` ; `run_tests.sh` mis à jour.
- Docs : `docs/SAUVEGARDES_SERVEUR.md`, `INSTALLATION.md`, `README.md`, registre (`docs/REGISTRE_ANOMALIES.md`, `REGISTRE_ANOMALIES_V1.67.md`).

## 4. Migrations (exécutées en test PostgreSQL seulement)
Migration 12 : appliquée deux fois (idempotente) sur `gegiss_t` et `gegiss_rls_test` ; cycle up/down/up sur une copie avec ligne historique **conservée**. **MySQL : écrite, jamais exécutée.**

## 5. Résultats des tests (réels)
| Suite | Résultat |
|---|---|
| relais_session (R1) | 58/58 rôle propriétaire ; 58/58 rôle RLS `gegiss_app` |
| sauvegardes_restauration (R2) | 84/84 propriétaire ; 85/85 rôle RLS |
| test_restauration_base.sh (scripts réels, base séparée) | 24/24 |
| browser/sauvegardes_serveur | 12/12 |
| Non-régression : courrier 109, rôles 71, attaques 41, supervision 66, membres_users 76, étape 0 : 54, hiérarchie 32, espace membre 72 ; navigateur : scanner 7, connexion 14, supervision 9, membres serveur 19, migration 9, espace membre 24 ; Nginx (liste blanche) 0 anomalie | tous réussis |
Preuves : `docs/preuves/` (`non_regression_etape2_20261112.txt`, `sauvegardes_*`, `relais_session_*`, `restauration_base_scripts_*`, `sondes_relay_R1_R2_APRES_CORRECTION_20261112.txt`).
**Transparence** : dans la campagne complète, la suite `sauvegardes_restauration` a d'abord échoué (chemins relatifs dépendant du dossier courant dans le test, pas dans le produit) ; corrigée, puis relancée : 84/84 et 85/85. La campagne complète n'a pas été relancée *en entier* après cette seule correction de test.

## 6. Séparation entre églises (prouvée)
Relais : une église tierce ne lit rien (même avec `church_id`/`egls` falsifiés), ne peut ni forger, ni remplacer, ni supprimer, ni usurper un expéditeur ; échange A→B légitime fonctionnel ; destinataire ambigu jamais deviné ; portée fédération respectée ; vue Super. Sauvegardes : une église ne liste/vérifie/restaure/met à la corbeille que les siennes ; échange d'église/auteur/type/empreinte détecté.
## 7. Accès sans compte (prouvé)
Sondes S1–S8 : avant correction, exploits réussis ; après correction, **8/8 refusées** (« Session de compte requise »). Tests : sans clé, jeton falsifié, compte sans église → refus ; ancienne clé → refus.
## 8. Preuves de sauvegarde/restauration
Chiffrement (aucun texte lisible sur disque, 0600) ; altération (octet, troncature, ajout) détectée ; mauvaise clé refusée ; clé absente → 503 sans repli ; vérification à blanc sans écriture (empreinte de base identique) ; billet lié à l'utilisateur/sauvegarde/église ; sauvegarde de sécurité automatique ; comptes/droits inchangés ; restauration interrompue → données strictement identiques ; retour arrière via la sauvegarde de sécurité ; restauration de base dans une base séparée identique sur 179 tables.
Défaut réel trouvé et corrigé pendant l'étape : la restauration depuis l'interface aurait envoyé un tableau de membres vide (le tableau a un `toJSON` qui le masque) et mis des fiches serveur à la corbeille ; corrigé, couvert par un test.

## 9. Anomalies
Corrigées+testées (test) : R1, R2, S1 (partiel S2/S3). Ouvertes : R3 (squatting d'identifiant), R4 (éléments refusés marqués envoyés), R5 (examen des lignes « en attente »), R6 (pas de RLS sur `relay_items`), R7 (appareils sans compte ; option 2 à étudier), B1 (la restauration n'efface jamais), B2 (perte de `BACKUP_ENC_KEY`), B3 (rotation `FED_TOKEN_SECRET` invalide les cartes QR), B4 (import de fichier ancien chemin en mode serveur), H1, H3, M1–M7, D1–D3, U3, S4, S5, P1, X1, T1, Q2–Q4.
## 10. Limites non testées
MySQL (migration/code/restauration) ; Nginx/PHP-FPM réels ; scan caméra réel ; charge ; production ; perte réelle de clé ; restauration serveur de gros volumes ; interface de sauvegarde en mode local (inchangée, non retestée en détail).

## 11. Livrables
`GEGISS-V1.67-etape2.zip` (code, tests, docs, preuves) ; dossiers `GEGISS/{production,local,documentation-generale}` régénérés.

**Je m'arrête ici et attends votre autorisation explicite avant toute nouvelle étape.**
