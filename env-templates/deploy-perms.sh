#!/usr/bin/env bash
# Usage (en root) : sudo bash deploy-perms.sh [/var/www/gegiss]
# Applique les droits www-data et VÉRIFIE que la production est propre (tests/, secrets de test, .env hors public).
set -u
ROOT="${1:-/var/www/gegiss}"; WEB=www-data; BAD=0
ok(){ echo "  OK  $*"; }; ko(){ echo "  !!  $*"; BAD=$((BAD+1)); }
[ "$(id -u)" = 0 ] || { echo "Lancez ce script avec sudo."; exit 2; }
[ -d "$ROOT/public_html" ] || { echo "Introuvable : $ROOT/public_html"; exit 2; }

echo "== 1. Exclusion des éléments de développement"
for p in tests backups public_html/tests; do
  if [ -e "$ROOT/$p" ]; then ko "$ROOT/$p présent → supprimez-le (rm -rf)"; else ok "$p absent"; fi
done
[ -e "$ROOT/.env.test" ] || [ -e "$ROOT/tests/env.test" ] && ko "fichier env.test présent" || ok "aucun env.test"
find "$ROOT" \( -name 'env.test' -o -name '*.sql.bak' -o -name '.git' \) -not -path '*/node_modules/*' 2>/dev/null | grep -q . && ko "fichiers de test/Git trouvés (find $ROOT -name env.test -o -name .git)" || ok "pas de .git ni env.test"

echo "== 2. Droits"
chown -R root:"$WEB" "$ROOT"
find "$ROOT" -type d -exec chmod 750 {} +
find "$ROOT" -type f -exec chmod 640 {} +
[ -f "$ROOT/.env" ] && { chown root:"$WEB" "$ROOT/.env"; chmod 640 "$ROOT/.env"; ok ".env 640 root:$WEB"; } || ko ".env absent ($ROOT/.env)"
find "$ROOT/security/scripts" -name '*.sh' -exec chmod 750 {} + 2>/dev/null
mkdir -p "$ROOT/storage/courrier"
chown -R "$WEB":"$WEB" "$ROOT/storage"; chmod -R u=rwX,g=,o= "$ROOT/storage"; ok "storage/ inscriptible par $WEB seulement"

echo "== 3. Contrôles"
[ ! -e "$ROOT/public_html/.env" ] && ok ".env pas dans public/" || ko ".env dans public_html/ !"
m=$(stat -c %a "$ROOT/.env" 2>/dev/null); [ "${m:-999}" -le 640 ] && ok ".env droits $m" || ko ".env droits $m"
grep -q 'REMPLACEZ_PAR' "$ROOT/.env" 2>/dev/null && ko ".env contient encore REMPLACEZ_PAR… (DB_PASS)" || ok "DB_PASS renseigné"
grep -q '^APP_ENV=production' "$ROOT/.env" 2>/dev/null && ok "APP_ENV=production" || ko "APP_ENV n'est pas production"
nginx -t >/dev/null 2>&1 && ok "nginx -t valide" || ko "nginx -t en erreur"
[ -x "$ROOT/security/scripts/check-security.sh" ] && echo "   → puis : $ROOT/security/scripts/check-security.sh $ROOT https://votre-domaine.com"
echo; [ "$BAD" = 0 ] && echo "PRODUCTION PRÊTE (0 anomalie)" || { echo "$BAD anomalie(s) à corriger"; exit 1; }
