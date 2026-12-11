# GEGISS — mise en ligne sur Render (application) + Supabase (base PostgreSQL) + domaine gegiss.org

> État de ce guide : les scripts de base (`installer-base.php`, `create-admin.php`) ont été testés sur un PostgreSQL local.
> Le `Dockerfile` et `render.yaml` n'ont PAS pu être construits/testés par l'auteur (pas de Docker disponible) : suivez les journaux de déploiement Render au premier lancement.

## 1. Supabase — récupérer l'adresse de la base
1. supabase.com → votre projet → bouton **Connect** (en haut) → onglet **Session pooler** (important : Render n'accepte que l'IPv4, donc PAS la connexion « Direct »).
2. Notez : **Host** (`aws-0-XXXX.pooler.supabase.com`), **Port** `5432`, **User** (`postgres.IDPROJET`), **Database** `postgres`.
3. Mot de passe : celui du projet (Settings → Database → *Reset database password* si vous l'avez perdu). Ne l'envoyez à personne, ne le mettez pas dans GitHub.

> Le dossier `database/` reste **sur votre PC** (il est ignoré par Git et absent de l'image Render) : l'installation de la base se fait depuis votre PC, jamais depuis Render.

## 2. Installer la base (une seule fois, depuis votre PC Windows avec XAMPP)
1. Dans `C:\xampp\php\php.ini`, retirez le `;` devant `extension=pdo_pgsql` et `extension=pgsql`, puis enregistrez.
2. Dans le dossier du dépôt GEGISS : double-clic sur **INSTALLER_BASE_SUPABASE.bat**.
3. Répondez : hôte, utilisateur, mot de passe. L'écran doit afficher « OK » pour chaque fichier puis « Terminé sans erreur — 245 tables ».
4. Le script demande ensuite l'identifiant et le nom du **super administrateur** : le mot de passe est demandé puis devra être changé à la première connexion.

## 3. Render — créer le service
1. dashboard.render.com → **New +** → **Web Service** → connectez GitHub → choisissez le dépôt **Gegiss**.
2. Language/Runtime : **Docker** (Render détecte le `Dockerfile`). Region : la plus proche de votre base Supabase. Instance : **Starter** (le plan Free s'endort après 15 min : 1ère requête lente).
3. **Environment Variables** — ajoutez (voir `render.yaml`) :
   `APP_ENV=production` · `TRUST_PROXY=1` · `DB_DRIVER=pgsql` · `DB_HOST` · `DB_PORT=5432` · `DB_NAME=postgres` · `DB_USER` · `DB_PASS` · `DB_SSLMODE=require`
   + 3 secrets à générer sur votre PC : `php security/scripts/generer-secrets.php` → copiez `API_TOKEN`, `FED_TOKEN_SECRET`, `BACKUP_ENC_KEY` (valeurs différentes entre elles).
4. **Create Web Service** → attendez « Live ». Ouvrez `https://VOTRE-SERVICE.onrender.com/api/health.php` → `{"ok":true}`.
   Si Render affiche « health check failed » : dans Settings, videz le champ *Health Check Path*.

## 4. Domaine gegiss.org
1. Render → votre service → **Settings → Custom Domains → Add** : `gegiss.org` puis `www.gegiss.org`.
2. Chez votre registrar (là où vous avez acheté le domaine) : créez les enregistrements DNS **exactement** comme Render les indique (CNAME pour `www`, A ou ALIAS pour `gegiss.org`). Supprimez les anciens enregistrements A/AAAA qui pointent ailleurs.
3. Cliquez **Verify** ; le certificat HTTPS est émis automatiquement (quelques minutes à 1 h).

## 5. Dernières étapes
- Connectez-vous avec le super administrateur ; changez le mot de passe.
- Sur votre PC : `PREPARER_RESSOURCES.bat` (empreintes face-api + police locale), puis dans GitHub Desktop : commit + Push → Render redéploie tout seul.
- Checklist CSP : `security/LOTS_CSP_CHECKLIST.md`.

## 6. Où sont vos données — et comment ne rien perdre
| Quoi | Où | Perdu au redéploiement ? |
|---|---|---|
| Membres, finances, comptes, tout l'enregistrement | **Base Supabase** | **Non** (hors de Render) |
| Fichiers : hymnes, enseignements, courriers PDF, sauvegardes serveur | `storage/` sur le disque Render | **Oui, sans disque persistant** |
| Journaux (CSP, sécurité) | onglet Logs de Render | rotation automatique, peu important |

**Pour les fichiers** : Render → votre service → **Disks → Add Disk** : *Mount Path* = `/var/data`, taille 1 à 5 Go (offre payante : service « Starter » + environ 0,25 $/Go/mois ; vérifiez le tarif affiché). L'application détecte `/var/data` et y range tout toute seule.
**Pour la base** : activez la sauvegarde gratuite `.github/workflows/sauvegarde-bdd.yml` (dépôt GitHub **privé** + 2 secrets `DATABASE_URL` et `BACKUP_PASSPHRASE`) : une sauvegarde chiffrée chaque nuit, gardée 30 jours. Testez-la une fois : Actions → « Sauvegarde base GEGISS » → Run workflow. (Fichier non testé par l'auteur.)
**Supabase gratuit** : pause après 1 semaine sans activité (visitez le site régulièrement) ; le plan Pro offre les sauvegardes intégrées.

## 7. Autres limites
- Pas de tâches cron dans ce service (sauvegardes quotidiennes `security/cron/`) : utilisez la sauvegarde GitHub ci-dessus.
- Compte base `postgres` utilisé directement (pas de rôle `gegiss_app` ni d'isolation RLS ; l'isolation par église est faite par l'application).
