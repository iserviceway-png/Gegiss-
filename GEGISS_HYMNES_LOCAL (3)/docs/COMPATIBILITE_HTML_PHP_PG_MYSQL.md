# GEGISS — Rapport de compatibilité HTML / PHP / PostgreSQL / MySQL (V1.63)

## 1. Architecture (inchangée)
- Interfaces : `public_html/index.html` (HTML5 + CSS3 + JavaScript), `style.css`, `app.js`. **Aucune page HTML n'a été convertie en PHP.**
- PHP uniquement pour les traitements à sécuriser côté serveur : `public_html/api/*.php` (health, membres, transactions, relay, fed_auth, courrier, rapports) + `config/*.php`.
- Un seul moteur par installation, choisi dans `.env` (`DB_DRIVER=pgsql|mysql`). Aucune écriture simultanée dans les deux bases ; aucune synchronisation entre moteurs.

## 2. Sélection du moteur (config/db.php)
| | PostgreSQL | MySQL / MariaDB |
|---|---|---|
| `.env` | `.env.example.pgsql` | `.env.example.mysql` |
| Pilote PDO | `pdo_pgsql` | `pdo_mysql` (utf8mb4) |
| Requêtes | préparées, `ATTR_EMULATE_PREPARES=false`, erreurs en exceptions | identique |
| Différences gérées dans le code | `ILIKE`, séquences (`lastInsertId`) via `g_is_pg()` | `LIKE`, `lastInsertId()` |
Aucune syntaxe propre à un moteur n'est utilisée ailleurs dans le PHP (recherche de `ILIKE`, `RETURNING`, `ON CONFLICT`, `::type`, `GROUP_CONCAT`… : une seule occurrence, protégée par `g_is_pg()`). Les dates sont calculées en PHP (UTC) et passées en paramètres.

## 3. Scripts SQL fournis
| Étape | PostgreSQL | MySQL |
|---|---|---|
| Installation complète (structure + données de base) | `gegiss_full.postgres.sql` | `gegiss_full.mysql.sql` |
| Audit | `04_audit_triggers` | `04_audit_triggers` |
| Rôles BD | `03_security_roles` (via `security/scripts/setup-db-users.sh`) | `03_security_roles` |
| Isolation par église | `05_row_level_security` (RLS natif) | **sans équivalent** : le contrôle est assuré par le PHP |
| Circuit courrier | `06`, `07`, `08`, `09` | `06`, `07`, `09` (InnoDB indexe seul les clés étrangères : pas de 08) |
| Retour arrière | `*.down.*` pour 06, 07, 08, 09 | `*.down.*` pour 06, 07, 09 |
Intégrité : clés primaires et étrangères, contraintes CHECK, index, transactions (`cr_tx`, verrou `FOR UPDATE`) ; journaux append-only protégés par déclencheurs dans les deux moteurs.

## 4. Contrôles réalisés
| Contrôle | Résultat |
|---|---|
| Parité structure `gegiss_full` (outil `tests/tools/parite_sql.py`) | 169 tables des deux côtés, **0 table ou colonne divergente** |
| PostgreSQL 16 : campagne complète (`tests/run_tests.sh`) | 109 + 71 + 41 + 66 contrôles serveur, 4 suites navigateur — **réussis** |
| PostgreSQL : migrations 06→09 appliquées, rejouées, annulées, réappliquées | réussi |
| Recherche statique de SQL propre à un moteur dans le PHP | conforme (voir §2) |
| **MySQL / MariaDB : exécution des scripts et des API** | **NON TESTÉ** : aucun serveur MySQL disponible dans l'environnement d'audit |

## 5. Limites honnêtes
- Les scripts MySQL (`gegiss_full`, 06, 07, 09 et leurs retours arrière) n'ont **jamais été exécutés**. Ils sont cohérents avec la version PostgreSQL (parité de structure), mais un déploiement MySQL doit d'abord être essayé **sur une copie** : installer, puis lancer manuellement les scénarios principaux (connexion, circuit de courrier, supervision). La campagne automatisée `tests/run_tests.sh` est écrite pour PostgreSQL ; une version MySQL reste à écrire.
- Sans RLS (MySQL), la séparation entre églises repose uniquement sur les contrôles du PHP : à valider par un test de contournement sur copie.
- Les modules locaux (Membres, Finances, Secrétariat…) gardent leurs données dans le navigateur ; leur protection serveur est un chantier distinct, non réalisé : la compatibilité des deux moteurs n'y change rien.

## 6. Installation
- **PostgreSQL** : `docs/INSTALLATION.md` (étapes 1 à 9) avec `.env.example.pgsql`.
- **MySQL** : mêmes étapes avec `mysql BASE < database/mysql/<script>`, `.env.example.mysql`, `DB_DRIVER=mysql`, sauter `05` et `08`.
