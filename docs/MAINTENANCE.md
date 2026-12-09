# GEGISS — Sauvegarde, restauration, maintenance

## Sauvegarde (vérifiée)
`security/scripts/backup-db.sh` — dump MySQL ou PostgreSQL → gzip → **chiffrement AES-256** (PBKDF2, 600 000 itérations) → empreinte SHA-256 → rotation (30 jours par défaut).
Paramètres dans `.env` : `BACKUP_DIR` (hors `public_html`), `BACKUP_PASSPHRASE` (≥ 16 car., **à conserver séparément** : sans elle la sauvegarde est illisible), `BACKUP_KEEP_DAYS`, `BACKUP_DB_USER/PASS` (compte propriétaire).
Planification : `security/cron/gegiss.cron` (02:30 chaque jour). Sauvegardez aussi `storage/courrier/` (pièces jointes) et `.env` (dans un coffre, pas avec les dumps).

## Restauration (vérifiée)
`security/scripts/restore-db.sh sauvegarde.sql.gz.enc` — vérifie l'empreinte (un fichier altéré est refusé), demande de taper `OUI`, puis recharge dans la base `DB_NAME` (qui doit exister). **Écrase les tables de mêmes noms** : restaurez de préférence dans une base vierge puis basculez.
Essai conseillé chaque trimestre : restaurer dans une base de test et comparer le nombre de lignes.

## Surveillance
- Journal applicatif : lignes `GEGISS-SECURITY event=… ip=…` (lues par fail2ban : `security/fail2ban/`).
- `security/scripts/check-security.sh <racine> https://domaine` (hebdomadaire par cron) : 0 anomalie critique attendue.
- Surveiller : erreurs 5xx, 429 répétés (force brute), événements `courrier_deleg_*`, `courrier_norole`, `rapport_denied_*`.

## Opérations courantes
- **Rotation des secrets** : `security/scripts/rotate-secrets.sh` (puis ressaisir la clé du relais dans ⚙️ Serveur sur chaque appareil ; les sessions fédérales en cours sont invalidées).
- **Compte bloqué / départ d'un responsable** : bloquer le compte (`is_blocked`) ; ne jamais supprimer un compte référencé par l'historique du courrier (`security/scripts/purge-courrier-accounts.php` le bloque automatiquement s'il est référencé).
- **Délégation** : accordée/révoquée par le directeur concerné (menu « 🤝 Délégations » du circuit) ; expire seule.
- **Mise à jour** : voir `INSTALLATION.md` § Mise à jour.
- **Retour arrière SQL** : scripts `*.down.*.sql` (06, 07, 08) — sauvegarde d'abord.
