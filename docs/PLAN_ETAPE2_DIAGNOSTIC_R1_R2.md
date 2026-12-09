# GEGISS — ÉTAPE 2 : diagnostic R1/R2 et plan (AUCUNE correction n'a été faite)
Date : 2026-11-12 · Statut : en attente de votre autorisation explicite · Environnement : test uniquement.

## 1. Diagnostic précis — preuves réelles (serveur de test, données de test supprimées après les sondes)

### R1 — `relay.php` : une seule clé partagée, aucun cloisonnement
Code lu : `public_html/api/relay.php` (200 lignes). Authentification = `RELAY_KEY` dans le corps JSON ; **aucune session utilisateur, aucun droit, aucune église vérifiée**. Sondes exécutées :

| # | Essai | Résultat observé |
|---|---|---|
| 1 | Dépôt de blocs « sauvegarde » (`k=bk`) pour l'église « eglisea » avec la seule clé du relais | accepté (`n:2`) |
| 2 | Lecture en nommant l'église `eglisea` (aucun compte) | contenu complet renvoyé |
| 3 | Réécriture du même bloc avec `u` très grand (« version plus récente ») | **écrasé** : le contenu devient « FORGE » |
| 4 | Suppression (`del:1`) du bloc méta | accepté : sauvegarde rendue introuvable |
| 5 | Sans clé | refusé (401) — c'est la seule barrière |

Constats : (a) toute personne/appareil détenant la clé peut lire, écraser ou supprimer les données de **n'importe quelle église** ; (b) la clé est saisie sur chaque appareil (localStorage) : un seul appareil perdu/compromis expose tout ; (c) la règle « on n'écrase que par une version plus récente » est fournie par l'appelant (`u`), donc forgeable ; (d) `relay_items` n'a ni propriétaire, ni église, ni RLS ; (e) la barrière anti-force-brute est un compteur par IP (10 échecs / 15 min).
Conséquence : fuite de données inter-églises (courrier, messagerie, sauvegardes), falsification, déni de service par suppression.

### R2 — `DV.srvBackup` / `DV.srvRestore` (index.html ≈ l. 4225-4231)
Code lu. La sauvegarde « serveur » envoie la **base locale complète** du navigateur (tous modules : finances, secrétariat, utilisateurs…) en JSON **compressé puis base64, non chiffré**, découpé en morceaux de 500 ko dans le relais (donc R1 s'applique). La restauration relit ces morceaux et les importe (`DV.importObj`) après un simple contrôle de forme (`valid(o.db)`) : **aucune signature, aucune empreinte, aucun contrôle d'auteur ni d'église**. Un détenteur de la clé peut donc (i) lire en clair toutes les données d'une église, (ii) injecter une fausse sauvegarde (utilisateurs, droits, écritures financières) qu'un administrateur restaurera sans le savoir. Reproduit en lecture/écriture par les sondes 2-3.
Conséquence : fuite de confidentialité totale + empoisonnement des données à la restauration.

### Constats voisins (scripts de sauvegarde de la base, S1–S3)
`restore-db.sh` : non transactionnel, pas de sauvegarde de sécurité avant écrasement, contrôle SHA-256 facultatif ; la phrase secrète de chiffrement est dans le même `.env` que les accès base ; `rotate-secrets.sh` laisse un `.env.bak`. (`backup-db.sh` chiffre déjà en AES-256 avec empreinte : bon point, conservé.)

## 2. Risques si rien n'est fait
Lecture/modification inter-églises des données synchronisées ; sauvegardes lisibles par quiconque a la clé ; restauration d'une donnée forgée ; suppression silencieuse de sauvegardes ; une restauration ratée peut laisser la base à moitié écrasée.

## 3. Modifications envisagées (à valider avant tout code)
**A. Sauvegarde/restauration serveur authentifiée (remplace l'usage du relais pour les sauvegardes)**
1. Nouveau point d'entrée `api/sauvegardes.php` : session utilisateur obligatoire, droits `sauvegarde.view/add/edit/delete` (admin par défaut, Super Administrateur partout), église imposée par le compte (Super : église explicite).
2. Stockage hors dossier web (`storage/backups/serveur/<église>/`), fichiers **chiffrés AES-256-GCM** (clé dédiée `BACKUP_ENC_KEY` dans `.env`, distincte des autres secrets), nonce aléatoire, empreinte SHA-256 + étiquette GCM = intégrité et authenticité. Jamais servi directement par Nginx.
3. Migration 12 : **une table nouvelle** `server_backups` (église, auteur, taille, empreinte, version de format, compteurs, statut). PostgreSQL testée ; MySQL écrite, non exécutée. Aucune table existante modifiée.
4. Restauration en **deux temps** : (i) `restore_check` : déchiffrement + intégrité + contrôle d'église + nettoyage (aucun mot de passe/empreinte/droit repris d'une sauvegarde en mode serveur) → rapport « ce qui changerait » sans rien écrire ; (ii) `restore_apply` : droit `sauvegarde.edit`, confirmation explicite, **sauvegarde de sécurité automatique avant**, application transactionnelle, journalisation. Les entités gérées par le serveur (membres, comptes, droits) ne sont jamais écrasées par un instantané du navigateur.
5. Journalisation de chaque création/lecture/restauration/suppression ; suppression = marquage (mise en corbeille 30 jours), jamais d'effacement immédiat ni d'écrasement d'une sauvegarde existante.
6. Client : en mode serveur, `DV.srvBackup/srvRestore` appellent ce point d'entrée ; hors mode serveur, comportement actuel conservé.

**B. R1 — relais**
1. Le relais refuse le type `bk` (les sauvegardes n'y passent plus).
2. En mode serveur (`RELAY_REQUIRE_SESSION=1`, activé par la configuration de production) : session utilisateur exigée ; église des éléments forcée à celle du compte ; lecture limitée à son église ; écriture/suppression seulement sur ses propres éléments. Nécessite une colonne `owner_church_id` sur `relay_items` (migration 12, ajout nullable ; seule modification de structure, justifiée).
3. Hors mode serveur (appareils locaux sans compte) : le relais reste tel quel — **le risque R1 y reste ouvert et documenté**.
**C. Scripts S1–S3** : restauration en une transaction, sauvegarde de sécurité préalable, SHA-256 obligatoire, vérification de test dans une base séparée ; avertissement sur la phrase secrète ; suppression sûre de `.env.bak`.

## 4. Protection des sauvegardes et des données existantes
- Toutes les sauvegardes précédentes (`backups/avant-audit-…`, `avant-audit2-…`, `avant-etape1-…`) restent **intactes** ; nouvelle sauvegarde `avant-etape2-…` avant la première modification ; jamais d'écrasement (horodatage unique, création exclusive).
- Aucun travail sur des données réelles : seulement les bases de test (`gegiss_t`, `gegiss_rls_test`).
- Tests de restauration dans une **base séparée** (`gegiss_restore_test`) créée à partir d'une sauvegarde chiffrée ; comparaison table par table (nombre de lignes + empreintes) avant/après ; la base source n'est jamais touchée.
- Migrations additives et idempotentes avec scripts `.down` ; aucune suppression de données.

## 5. Tests prévus (à exécuter et à rapporter tels quels)
Chiffrement/déchiffrement ; sauvegarde altérée (1 octet) refusée ; mauvaise clé refusée ; sauvegarde d'une autre église refusée ; restauration sans droit refusée ; restauration dans base séparée = identique (lignes + empreintes) ; échec en cours de restauration → rien n'est modifié (transaction) ; sauvegarde de sécurité créée avant restauration ; relais : sondes 1-5 rejouées en mode session (lecture/écriture/suppression inter-églises refusées, `bk` refusé) ; non-régression complète ; Super Administrateur garde tout pouvoir.
**Non testable ici** : MySQL réel, Nginx/PHP-FPM réels, charge, restauration sur le serveur de production.

## 6. Ce qui resterait ouvert après l'Étape 2
H1, H3 ; R1 pour les appareils locaux sans compte ; D1–D3 ; Nginx/MySQL non validés.

**Je ne commence aucune correction avant votre accord explicite sur ce plan** (notamment : A.1-A.6, B.2 avec la colonne `owner_church_id`, et le sort des appareils locaux sans compte).
