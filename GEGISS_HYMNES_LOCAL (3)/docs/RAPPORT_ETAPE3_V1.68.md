# GEGISS V1.68 — Rapport de l'ÉTAPE 3 (MySQL statique, R3, R4, R5, B4)

Date : 2026-11-13. **Environnement de test PostgreSQL uniquement.** Rien déployé, aucune migration en production, aucune donnée supprimée, Q2 non touché, option 2 non développée.
Légende : **Écrit** · **Exécuté** · **Testé** (test automatisé réussi) · **Validé** (prouvé dans le milieu cible — *rien n'est validé en production ni sous MySQL*).

## 0. Point essentiel sur MySQL
Aucun serveur MySQL/MariaDB n'existe dans mon environnement (réseau fermé, installation impossible). Conformément à votre accord : **audit statique + batterie prête à lancer**. Tout ce qui touche MySQL est **écrit mais NON exécuté**. La batterie a été rejouée sur PostgreSQL (mode de contrôle, 25/25) pour prouver que *les scripts de test eux-mêmes* fonctionnent : ce n'est pas une validation MySQL.

## 1. Sauvegardes avant modification
`avant-etape3-20261112.tgz` + dump de la base de test (SHA-256 vérifié) ; toutes les sauvegardes précédentes conservées intactes.

## 2. Lot 5 — Audit MySQL (détail : `docs/MYSQL_AUDIT_V1.68.md`)
- Outil `tests/tools/audit_mysql_statique.py` : 18 fichiers SQL MySQL + tout le PHP + **parité de schéma 179/179 tables et colonnes** → **0 anomalie** (écart voulu : `courrier_missions.active_key`).
- Vos points : booléens (TINYINT(1), liaison `PARAM_BOOL`, lecture `filter_var`) ✔ à confirmer à l'exécution ; `ONLY_FULL_GROUP_BY` : 1 seule requête GROUP BY, conforme, **mode SQL strict imposé par session** (`DB_SQL_MODE`) ; `||` : aucun dans le SQL applicatif ; InnoDB : partout + `NO_ENGINE_SUBSTITUTION` ; `AUTO_INCREMENT` : `restore-db.sh` vérifie les compteurs après restauration (code 3 si en retard) — **contrôle positif testé sur PostgreSQL**, branche MySQL non exécutée.
- Corrigé : `INSERT IGNORE` → `ON DUPLICATE KEY UPDATE` ; migration 12 MySQL **idempotente** (+ `.down` rejouable) ; identifiants MySQL dans un fichier 0600 (plus de `MYSQL_PWD`) ; comparaison exacte (`utf8mb4_bin`) des clés de fédération du relais.
- Batterie `tests/mysql/run_mysql_tests.sh` : migrations ×2, structure, scénarios portables, retour arrière 12, sauvegarde/restauration avec `CHECKSUM TABLE`. Refuse toute base sans « test » dans le nom et tout serveur non local.

## 3. Lots 1–4 (testés sur PostgreSQL)
- **R3** : insertion atomique, réponse uniforme « identifiant indisponible » (plus d'oracle), suspension 429 + journalisation en cas d'abus. **Limite** : le premier écrivain garde l'identifiant (déni possible si l'identifiant futur est connu, jamais d'altération) ; correction structurelle à décider.
- **R4** : le client ne marque « envoyé » que ce que le serveur accepte (`accepted`) ; les refusés restent signalés, ne sont pas renvoyés en boucle, repartent à la modification.
- **R5** : écran « En attente » (Super), propositions non automatiques, confirmation si l'église choisie n'est pas partie prenante, lot journalisé, rien supprimé. **Défaut trouvé et corrigé** : la synchronisation du Super Administrateur réécrivait les lignes en attente (elles sont maintenant exclues de sa synchronisation et non réécrivables avant rattachement).
- **B4** : en mode serveur, fichier = **fusion seulement** (« Remplacer » absent et refusé côté code) ; comptes/droits/codes/clés non importés ; fiches existantes non écrasées ; membres d'une autre église écartés ; import avant connexion refusé ; garde-fou anti-suppression de masse (≥5 fiches et ≥30 %). Les anciens chemins d'import (`imp`, `imp0`) sont redirigés/refusés. **Défaut trouvé** pendant l'étape : les remplacements (import, point de restauration) auraient mis les fiches du serveur à la corbeille ; couvert par test.
  La restauration serveur en deux temps garde son bouton « Appliquer la restauration » (distinct de « Remplacer ») : elle ne touche ni comptes ni membres.

## 4. Fichiers modifiés / créés
`public_html/api/relay.php`, `public_html/index.html`, `config/db.php`, `security/scripts/{backup,restore}-db.sh`, `database/mysql/12_*.mysql.sql` (+`.down`), `env-templates/*`, `tests/run_tests.sh` ; nouveaux : `tests/tools/audit_mysql_statique.py`, `tests/mysql/*`, `tests/browser/{sync_refus,relais_en_attente,import_serveur}.test.js`, extensions de `relais_session` et `test_restauration_base.sh` ; docs : `MYSQL_AUDIT_V1.68.md`, `SAUVEGARDES_SERVEUR.md`, `INSTALLATION.md`, `README.md`, registre. **Aucune migration PostgreSQL nouvelle** (R3 sans changement de schéma).

## 5. Résultats des tests (réels, PostgreSQL)
| Suite | Résultat |
|---|---|
| relais_session | **82/82** propriétaire et rôle RLS (était 58) |
| sauvegardes_restauration | 84/84 propriétaire, 85/85 RLS |
| test_restauration_base.sh (scripts réels, base séparée) | **26/26** (compteurs d'identité inclus) |
| navigateur : sync_refus 6/6 · relais_en_attente 11/11 · import_serveur 18/18 · sauvegardes_serveur 12/12 | réussis |
| batterie portable en mode contrôle PostgreSQL | 25/25 |
| audit MySQL statique | 0 anomalie |
| non-régression : courrier 109, rôles 71, attaques 41, supervision 66, membres_users 76, étape 0 54, hiérarchie 32, espace membre 72 ; navigateur : scanner, connexion, supervision, membres 19, migration 9, espace membre 24 ; Nginx 0 anomalie | **TOUS RÉUSSIS** (`docs/preuves/non_regression_etape3_20261113.txt`) |

## 6. Séparation entre églises et accès sans compte
Inchangés et retestés (relais_session 82/82 sur deux rôles) : aucune lecture/écriture/écrasement entre églises ; sans session = 401 ; ancienne clé inopérante.

## 7. Anomalies
Corrigées+testées : R4, R5, B4 ; R3 **atténué** (limite ci-dessus). Nouvelles/ouvertes : N1 (pas de RLS sous MySQL), N2 (collation MySQL insensible casse/accents), N3 (mode SQL strict : peut révéler des requêtes tolérées), N4, N5 (fichiers client non signés), N6 (garde-fou de masse), plus H1, H3, M1–M7, D1–D3, U3, S4, S5, P1, X1, T1, Q2–Q4, R6, R7, B1–B3, B6.

## 8. Limites non testées
**MySQL/MariaDB entier** (migrations, API, relais, sauvegardes, restauration, scripts) ; Nginx/PHP-FPM réels ; scan caméra ; charge ; production ; restauration de très gros volumes.

## 9. Pour valider MySQL
Sur un serveur de TEST : `export DB_KIND=mysql MYSQL_TEST_USER=… MYSQL_TEST_PASS=…; bash tests/mysql/run_mysql_tests.sh`, puis m'envoyer `tests/mysql/dernier_resultat_mysql.txt` et la sortie : je corrigerai ce qui échoue. Alternative : autoriser l'installation de paquets dans un nouveau chat pour que je l'exécute moi-même.

## 10. Livrables
`GEGISS-V1.68-etape3.zip`, `RAPPORT_ETAPE3_V1.68.md`, `REGISTRE_ANOMALIES_V1.68.md` ; dossiers `GEGISS/*` régénérés.

**Je m'arrête ici et attends votre autorisation explicite avant toute nouvelle étape.**
