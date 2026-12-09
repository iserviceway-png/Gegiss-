# Rapport d'audit — séparation local / production (GEGISS V1.63)

## 1. Analyse de la V1.63 (étapes 1 à 4)
- Application : SPA mono-fichier `public_html/index.html` (HTML/CSS/JS, ~21 000 lignes) + `style.css`, `app.js` ; API PHP `public_html/api/` (health, membres, transactions, relay, fed_auth, courrier, rapports) ; `config/` (bootstrap, db, fedauth, courrier) ; scripts SQL PostgreSQL et MySQL ; suite `security/` ; `tests/`.
- Les chemins PHP sont **relatifs** (`__DIR__/../../config`) : le code fonctionne tel quel dans n'importe quel dossier. **Aucun fichier n'a donc été déplacé ni renommé** ; l'arborescence indicative (`app/`, `assets/`…) n'a pas été imposée, car elle aurait cassé les chemins sans bénéfice de sécurité. Équivalences : `public/` = `public_html/` ; `app/config|core|security` = `config/` + `security/` ; `database/migrations/<moteur>` = `database/<moteur>/` ; `storage/{logs,uploads,backups,courrier}`.
- Aucun module, formulaire, page, permission, circuit ou élément de design n'a été supprimé ou modifié.

## 2. Ce qui a été réalisé (étapes 5, 6, 9, 10 partielle)
| Exigence | Mise en œuvre |
|---|---|
| Une seule application, deux environnements | `tools/build_environments.sh` génère `production/` et `local/` **depuis le même source** ; `public_html/`, `config/`, `database/` sont identiques octet pour octet (vérifié par `diff -r`). |
| Configuration distincte par environnement | `.env.example.pgsql` / `.env.example.mysql` propres à chaque dossier ; `.env` réel jamais livré, hors du dossier web. |
| Local ne touche jamais la production | Garde-fou serveur `g_env_guard()` (`config/db.php`), exécuté avant toute connexion : en local, base obligatoirement sur **cette machine** et nom en `_local/_test/_dev/_demo`. |
| Production sans test/démo | Même garde-fou : refuse base de test, secrets d'exemple/test, courrier en mode `log` ; HTTPS déjà obligatoire ; dossier `production/` livré **sans `tests/`** ; `deploy-perms.sh` contrôle l'absence de tests/env.test/.git/.env dans public. |
| Aucun secret dans HTML/JS | Contrôlé (aucune occurrence de DB_PASS, API_TOKEN, FED_TOKEN_SECRET dans `index.html`/`app.js`). |
| Données de production sans démonstration | Les scripts SQL n'amorcent que des données de référence (permissions, rôles, devises, unions) : aucune personne, aucun montant. |
| PostgreSQL et MySQL | Choix par `DB_DRIVER` ; modèles et scripts de création de base pour chaque moteur (voir rapport de tests pour ce qui est réellement exécuté). |
| Guides | `GUIDE_INSTALLATION_LOCALE.md` (XAMPP, Laragon, PostgreSQL), `GUIDE_DEPLOIEMENT_PRODUCTION.md`, `INVENTAIRE_FICHIERS_ET_DONNEES.md`. |

## 3. Ce qui N'EST PAS réalisé (étapes 7 et 8) — à ne pas confondre avec « sécurisé »
Les modules **Membres, Finances et Secrétariat** (et tous les autres modules locaux) gardent leurs données et leurs comptes dans le **localStorage du navigateur** (`egl_v2`, voir l'inventaire §3). Tant que ce n'est pas migré :
- l'exigence « la production n'utilise pas localStorage pour les données administratives sensibles » **n'est pas satisfaite** ;
- un utilisateur peut modifier ces données et ses propres permissions depuis son navigateur ;
- seul le **circuit de courrier** (V1.60 à V1.63), `rapports.php`, l'API membres/transactions déjà existantes et l'authentification fédérale sont contrôlés par le serveur.
Ce chantier suppose : tables serveur par module (Membres d'abord, puis Finances avec transactions SQL et soldes, puis Secrétariat avec stockage de fichiers protégé), comptes utilisateurs serveur (mêmes identifiants, migration au prochain login), couche de synchronisation côté client, outil de migration contrôlé (sauvegarde, doublons, comptage, vérification, aucune suppression locale avant confirmation). Il est à engager **module par module**, chaque module étant testé avant le suivant. Il n'a pas été commencé dans cette livraison.

## 4. Risques résiduels
- MySQL : scripts et `local-creer-base.bat` jamais exécutés (pas de serveur MySQL disponible).
- Nginx/HTTPS/FPM réels non testés ; scripts `.bat` Windows non exécutés (environnement Linux).
- Le garde-fou protège le serveur PHP ; il ne peut pas empêcher un navigateur de pointer vers une URL d'API de production (champ ⚙️ Serveur) : n'y mettez pas l'adresse de production sur un poste de test.
