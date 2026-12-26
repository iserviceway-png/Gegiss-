# Guide d'installation locale (XAMPP, Laragon, PostgreSQL)

Dossier concerné : `local/`. Aucune donnée réelle n'y est utilisée.

## 1. Prérequis
- PHP 8.1+ avec `pdo_mysql` (XAMPP/Laragon) et/ou `pdo_pgsql` (PostgreSQL). Dans `php.ini`, retirer le `;` devant `extension=pdo_mysql` / `extension=pdo_pgsql`, `mbstring`, `openssl`, `fileinfo`.
- Un serveur de base **sur votre ordinateur** : MySQL/MariaDB (XAMPP, Laragon) ou PostgreSQL 13+.

## 2. Mettre les fichiers en place
- Copiez le dossier `local/` où vous voulez (ex. `C:\gegiss\local`). Avec XAMPP/Laragon, vous pouvez aussi le placer sous `htdocs`/`www` et ouvrir `…/local/public_html/` (le dossier `public_html` est la racine web ; ne servez jamais le dossier parent).

## 3. Créer la base locale
- **MySQL (XAMPP/Laragon)** : `outils\local-creer-base.bat` (ou `bash outils/local-creer-base.sh mysql`).
- **PostgreSQL** : `bash outils/local-creer-base.sh pgsql` (variables `PGUSER`, `PGHOST` si besoin ; sous Windows : Git Bash ou `psql` en exécutant les fichiers de `database/postgres/` dans l'ordre indiqué dans `docs/INSTALLATION.md`).
- La base s'appelle `gegiss_local` (obligatoire : le garde-fou refuse les autres noms).

## 4. Configurer
- Copiez `.env.example.mysql` (ou `.pgsql`) en `.env` à la racine de `local/`. Renseignez `DB_USER` / `DB_PASS` de votre serveur local. Ne mettez jamais ici l'adresse ou les identifiants de la production : le serveur refusera.

## 5. Démarrer
- `outils\local-serve.bat` (ou `bash outils/local-serve.sh`) puis http://localhost:8080 . Sous Apache (XAMPP), pointez le VirtualHost sur `…/local/public_html`.
- Administrateur serveur : `php security/scripts/create-admin.php`. Dans GEGISS, ⚙️ Serveur : URL `http://localhost:8080/api/`, jeton = `API_TOKEN` de votre `.env` local.

## 6. Tests (PostgreSQL)
`cd tests && PGHOST=… PGUSER=… WITH_BROWSER=1 bash run_tests.sh` (base jetable `gegiss_t`, jamais la production). Contrôle du garde-fou : `php tests/tools/test_env_guard.php`.

## 7. Revenir à zéro
Relancez `local-creer-base` : la base locale est recréée. La production n'est jamais touchée.
