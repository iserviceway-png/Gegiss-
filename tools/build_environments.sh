#!/usr/bin/env bash
# Génère GEGISS/{production,local,documentation-generale} À PARTIR DU MÊME CODE SOURCE (une seule application, deux environnements).
# Usage : bash tools/build_environments.sh [dossier_de_sortie]   (défaut : ../GEGISS)
set -euo pipefail
SRC="$(cd "$(dirname "$0")/.." && pwd)"; OUT="${1:-$SRC/../GEGISS}"; rm -rf "$OUT"; mkdir -p "$OUT"; OUT="$(cd "$OUT" && pwd)"
CODE=(public_html config database security docs README.md)
for ENV in production local; do
  D="$OUT/$ENV"; mkdir -p "$D"
  for x in "${CODE[@]}"; do cp -a "$SRC/$x" "$D/"; done
  # V1.64 : en production, membres et comptes passent OBLIGATOIREMENT par le serveur ; en local, mode serveur activable (assistant de migration)
  if [ "$ENV" = production ]; then SR=true; else SR=false; fi
  printf '/* Configuration non secrète (%s). serverRequired:true = membres et comptes exclusivement sur le serveur. */\nwindow.GEGISS_CFG={serverRequired:%s};\n' "$ENV" "$SR" > "$D/public_html/gegiss-config.js"
  mkdir -p "$D/storage/logs" "$D/storage/uploads" "$D/storage/backups" "$D/storage/courrier"
  for d in logs uploads backups courrier; do touch "$D/storage/$d/.gitkeep"; done
  rm -f "$D/.env" "$D"/storage/courrier/* 2>/dev/null || true
  # modèles de configuration : fournis séparément du dossier public, jamais de secret réel
  for E in pgsql mysql; do cp "$SRC/env-templates/$ENV.$E.env.example" "$D/.env.example.$E"; done
  cp "$SRC/env-templates/$ENV.README.md" "$D/LISEZ-MOI-$ENV.md"
done
# --- production : aucun outil de test/démonstration, scripts de déploiement
cp "$SRC/env-templates/gegiss.nginx.conf" "$OUT/production/security/nginx/gegiss.conf"
cp "$SRC/env-templates/deploy-perms.sh" "$OUT/production/security/scripts/deploy-perms.sh"; chmod 750 "$OUT/production/security/scripts/deploy-perms.sh"
# --- local : tests + outils de poste de travail (XAMPP / Laragon / PostgreSQL)
cp -a "$SRC/tests" "$OUT/local/tests"; rm -f "$OUT/local/tests/env.test"
mkdir -p "$OUT/local/outils"; cp "$SRC/env-templates/local-"* "$OUT/local/outils/"
cp "$SRC/tools/"*.py "$OUT/local/outils/" 2>/dev/null || true
# --- applications Android / Windows (coques) : sources + workflow de construction
mkdir -p "$OUT/applications/tools"; cp -a "$SRC/mobile" "$SRC/desktop" "$SRC/.github" "$OUT/applications/"; cp "$SRC/tools/generate_app_icons.py" "$OUT/applications/tools/"
rm -rf "$OUT/applications/mobile/node_modules" "$OUT/applications/desktop/node_modules" "$OUT/applications/desktop/dist"
# --- documentation générale
mkdir -p "$OUT/documentation-generale"; cp "$SRC/env-templates/documentation-generale/"* "$OUT/documentation-generale/"
cp "$SRC/docs/"*.md "$OUT/documentation-generale/" 
cp "$SRC/tools/build_environments.sh" "$OUT/documentation-generale/build_environments.sh"
# inventaire généré depuis l'arbre réel
INV="$OUT/documentation-generale/INVENTAIRE_FICHIERS_ET_DONNEES.md"
{ echo "# Inventaire des fichiers, dépendances et données locales (généré)"; echo
  echo "## 1. Fichiers par environnement"; echo; echo "| Dossier | Fichiers | Taille |"; echo "|---|---|---|"
  for ENV in production local; do for d in "$OUT/$ENV"/*/; do n=$(find "$d" -type f | wc -l); sz=$(du -sk "$d" | cut -f1); echo "| $ENV/$(basename "$d") | $n | ${sz} Ko |"; done; done
  echo; echo "## 2. Points d'entrée PHP (public_html/api)"; echo; for f in "$OUT"/production/public_html/api/*.php; do echo "- \`$(basename "$f")\` ($(wc -l < "$f") lignes)"; done
  echo; echo "## 3. Données encore dans le navigateur (localStorage « egl_v2 », non migrées)"; echo
  echo "membres, bapteme, depts, acts, cultes, entrees, sorties (finances), clot, biens, archTreso, archivesBiens, archivesMembres, docs, corr (secrétariat), users, roles, eglises, transferts, fedResp, contact, chat, gcv, minperso, progSem/progPas, logArch, trash, rapHist, statutDemandes… (liste exhaustive : fonction \`dflt()\` de index.html)."
  echo; echo "Déjà gérées par le serveur : circuit de courrier (courriers, missions, historique, pièces jointes, délégations, fonctions, sessions, journal de supervision), comptes fédéraux (federation_accounts), API membres/transactions, rapports."
  echo; echo "## 4. Dépendances"; echo; echo "PHP 8.1+ (pdo_pgsql ou pdo_mysql, mbstring, openssl, fileinfo, json) ; PostgreSQL 13+ ou MySQL 8/MariaDB 10.6+ ; Nginx+PHP-FPM ou Apache 2.4 ; tests : node 18+, playwright, chromium, psql ; bibliothèques JS chargées depuis cdn.jsdelivr.net / unpkg.com (voir la CSP)."
} > "$INV"
find "$OUT" -name '*.pyc' -delete
echo "Environnements générés dans $OUT"
