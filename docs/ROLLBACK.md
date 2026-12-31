# GEGISS — Retour en arrière (30/12/2026)

## Avant de mettre en ligne
1. Sauvegarde chiffrée de la base : `security/scripts/backup-db.sh` (voir l'en-tête du script pour `BACKUP_DIR` et `BACKUP_PASSPHRASE`). Conservez la phrase secrète HORS du serveur.
2. Étiquette Git : `git tag avant-securite-20261230 && git push origin avant-securite-20261230` (permet de revenir à la version précédente du code).
3. Sur Supabase : sauvegarde manuelle (Database > Backups) avant d'appliquer une migration.

## Revenir au code précédent
- Render : onglet « Events/Deploys » > choisir le déploiement précédent > « Rollback ». Ou : `git revert <commit>` puis push.

## Revenir sur la migration 73 (visites)
`DROP TABLE IF EXISTS site_visits;` — sans effet sur le reste de l'application (le service des visites répond alors « non configuré »).
Migrations 71 et 72 : voir leurs fichiers `.down`.

## Restaurer une sauvegarde de la base
`GEGISS_ENV_FILE=/chemin/.env.restauration bash security/scripts/restore-db.sh --yes sauvegarde.sql.gz.enc` — la base cible doit être vide (ou `--replace`, qui prend d'abord une sauvegarde de sécurité automatique). Testé le 30/12/2026 en local : base sauvegardée puis restaurée dans une base vierge, mêmes comptes (6 membres, 4 utilisateurs, 2 églises, 265 tables) ; un fichier altéré est refusé sans rien modifier.

## Arrêts d'urgence côté navigateur (sans redéployer)
`window.GG_FORM_CLEAN_OFF=true` (nettoyage des formulaires) · `window.GG_CONSENT_OFF=true` (bannière/compteur).
