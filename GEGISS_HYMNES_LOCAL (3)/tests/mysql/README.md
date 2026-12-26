# Batterie MySQL/MariaDB (V1.68)
Voir `docs/MYSQL_AUDIT_V1.68.md`. **Jamais exécutée sur MySQL à ce jour** (aucun serveur disponible) ; validée uniquement en mode de contrôle PostgreSQL (`DB_KIND=pg`).
- `run_mysql_tests.sh` : orchestrateur (refuse toute base dont le nom ne contient pas « test » et tout serveur non local).
- `portable.test.js` : scénarios portables (relais, sauvegardes, booléens).
