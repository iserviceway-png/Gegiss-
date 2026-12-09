# Audit MySQL/MariaDB — V1.68 (Étape 3, lot 5)

> **Statut : audit STATIQUE + batterie prête à lancer. AUCUN serveur MySQL/MariaDB n'était disponible : rien de ce document n'a été exécuté sous MySQL. Ne pas considérer MySQL comme validé.**
> La batterie `tests/mysql/run_mysql_tests.sh` a été validée en la rejouant sur PostgreSQL (`DB_KIND=pg`, 25/25) : cela prouve que les scripts de test fonctionnent, pas que MySQL fonctionne.

## 1. Méthode
- `tests/tools/audit_mysql_statique.py` (lit les 18 fichiers SQL MySQL et tout le PHP) : constructions PostgreSQL, `||`, moteur/charset, booléens, `GROUP BY`, `LIMIT ?`, mode SQL, **parité de schéma PostgreSQL ↔ MySQL** (tables et colonnes). Résultat : **0 anomalie** (179 tables de chaque côté ; seul écart voulu : `courrier_missions.active_key`, colonne générée qui remplace l'index unique partiel PostgreSQL).
- Relecture manuelle des points que vous avez demandés (tableau 2).
- Batterie exécutable `tests/mysql/` (à lancer par vos soins sur un serveur de TEST local).

## 2. Points demandés
| Point | Constat | Action |
|---|---|---|
| Booléens `TINYINT(1)` / `BOOLEAN` | Colonnes booléennes en `TINYINT(1)` (contrôle statique + contrôle `information_schema` dans la batterie). Écritures : `g_query()` lie les booléens en `PDO::PARAM_BOOL` ; lectures : `filter_var(..., FILTER_VALIDATE_BOOLEAN)` partout (aucune comparaison `=== true`). | Aucune correction nécessaire (à confirmer à l'exécution). |
| `ONLY_FULL_GROUP_BY` | **Une seule** requête `GROUP BY` dans le PHP (`rapports.php`, donateurs) : toutes les colonnes non agrégées sont dans le `GROUP BY` → conforme. Les autres agrégats sont sans colonne simple. | **Mode SQL imposé par session** (`config/db.php`) : `STRICT_ALL_TABLES, ONLY_FULL_GROUP_BY, NO_ZERO_IN_DATE, NO_ZERO_DATE, ERROR_FOR_DIVISION_BY_ZERO, NO_ENGINE_SUBSTITUTION` (surchargeable : `DB_SQL_MODE`). |
| `||` → `CONCAT()` | Aucun `||` dans le SQL du PHP ni des fichiers MySQL (balayage automatique). Les `||` n'existent que dans les tests PostgreSQL. | Aucune. |
| Moteur `InnoDB` | Toutes les `CREATE TABLE` portent `ENGINE=InnoDB … utf8mb4` (balayage) ; la batterie contrôle `information_schema.tables.engine`. | `NO_ENGINE_SUBSTITUTION` ajouté (aucun repli silencieux). |
| `AUTO_INCREMENT` vs séquences à la restauration | `mysqldump` conserve `AUTO_INCREMENT=n`. **Nouveau** : `restore-db.sh` vérifie après restauration que, pour chaque table, le prochain identifiant dépasse le plus grand existant (sinon **code 3 + alerte**). Contrôle positif **testé sur PostgreSQL** (séquence abaissée → code 3) ; branche MySQL **écrite, non exécutée**. | Fait / à valider sous MySQL. |

## 3. Autres écarts trouvés et traités
| Réf | Constat | Traitement |
|---|---|---|
| M-A | `INSERT IGNORE` (relais) masquerait aussi les erreurs de clé étrangère et de troncature | remplacé par `INSERT … ON DUPLICATE KEY UPDATE k = k` (PostgreSQL : `ON CONFLICT DO NOTHING`) ; testé sur PostgreSQL |
| M-B | Migration 12 MySQL non idempotente (`ALTER … ADD COLUMN` rejoué = erreur) et `.down` non rejouable | réécrites avec gardes `information_schema` (procédures temporaires, même modèle que la migration 06) ; **non exécutées** |
| M-C | Identifiants MySQL passés par variable d'environnement (`MYSQL_PWD`) dans `backup-db.sh` / `restore-db.sh` | fichier temporaire 0600 (`--defaults-extra-file`), supprimé en sortie ; `--hex-blob` ajouté |
| M-D | Collation `utf8mb4_unicode_ci` : comparaisons insensibles à la casse **et aux accents** ; PostgreSQL est sensible | clés de fédération du relais comparées en `COLLATE utf8mb4_bin` sous MySQL ; autres colonnes : voir limites |
| M-E | Mode SQL non imposé | voir ci-dessus |

## 4. Limites et risques restants (NON validés)
1. **Aucune exécution MySQL** (migrations, API, relais, sauvegardes, restauration, scripts).
2. **Pas de RLS sous MySQL** : l'isolation entre églises ne repose que sur les contrôles applicatifs (testés sous PostgreSQL, y compris avec le rôle RLS, mais la défense en profondeur RLS n'existe pas sous MySQL).
3. Collation insensible à la casse/accents sur `users.login`, `legacy_id`, noms d'églises : deux identifiants ne différant que par la casse entrent en collision sous MySQL (comportement différent de PostgreSQL ; à tester).
4. Migration 08 (index de clés étrangères du courrier) : pas de fichier MySQL (InnoDB crée automatiquement l'index d'une clé étrangère) ; les index de performance spécifiques ne sont **pas** vérifiés.
5. DDL MySQL non transactionnel : une migration interrompue peut laisser un état partiel (les gardes les rendent rejouables). Restauration MySQL : **jamais par-dessus une base non vide** (refusée) ; utiliser une base neuve puis basculer `DB_NAME`.
6. Versions : MySQL ≥ 8.0.16 (contraintes `CHECK`) ou MariaDB ≥ 10.6 supposées.

## 5. Lancer la batterie
```
export DB_KIND=mysql MYSQL_TEST_HOST=127.0.0.1 MYSQL_TEST_PORT=3306 MYSQL_TEST_USER=root MYSQL_TEST_PASS='…'
bash tests/mysql/run_mysql_tests.sh        # crée gegiss_mysql_test et gegiss_mysql_test_restore (noms contenant « test » exigés)
```
Elle : applique les migrations deux fois, contrôle la structure, joue la batterie portable (relais R1/R3/R5, sauvegardes R2, booléens), teste le retour arrière de la migration 12, puis sauvegarde/restaure avec les vrais scripts et compare toutes les tables (`CHECKSUM TABLE`). Envoyez-moi `tests/mysql/dernier_resultat_mysql.txt` et la sortie : je corrigerai ce qui échoue.
