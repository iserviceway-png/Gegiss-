# GEGISS — ENVIRONNEMENT LOCAL (développement et essais)

Même application que `../production/`. Tout ce que vous faites ici utilise **votre base locale** `gegiss_local` : le garde-fou refuse toute connexion à un autre serveur que cette machine et toute base dont le nom ne finit pas par `_local`, `_test`, `_dev` ou `_demo`.

## Contenu
- `public_html/`, `config/`, `database/`, `security/`, `storage/` : identiques à la production.
- `tests/` : campagne de tests (PostgreSQL) — base jetable `gegiss_t`.
- `outils/` : `local-serve.bat|.sh` (serveur PHP local sur http://localhost:8080), `local-creer-base.sh|.bat` (crée et initialise `gegiss_local`).
- `.env.example.pgsql` / `.env.example.mysql` : modèles locaux (secrets sans valeur ailleurs, courrier en mode « log »).

## Démarrage en bref
Voir `../documentation-generale/GUIDE_INSTALLATION_LOCALE.md` (XAMPP, Laragon, PostgreSQL).
