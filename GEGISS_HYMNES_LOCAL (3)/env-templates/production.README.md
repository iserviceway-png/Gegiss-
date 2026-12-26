# GEGISS — ENVIRONNEMENT DE PRODUCTION

Même application que `../local/` (code PHP, HTML, CSS, JS, scripts SQL identiques) ; seuls diffèrent : la configuration (`.env`), l'absence de `tests/` et les scripts de déploiement.

**Ce dossier ne doit contenir ni `tests/`, ni données de démonstration, ni `.env` de test.** Le serveur refuse de se connecter si `.env` désigne une base ou des secrets de test (garde-fou `g_env_guard()` dans `config/db.php`).

## Contenu
- `public_html/` : seul dossier exposé au web (index.html, style.css, app.js, `api/*.php`, `.htaccess`).
- `config/`, `database/`, `security/`, `storage/` : **hors du web** (le `.env` aussi, à la racine de ce dossier).
- `.env.example.pgsql` / `.env.example.mysql` : modèles sans secret. Copier l'un en `.env`, renseigner `DB_PASS` et générer les trois secrets (`openssl rand -hex 32`).
- `security/nginx/gegiss.conf` (Nginx + PHP-FPM, liste blanche des scripts PHP), `security/apache/`, `security/scripts/deploy-perms.sh` (droits + contrôle d'absence de tests).
- `docs/` : guides d'installation, architecture, maintenance.

## Mise en ligne en bref
Voir `../documentation-generale/GUIDE_DEPLOIEMENT_PRODUCTION.md`.
