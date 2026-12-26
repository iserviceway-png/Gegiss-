#!/usr/bin/env bash
# Régénère API_TOKEN (48 car. hex) et FED_TOKEN_SECRET (48 car. hex) dans le .env.
# (V1.67) RELAY_KEY n'est plus utilisée (relais authentifié par compte) : elle n'est plus régénérée.
# BACKUP_ENC_KEY n'est JAMAIS modifiée par ce script : la changer rend illisibles les sauvegardes serveur existantes.
# Usage : rotate-secrets.sh [/chemin/.env]      (sauvegarde l'ancien fichier en .env.bak-AAAAMMJJ, droits 600)
# ATTENTION : changer FED_TOKEN_SECRET déconnecte tous les comptes ET invalide toutes les cartes QR des membres (réimpression).
# L'ancien fichier .env.bak-* contient les anciens secrets : déplacez-le hors du serveur (support chiffré) puis supprimez-le dès la vérification faite.
set -euo pipefail
ENV_FILE="${1:-$(cd "$(dirname "$0")/../.." && pwd)/.env}"
[ -f "$ENV_FILE" ] || { echo "Fichier introuvable : $ENV_FILE" >&2; exit 1; }
umask 077
cp "$ENV_FILE" "$ENV_FILE.bak-$(date +%Y%m%d)"
T=$(openssl rand -hex 24); F=$(openssl rand -hex 24)
sed -i -E "s/^API_TOKEN=.*/API_TOKEN=$T/; s/^FED_TOKEN_SECRET=.*/FED_TOKEN_SECRET=$F/" "$ENV_FILE"
chmod 600 "$ENV_FILE"
echo "Secrets régénérés dans $ENV_FILE (ancien fichier : $ENV_FILE.bak-$(date +%Y%m%d), à supprimer après vérification)."
echo "ATTENTION : tous les comptes sont déconnectés et les cartes QR des membres sont invalidées (FED_TOKEN_SECRET changé)."
echo "BACKUP_ENC_KEY n'a PAS été modifiée."
