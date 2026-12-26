# Rapport de tests — environnements local / production

Exécutés sous Linux, PHP 8, PostgreSQL 16, Chromium (Playwright). Dossiers testés : copies générées dans `GEGISS/local` et `GEGISS/production`.

| Contrôle | Résultat |
|---|---|
| Code `public_html/`, `config/`, `database/` identique entre local et production (`diff -r`) | identique |
| Garde-fou : 12 scénarios (`php tests/tools/test_env_guard.php`) | 12/12 |
| Local : création de `gegiss_local` par `outils/local-creer-base.sh pgsql` (gegiss_full, 04, 05, 06, 07, 08, 09) | réussi |
| Local : `health.php?deep=1` avec la base locale | `{"ok":true,"db":true}` |
| Local pointé vers un hôte distant | **refusé** (503 générique, cause journalisée) |
| Production : base `gegiss_prod` créée par les mêmes scripts | réussi |
| Production : accès HTTP sans HTTPS | refusé (« HTTPS obligatoire ») |
| Production : HTTPS (en-tête proxy de confiance) | `{"ok":true,"db":true}` |
| Production pointée vers la base `gegiss_local` | refusé |
| Production avec jeton de test | refusé |
| Production : `/.env`, `/config/db.php`, `/../.env` par le web | 404 |
| Production : présence de `tests/`, `env.test`, `.env` | aucune |
| Campagne complète depuis `local/tests` (PostgreSQL, garde-fou actif) : 109 + 71 + 41 + 66 serveur ; 4 suites navigateur (7, 14, 9, chargement) | tous réussis |

**Non exécuté** : MySQL (scripts, `.bat`, API), Nginx/PHP-FPM/HTTPS réels, Apache de XAMPP/Laragon, Windows, envoi réel de courriers. Aucune compatibilité MySQL n'est donc affirmée ici ; seule la parité de structure des scripts a été contrôlée (169 tables identiques).
Les tests des modules Membres, Finances et Secrétariat côté serveur n'ont pas été faits : ces modules n'ont pas encore été migrés (voir rapport d'audit §3).
