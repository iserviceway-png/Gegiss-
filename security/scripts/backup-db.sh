#!/usr/bin/env bash
# Sauvegarde compressée ET chiffrée (AES-256) de la base GEGISS, avec empreinte SHA-256 et rotation.
# Prérequis : mysqldump (MySQL/MariaDB) ou pg_dump (PostgreSQL), openssl, gzip.
# Configuration dans le .env à la racine du projet (en plus des variables DB_*) :
#   BACKUP_DIR=/home/UTILISATEUR/backups          (HORS public_html ; défaut : <projet>/backups)
#   BACKUP_PASSPHRASE=une phrase secrète longue    (16 caractères min. CONSERVEZ-LA AILLEURS : sans elle, la sauvegarde est illisible)
#   BACKUP_KEEP_DAYS=30
#   BACKUP_DB_USER / BACKUP_DB_PASS   compte propriétaire de la base (lecture complète). Obligatoire dès que gegiss_app / gegiss_ro
#                                      sont utilisés : ils ne peuvent pas lire les colonnes secrètes ni contourner l'isolation par église.
# Les sauvegardes « gegiss-securite-* » (faites avant une restauration) ne sont JAMAIS supprimées par la rotation.
# La phrase secrète ne doit pas rester seulement dans ce .env : conservez-en une copie HORS du serveur.
# Restauration : restore-db.sh
set -euo pipefail
umask 077
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; ENV_FILE="${GEGISS_ENV_FILE:-$ROOT/.env}"
. "$(dirname "$0")/_env.sh"
DRIVER=$(envget DB_DRIVER); DRIVER=${DRIVER:-mysql}
HOST=$(envget DB_HOST); HOST=${HOST:-localhost}; NAME=$(envget DB_NAME); USER_=$(envget BACKUP_DB_USER); PASS=$(envget BACKUP_DB_PASS)
[ -n "$USER_" ] || { USER_=$(envget DB_USER); PASS=$(envget DB_PASS); }
PORT=$(envget DB_PORT)
DIR=$(envget BACKUP_DIR); DIR=${DIR:-$ROOT/backups}; KEEP=$(envget BACKUP_KEEP_DAYS); KEEP=${KEEP:-30}
export GEGISS_BK_PASS; GEGISS_BK_PASS=$(envget BACKUP_PASSPHRASE)
for o in DB_PASS API_TOKEN FED_TOKEN_SECRET; do [ "$GEGISS_BK_PASS" != "$(envget $o)" ] || { echo "BACKUP_PASSPHRASE ne doit pas être identique à $o" >&2; exit 1; }; done
[ ${#GEGISS_BK_PASS} -ge 16 ] || { echo "BACKUP_PASSPHRASE (16 caractères minimum) manquante dans .env" >&2; exit 1; }
[ -n "$NAME" ] && [ -n "$USER_" ] || { echo "DB_NAME / DB_USER manquants dans .env" >&2; exit 1; }
mkdir -p "$DIR"; chmod 700 "$DIR"
PFX=${GEGISS_BK_PREFIX:-gegiss}; case "$PFX" in gegiss|gegiss-securite*) ;; *) echo "GEGISS_BK_PREFIX invalide" >&2; exit 1;; esac
OUT="$DIR/$PFX-$(date +%Y%m%d-%H%M%S).sql.gz.enc"
[ ! -e "$OUT" ] || { echo "Fichier de sauvegarde déjà existant : aucun écrasement" >&2; exit 1; }
CNF=""; trap '[ -z "$CNF" ] || rm -f "$CNF"' EXIT
# V1.68 : identifiants MySQL dans un fichier temporaire 0600 (et non en variable d'environnement visible dans /proc)
my_cnf() { CNF=$(mktemp); chmod 600 "$CNF"; printf '[client]\nhost=%s\nuser=%s\npassword=%s\n%s' "$HOST" "$USER_" "$PASS" "${PORT:+port=$PORT}" > "$CNF"; }
dump() {
  case "$DRIVER" in
    mysql|mariadb) my_cnf; mysqldump --defaults-extra-file="$CNF" --single-transaction --hex-blob --routines --triggers --no-tablespaces --default-character-set=utf8mb4 "$NAME" ;;
    pgsql|postgres) PGPASSWORD="$PASS" pg_dump -h "$HOST" ${PORT:+-p "$PORT"} -U "$USER_" --no-owner --no-privileges "$NAME" ;;
    *) echo "DB_DRIVER inconnu : $DRIVER" >&2; return 1 ;;
  esac
}
if ! dump | gzip -9 | openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -pass env:GEGISS_BK_PASS -out "$OUT"; then
  rm -f "$OUT"; echo "ÉCHEC de la sauvegarde" >&2; exit 1
fi
[ -s "$OUT" ] || { rm -f "$OUT"; echo "Sauvegarde vide" >&2; exit 1; }
( cd "$DIR" && sha256sum "$(basename "$OUT")" > "$(basename "$OUT").sha256" )
# rotation
find "$DIR" -maxdepth 1 -type f \( -name 'gegiss-2*.sql.gz.enc' -o -name 'gegiss-2*.sql.gz.enc.sha256' \) -mtime +"$KEEP" -delete
echo "$(date '+%F %T') OK  $OUT ($(du -h "$OUT" | cut -f1))"
