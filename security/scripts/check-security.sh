#!/usr/bin/env bash
# Contrôle de sécurité d'un déploiement GEGISS.
# Usage : check-security.sh /chemin/du/projet [https://votre-domaine.com]
#   - 1er argument : racine du projet (celle qui contient .env, config/, public_html/)
#   - 2e argument (optionnel) : URL publique → tests HTTP (en-têtes, fichiers interdits, API protégée)
# Code de sortie : nombre d'anomalies critiques (0 = OK).
ROOT="${1:-$(cd "$(dirname "$0")/../.." && pwd)}"; URL="${2:-}"; URL="${URL%/}"
ok(){ printf '  \033[32mOK\033[0m    %s\n' "$1"; }; ko(){ printf '  \033[31mÉCHEC\033[0m %s\n' "$1"; FAIL=$((FAIL+1)); }; wn(){ printf '  \033[33mAVERT\033[0m %s\n' "$1"; }
FAIL=0
echo "== Fichiers et droits ($ROOT)"
[ -f "$ROOT/.env" ] && ok ".env présent" || ko ".env absent"
if [ -f "$ROOT/.env" ]; then
  m=$(stat -c %a "$ROOT/.env"); [ "$m" -le 640 ] && ok ".env droits $m" || ko ".env droits $m (attendu 600 ou 640 : chmod 600 .env)"
  . "$(dirname "$0")/_env.sh"; ENV_FILE="$ROOT/.env"
  t=$(envget API_TOKEN); [ ${#t} -ge 32 ] && ok "API_TOKEN ≥ 32 caractères" || ko "API_TOKEN absent ou trop court"
  k=$(envget RELAY_KEY); [ ${#k} -ge 16 ] && ok "RELAY_KEY ≥ 16 caractères" || ko "RELAY_KEY absente ou trop courte"
  [ "$(envget DB_PASS)" = "VotreMotDePasse" ] && ko "DB_PASS est encore la valeur d'exemple"
  [ "$(envget DB_USER)" = "root" ] && ko "DB_USER=root : utilisez le compte gegiss_app (setup-db-users.sh)"
  [ "$(envget APP_ENV)" = "production" ] && ok "APP_ENV=production" || wn "APP_ENV n'est pas « production »"
fi
[ -e "$ROOT/public_html/.env" ] && ko ".env dans public_html !" || ok "pas de .env dans public_html"
for d in config database security; do [ -e "$ROOT/public_html/$d" ] && ko "$d/ est dans public_html" || ok "$d/ hors de public_html"; done
find "$ROOT/public_html" \( -name '*.sql' -o -name '*.bak' -o -name '*.log' -o -name '.env*' -o -name '*.zip' \) 2>/dev/null | grep -q . && ko "fichiers sensibles dans public_html : $(find "$ROOT/public_html" \( -name '*.sql' -o -name '*.bak' -o -name '*.log' -o -name '.env*' -o -name '*.zip' \) | head -3 | tr '\n' ' ')" || ok "aucun fichier sensible dans public_html"
w=$(find "$ROOT/public_html" "$ROOT/config" -perm -o+w -type f 2>/dev/null | head -3); [ -z "$w" ] && ok "aucun fichier modifiable par tous" || ko "fichiers world-writable : $w"
if command -v php >/dev/null; then
  for f in $(find "$ROOT/public_html/api" "$ROOT/config" -name '*.php'); do php -l "$f" >/dev/null 2>&1 || ko "erreur de syntaxe : $f"; done; ok "syntaxe PHP vérifiée"
  [ "$(php -r 'echo version_compare(PHP_VERSION,"8.1.0",">=")?1:0;')" = 1 ] && ok "PHP $(php -r 'echo PHP_VERSION;')" || ko "PHP 8.1+ requis"
  php -m | grep -qiE '^(pdo_mysql|pdo_pgsql)$' && ok "extension PDO MySQL/PostgreSQL" || ko "pdo_mysql / pdo_pgsql absente"
  php -m | grep -qi '^mbstring$' && ok "mbstring" || ko "mbstring absente"
fi
if [ -n "$URL" ]; then
  echo "== HTTP ($URL)"
  command -v curl >/dev/null || { ko "curl manquant"; exit $FAIL; }
  code(){ curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$@"; }
  [ "$(code "${URL/https:/http:}/")" = 301 ] && ok "HTTP → HTTPS (301)" || wn "http:// ne redirige pas vers https://"
  H=$(curl -sI --max-time 15 "$URL/")
  for h in 'strict-transport-security' 'x-content-type-options: nosniff' 'x-frame-options' 'referrer-policy' 'content-security-policy' 'permissions-policy'; do echo "$H" | grep -qi "^$h" && ok "en-tête $h" || wn "en-tête manquant : $h"; done
  echo "$H" | grep -qiE '^(server: .*[0-9]|x-powered-by)' && wn "version du serveur / X-Powered-By exposée"
  for p in .env config/db.php database/mysql/01_schema.mysql.sql database/DATA_MODEL.md security/README.md .htaccess api/_init.php; do c=$(code "$URL/$p"); case "$c" in 403|404) ok "/$p refusé ($c)";; *) ko "/$p accessible ($c)";; esac; done
  [ "$(code "$URL/api/health.php")" = 200 ] && ok "/api/health.php répond" || ko "/api/health.php ne répond pas 200"
  [ "$(code "$URL/api/membres.php")" = 401 ] && ok "API membres protégée (401 sans jeton)" || ko "API membres NON protégée"
  [ "$(code "$URL/api/transactions.php")" = 401 ] && ok "API transactions protégée (401 sans jeton)" || ko "API transactions NON protégée"
  [ "$(code -X POST -d '{"key":"x"}' "$URL/api/relay.php?a=pull")" = 401 ] && ok "relais protégé (clé invalide → 401)" || ko "relais : réponse inattendue"
  [ "$(code -X DELETE "$URL/api/membres.php")" = 405 ] || wn "méthode DELETE non refusée en 405 (peut être 401 si le jeton est vérifié avant)"
  [ "$(code -A sqlmap/1.7 "$URL/api/health.php")" = 403 ] && ok "scanners connus refusés (403)" || wn "User-Agent « sqlmap » non refusé"
fi
echo; [ $FAIL -eq 0 ] && echo "Résultat : aucune anomalie critique." || echo "Résultat : $FAIL anomalie(s) critique(s) à corriger."
exit $FAIL
