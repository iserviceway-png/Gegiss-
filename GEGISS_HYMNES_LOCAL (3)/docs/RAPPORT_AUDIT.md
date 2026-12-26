# GEGISS — Rapport d'audit (novembre 2026)

Périmètre : dossier `mon-projet-gegiss` (65 fichiers hors `tests/`, dont `public_html/index.html` ≈ 21 000 lignes, 8 API PHP, 5 fichiers `config/`, 20 scripts SQL, 8 scripts de sécurité, configurations Apache/Nginx/ModSecurity/fail2ban/cron).
Règle suivie : aucune reconstruction, aucune suppression de fonctionnalité, correctifs minimaux.

## 1. Chiffres
| Élément | Nombre |
|---|---|
| Fichiers examinés | 65 (+ 7 de tests ajoutés) |
| Fichiers corrigés | 4 : `public_html/index.html`, `config/courrier.php`, `public_html/api/courrier.php`, `public_html/api/rapports.php` (depuis la dernière livraison) |
| Fichiers créés | 2 migrations SQL (08 + retour arrière), `tests/` (runner, 6 suites, seed, jeton), `docs/` (5 documents) |
| Tables SQL vérifiées | 172 (identiques en MySQL et PostgreSQL), 268 clés étrangères, 0 table sans clé primaire |
| Gestionnaires d'événements inline vérifiés | 864 : tous définis (un seul est créé dynamiquement, `_hyBack`, volontairement) |
| Scripts JS intégrés | 92 blocs, 0 erreur de syntaxe |
| Fichiers PHP | 0 erreur de syntaxe (`php -l`) |

## 2. Anomalies constatées et traitées
| # | Gravité | Anomalie | Traitement | Re-testé |
|---|---|---|---|---|
| 1 | **Haute** | **Gel de l'interface** à la connexion de l'Espace Fédération/UCO : le bloc d'accueil du menu était réécrit à chaque passage, ce qui relançait en boucle les 29 observateurs de modifications du DOM (boucle infinie). Reproduit sur la version précédente. | `index.html` : le bloc (`fsnHero`, `fsnCtx`) n'est réécrit que si son contenu change. Connexion : ~60 ms. | Oui (navigateur, 14 contrôles) |
| 2 | **Haute** | Le zip livré contenait un fichier `.env` avec des secrets réels (jeton API, clés). | Retiré des livraisons ; seul `.env.example` est fourni. **Changez les secrets** avec `security/scripts/rotate-secrets.sh` si ce zip a circulé. | Oui (`check-security.sh`) |
| 3 | Moyenne | 18 clés étrangères du circuit de courrier sans index (jointures lentes à volume réel, p. ex. `courriers.holder_account_id`). | Migration `08_courrier_fk_indexes` (PostgreSQL ; MySQL/InnoDB les crée seul), réversible. | Oui (application, rejeu, retour arrière, réapplication) |
| 4 | Moyenne | Téléversement : un « .docx/.xlsx/.odt » pouvait être n'importe quel binaire typé `octet-stream`. | `config/courrier.php` : signature ZIP (`PK\x03\x04`) exigée. | Oui |
| 5 | Moyenne | Droits : héritage implicite des droits d'un supérieur par certains rôles ; absence de délégation explicite. | V1.60/V1.61 (droits explicites, délégations ≤ 90 j, journal). | Oui (71 + 108 contrôles) |
| 6 | Info | `gegiss_full.*.sql` = structure (169 tables) + données de base ; les tables du circuit (`06`) et des délégations (`07`) se chargent à la suite. | Ordre documenté et vérifié sur base vierge : `docs/INSTALLATION.md`. Le `README.md` (étape 1) a été corrigé en conséquence. | — |

## 3. Sécurité — état vérifié
Vérifié par tests exécutés (`tests/server/attaques_api.test.js`, 41 contrôles) :
- Accès sans jeton / jeton faux / jeton de session falsifié ou modifié pour usurper une autre identité : refusés (401).
- Injection SQL (paramètres `id`, `statut`, `q`, `pid`) : aucune erreur SQL exposée, tables intactes (requêtes préparées PDO).
- Traversée de répertoires (`../`, `%2e%2e`) et accès à `.env`, `config/`, `database/`, `README.md` : refusés.
- Téléversements : `.php`, faux PDF, faux DOCX, nom `../../` : refusés / aucun fichier hors du stockage.
- Élévation de privilèges : en-têtes de rôle forgés ignorés, un secrétaire ne peut pas modifier des permissions, méthodes non prévues rejetées.
- En-têtes : `nosniff`, pas de `X-Powered-By`, API en `no-store`, erreurs sans chemin ni trace.
- Force brute : blocage (429) après répétitions ; message identique pour compte inconnu / mauvais mot de passe.
- Sauvegarde chiffrée AES-256 → restauration dans une base vierge : structure et nombre de lignes identiques ; fichier altéré détecté et refusé.

Points de conception à connaître (non modifiés, car structurels) :
- **L'application est une application monopage dont l'essentiel des modules (membres, finances d'église, culte, etc.) conserve ses données dans le navigateur (`localStorage`)** et applique les droits côté client. Seuls le **circuit de courrier**, les **sessions fédérales**, les **rapports**, les **membres/transactions** (API) et le relais de messagerie sont contrôlés par le serveur. Les droits des modules purement locaux ne sont donc **pas** une barrière de sécurité contre un utilisateur techniquement averti disposant déjà d'un accès à l'appareil. Migrer ces modules vers l'API serait un chantier à part entière, que cet audit n'a pas entrepris (consigne : ne pas reconstruire).
- La politique CSP contient `'unsafe-inline'` et `'unsafe-eval'` (indispensables à l'architecture actuelle à fichier unique) ; elle limite toutefois les sources de scripts à `self` et à 4 CDN précis.
- Pas de cookies de session : l'authentification se fait par jetons (`Authorization`, `X-Fed-Token` signé HMAC, 8 h) ; le CSRF classique ne s'applique donc pas.

## 4. Ce qui n'a PAS pu être testé ici
- **MySQL** : aucun serveur MySQL disponible ; les scripts MySQL (01–07, `gegiss_full`) ont été relus et comparés table par table à PostgreSQL (mêmes 172 tables) mais **jamais exécutés**.
- **HTTPS réel, Apache/Nginx, ModSecurity, fail2ban** : configurations fournies et relues, non testées sur un serveur réel.
- **Envoi d'e-mails** réel (le transport de test écrit dans un fichier), antivirus de téléversement (non fourni), reconnaissance faciale/caméra et lecture QR par caméra (dépendent d'un appareil réel).
- **Parcours manuel de chacun des 33 modules** : seuls les parcours automatisés listés dans `RAPPORT_TESTS.md` ont été exécutés. Je ne déclare donc pas « tous les modules fonctionnels ».
- Charge / performances sur gros volumes.

## 5. Interventions nécessaires sur le serveur réel
Création de la base et du compte `gegiss_app` (`setup-db-users.sh`), `.env` de production (jamais dans `public_html`), certificat TLS, VirtualHost avec `security/apache/gegiss-security.conf` (ou `security/nginx/gegiss.conf`), cron (`security/cron/gegiss.cron`), puis `check-security.sh <racine> https://domaine`. Détail : `docs/INSTALLATION.md`.
