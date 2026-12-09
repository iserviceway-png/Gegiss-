# GEGISS — Guide d'installation et de mise en ligne

## Prérequis
- PHP **8.1+** avec `pdo_mysql` **ou** `pdo_pgsql`, `mbstring`, `fileinfo`, `openssl`, `json`.
- MySQL 8 / MariaDB 10.6+ **ou** PostgreSQL 13+. (Seul PostgreSQL a été exécuté pendant l'audit ; testez MySQL sur une copie.)
- Apache 2.4 (`mod_rewrite`, `mod_headers`) ou Nginx + PHP-FPM ; certificat TLS (Let's Encrypt convient).
- `openssl`, `gzip`, `mysqldump` ou `pg_dump` pour les sauvegardes ; accès `cron`.
- Hébergement mutualisé : seul `public_html/.htaccess` s'applique (pas de VirtualHost) — le renforcement serveur de `security/` n'est alors pas utilisable.

## Arborescence (rien d'autre que `public_html/` ne doit être accessible par le web)
```
/home/UTILISATEUR/
├── .env                ← secrets (chmod 600) — JAMAIS dans public_html, jamais dans Git
├── config/  database/  security/  storage/courrier/   ← hors web
└── public_html/        ← index.html, api/, .htaccess, robots.txt, style.css, app.js
```

## Procédure de mise en ligne
1. **Base de données** — créer la base vide, puis exécuter **dans cet ordre** (PostgreSQL : `psql -d BASE -v ON_ERROR_STOP=1 -f …`; MySQL : `mysql BASE < …`) :
   1. `database/<moteur>/gegiss_full.<moteur>.sql` = structure complète (169 tables) **+ données de base** (équivaut à `01_schema` + `02_seed`). Ne chargez pas `01`/`02` en plus.
   2. `04_audit_triggers` (journal d'audit) puis, PostgreSQL seulement, `05_row_level_security` (isolation par église) — à exécuter après `gegiss_full`.
   3. `06_courrier_circuit` → `07_courrier_roles_delegations` → (PostgreSQL) `08_courrier_fk_indexes` → `09_courrier_fonctions_supervision` → `10_members_legacy_par_eglise` → `11_espace_membre` (V1.66, deux tables neuves ; MySQL jamais exécutée) → `12_relais_session_sauvegardes` (V1.67 : propriété des lignes du relais + table `server_backups` + droits `sauvegarde.*` ; additive, réversible par `.down` ; MySQL jamais exécutée) → `13_bapteme_dossier` (V1.69 : colonnes facultatives `reference`, `baptism_type`, `dossier_status`, `integrated_at` sur `baptisms`, un seul dossier par membre, identifiant d'origine unique par église, audit ; additive, réversible par `.down` ; MySQL jamais exécutée) → `14_paiements_mobile_money` → `15_gegiss_pay` → `16_transfert_membre_idempotent` (V1.71 GEGISS PAY : tables de paiements Mobile Money, numéros chiffrés, catégories, rapprochement ; additives, réversibles par `.down` ; MySQL jamais exécutée ; module inactif tant que `MOMO_MODE=off`, voir `docs/PAIEMENTS_MOBILE_MONEY_V1.71.md`) (identifiant de fiche membre unique par église ; exécuter une seule fois sous MySQL)
   4. Comptes à moindres privilèges : `security/scripts/setup-db-users.sh` (crée `gegiss_app`, `gegiss_ro`) ; `03_security_roles` est appelé par ce script (il attend la variable psql `app_pw`, ne l'exécutez pas seul).
   Sauvegardez avant chaque migration. Retour arrière : `06…down`, `07…down`, `08…down`.
2. **`.env`** : copier `.env.example` vers `/home/UTILISATEUR/.env`, `chmod 600`. Renseigner `DB_DRIVER` (`mysql`|`pgsql`), `DB_*` (compte `gegiss_app`), et **générer vos propres secrets** : `API_TOKEN` (≥ 32), `FED_TOKEN_SECRET` (≥ 32), `RELAY_KEY` (obsolète depuis V1.67 : plus acceptée par le relais, peut rester vide), **`BACKUP_ENC_KEY` (≥ 32, DIFFÉRENTE de toutes les autres clés ; sans elle, aucune sauvegarde serveur n'est possible — le serveur répond 503 plutôt que de stocker en clair)** avec `php -r "echo bin2hex(random_bytes(24));"`. `APP_ENV=production`. Derrière un proxy/Cloudflare : `TRUST_PROXY=1`. Courrier : `COURRIER_STORAGE` (hors web), transport e-mail.
3. **Fichiers** : téléverser `public_html/` (avec le fichier caché `.htaccess`), `config/`, `database/`, `security/`, `storage/` à la racine du compte. Droits : dossiers 750, fichiers 640, `.env` 600, `storage/` inscriptible par PHP seulement.
4. **Administrateur serveur** : `php security/scripts/create-admin.php` (Argon2id).
5. **HTTPS** : installer le certificat ; la redirection HTTP→HTTPS est dans `.htaccess` (Apache) / `security/nginx/gegiss.conf` (Nginx). VPS : inclure `security/apache/gegiss-security.conf` dans le VirtualHost 443 ; PHP : appliquer `security/php.ini.recommended` ; fail2ban : `security/fail2ban/` ; WAF : `security/modsecurity/`.
6. **Contrôles** : `https://domaine/api/health.php` → `{"ok":true}` ; avec jeton, `?deep=1` → `{"ok":true,"db":true}` ; `security/scripts/check-security.sh /home/UTILISATEUR https://domaine` doit afficher **0 anomalie critique**.
7. **Tâches planifiées** : installer `security/cron/gegiss.cron` (sauvegarde chiffrée quotidienne, contrôle hebdomadaire, nettoyage des compteurs).
8. **Application** : première connexion `admin` / `admin123`, changement du mot de passe **obligatoire** ; renseigner ⚙️ Serveur (URL `https://domaine/api/`, jeton, clé de relais) sur chaque appareil. Les comptes serveur (Fédération/Union, circuit de courrier) ont **le même identifiant et le même mot de passe** que dans l'Espace Fédération/Union pour la session unique.
9. **Ne jamais déployer** `tests/` ni le `.env` de développement (la campagne de tests utilise une base jetable et des comptes de test).

## Mise à jour
Sauvegarde → dépôt des nouveaux fichiers (sans écraser `.env`) → migrations SQL numérotées manquantes → `check-security.sh` → test de connexion et du circuit.

## Choix du moteur
`.env.example.pgsql` ou `.env.example.mysql` (copier en `.env`). Détails, parité et limites : `docs/COMPATIBILITE_HTML_PHP_PG_MYSQL.md`.


## V1.67 — Sauvegardes serveur chiffrées (R2) et relais authentifié (R1)
- `BACKUP_ENC_KEY` : ≥ 32 caractères aléatoires, générée par `php -r "echo bin2hex(random_bytes(32));"`. **Conservez-en une copie hors du serveur** (coffre de mots de passe, support séparé) : si elle est perdue, les sauvegardes serveur ne peuvent plus être lues (aucune récupération possible). Ne jamais la mettre dans le dépôt, un ticket ou un e-mail. La rotation de cette clé n'est PAS faite par `rotate-secrets.sh` (volontairement).
- `SERVER_BACKUP_DIR` : dossier **hors de `public_html`** (ex. `/home/UTILISATEUR/gegiss-sauvegardes`), propriétaire = utilisateur PHP, droits 0700. Les fichiers sont créés en 0600, en création exclusive (jamais d'écrasement).
- Le relais (`relay.php`) exige une session de compte (`X-User-Token` ou `X-Fed-Token`) ; l'église est déduite du compte. Un appareil sans compte serveur ne synchronise plus (voir `docs/OPTIONS_R1_APPAREILS_SANS_COMPTE.md`). Les anciennes lignes dont l'église ne peut pas être établie sont **conservées « en attente »** (aucune suppression) ; seul le Super Administrateur peut les lister (`relay.php?a=held`) et les rattacher (`a=adopt`, journalisé).
- Restauration : toujours en deux temps (vérification à blanc → billet valable 10 min → application) avec sauvegarde de sécurité automatique ; les comptes, droits, sessions et codes personnels ne sont jamais écrasés. Voir `docs/SAUVEGARDES_SERVEUR.md`.

## V1.68 — MySQL/MariaDB
- Mode SQL de session imposé par l'application (`STRICT_ALL_TABLES, ONLY_FULL_GROUP_BY, …, NO_ENGINE_SUBSTITUTION`), surchargeable par `DB_SQL_MODE`. Toutes les tables doivent être InnoDB.
- Migration 12 MySQL : à lancer avec le client `mysql` (le `DELIMITER` n'est pas géré par PDO), **sur une copie d'abord**, après `mysqldump --single-transaction`.
- **MySQL n'a jamais été exécuté pendant le développement.** Avant toute utilisation : lancer `tests/mysql/run_mysql_tests.sh` sur un serveur de TEST (voir `docs/MYSQL_AUDIT_V1.68.md`).
- Restauration MySQL : uniquement dans une base **vide** ; `restore-db.sh` vérifie ensuite les compteurs `AUTO_INCREMENT` (code 3 en cas de retard).
