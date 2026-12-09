# Guide de déploiement en production

Dossier concerné : `production/` (jamais `local/`, jamais `tests/`).

1. **Serveur** : PHP 8.1+ (`pdo_pgsql` ou `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`), Nginx + PHP-FPM (ou Apache), HTTPS (Let's Encrypt).
2. **Dépôt des fichiers** sous `/var/www/gegiss/` : le contenu de `production/` (donc `/var/www/gegiss/public_html`, `config`, `database`, `security`, `storage`). Le **web ne voit que `public_html/`**.
3. **Base** : créer la base de production (nom **sans** `local/test/dev/demo`, ex. `gegiss_prod`) et le rôle `gegiss_app` ; exécuter les scripts du moteur choisi **dans l'ordre** de `docs/INSTALLATION.md` (PostgreSQL : gegiss_full, 04, 05, 06, 07, 08, 09 ; MySQL : gegiss_full, 04, 06, 07, 09).
4. **`.env`** : copier `.env.example.pgsql|mysql` en `/var/www/gegiss/.env` ; renseigner `DB_PASS` ; générer `API_TOKEN`, `RELAY_KEY`, `FED_TOKEN_SECRET` (`openssl rand -hex 32`). Si un de ces éléments ressemble à un exemple ou à un test, l'application refuse de démarrer.
5. **Nginx** : `security/nginx/gegiss.conf` → `/etc/nginx/sites-available/`, adapter le domaine et le socket PHP-FPM, `nginx -t && systemctl reload nginx`.
6. **Droits et contrôle** : `sudo bash security/scripts/deploy-perms.sh /var/www/gegiss` doit afficher « PRODUCTION PRÊTE (0 anomalie) ».
7. **Contrôles** : `https://domaine/api/health.php` ; `security/scripts/check-security.sh /var/www/gegiss https://domaine`.
8. **Administrateur** : `php security/scripts/create-admin.php` ; première connexion avec changement de mot de passe obligatoire.
9. **Sauvegardes** : `security/cron/gegiss.cron`.
Ce qui reste à faire sur le serveur réel (HTTPS, Nginx, FPM, mail) n'a pas pu être testé ici.
