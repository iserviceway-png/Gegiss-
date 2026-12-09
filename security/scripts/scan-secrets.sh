#!/usr/bin/env bash
# Usage : bash security/scripts/scan-secrets.sh  (à lancer à la racine du dépôt Git)
# Cherche des secrets dans l'historique Git. Si des résultats sortent : révoquer/remplacer la clé, puis purger l'historique (git filter-repo).
set -u
git rev-parse --git-dir >/dev/null 2>&1 || { echo "Pas un dépôt Git."; exit 2; }
if command -v gitleaks >/dev/null; then gitleaks detect --redact -v; exit $?; fi
echo "gitleaks absent — recherche simple par motifs :"
git log -p --all -G'(API_TOKEN|FED_TOKEN_SECRET|BACKUP_ENC_KEY|DB_PASS(WORD)?|MOMO_[A-Z_]*(KEY|SECRET)|TURN_SECRET|BEGIN (RSA |EC )?PRIVATE KEY|AKIA[0-9A-Z]{16})\s*[=:]\s*\S{8,}' --pretty=format:'== %h %an %ad' | grep -E '^(==|\+.*(=|:))' | head -200
git log --all --name-only --pretty=format: | sort -u | grep -E '(^|/)\.env$|hash\.php$|turn\.ini$|\.sql\.gz$|index\.zip$' 
