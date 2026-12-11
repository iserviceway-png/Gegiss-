#!/bin/sh
# Render impose le port via $PORT : Apache l'écoute.
set -e
P="${PORT:-10000}"
sed -i "s/^Listen .*/Listen ${P}/" /etc/apache2/ports.conf
sed -i "s/<VirtualHost \*:[0-9]*>/<VirtualHost *:${P}>/" /etc/apache2/sites-available/000-default.conf
# Les variables Render restent dans l'environnement du processus : PHP les lit par getenv() (config/db.php → g_env).
# Disque persistant Render (monté sur /var/data) : si présent, TOUS les fichiers y sont écrits (hymnes, enseignements, courriers, sauvegardes, journaux)
if [ -d /var/data ]; then
  for d in hymnes enseignements courrier backups logs; do mkdir -p "/var/data/$d"; done
  chown -R www-data:www-data /var/data; chmod 750 /var/data
  export HYMNES_STORAGE="${HYMNES_STORAGE:-/var/data/hymnes}"
  export ENSEIGNEMENTS_STORAGE="${ENSEIGNEMENTS_STORAGE:-/var/data/enseignements}"
  export COURRIER_STORAGE="${COURRIER_STORAGE:-/var/data/courrier}"
  export SERVER_BACKUP_DIR="${SERVER_BACKUP_DIR:-/var/data/backups}"
  export CSP_REPORT_DIR="${CSP_REPORT_DIR:-/var/data/logs}"
  echo "GEGISS: stockage persistant actif (/var/data)"
else
  echo "GEGISS: ATTENTION pas de disque persistant : les fichiers envoyés seront perdus au redéploiement"
fi
exec apache2-foreground
