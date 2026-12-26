# Dossier security/ — à placer HORS de public_html

| Élément | Rôle |
|---|---|
| `apache/gegiss-security.conf`, `nginx/gegiss.conf` | durcissement du serveur web (TLS, en-têtes, blocage des fichiers sensibles) |
| `modsecurity/gegiss-rules.conf` | règles WAF (injection SQL, XSS, scanners) |
| `fail2ban/` | filtres + jail lisant les lignes `GEGISS-SECURITY event=… ip=…` |
| `php.ini.recommended` | durcissement PHP |
| `cron/gegiss.cron` | sauvegarde chiffrée, contrôle de sécurité, rotation |
| `scripts/` | `backup-db.sh`, `restore-db.sh`, `rotate-secrets.sh`, `setup-db-users.sh`, `check-security.sh`, `create-admin.php` |

Ne jamais publier ce dossier : `.htaccess` ci-joint refuse tout accès web.
Voir le `README.md` principal pour l'ordre d'installation.
