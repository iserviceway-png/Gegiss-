# Tests GEGISS (ne pas déployer sur le serveur de production)
Prérequis : PostgreSQL (psql, droit de créer une base), PHP 8.1+, Node 18+ ; pour `WITH_BROWSER=1` : `playwright` + Chromium.
```
export NODE_PATH=$(npm root -g)
export PGHOST=/tmp PGPORT=5432 PGUSER=postgres      # accès psql
WITH_BROWSER=1 tests/run_tests.sh                   # crée la base JETABLE « gegiss_t », applique les migrations, lance PHP, joue les suites
```
Suites : `server/courrier_circuit` (108), `server/roles_delegations` (71), `server/attaques_api` (41), `browser/*` (24).
Comptes de test et mots de passe de `server/seed.sql` / `env.test.example` : **tests uniquement**. MySQL n'est pas couvert (non exécuté).
Le limiteur de débit garde un état dans `/tmp/gegiss_rl` : le runner le vide avant chaque suite.
