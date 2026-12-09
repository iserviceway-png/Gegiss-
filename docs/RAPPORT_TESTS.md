# GEGISS — Rapport des tests exécutés

Tous les tests ont été **réellement exécutés** (PostgreSQL 16, PHP 8.3 serveur intégré, Chromium/Playwright), sur une base jetable avec des **comptes de test** (jamais en production). Relance : `tests/run_tests.sh` (voir `tests/README.md`).

| Suite | Contrôles | Résultat |
|---|---|---|
| `server/courrier_circuit` — circuit du courrier (entrant/sortant, références, affectations, validations, signature, expédition, accusés, historique inaltérable, pièces jointes, isolation Fédération/Union, droits) | 108 | 108 réussis |
| `server/roles_delegations` — correspondances fonction→rôle, secrétaires de direction, absence d'héritage, délégations (octroi, limites, expiration, révocation, journal), archiviste/réceptionniste/départemental, isolation | 71 | 71 réussis |
| `server/attaques_api` — authentification, jetons falsifiés, injection SQL, traversée, téléversements, élévation de privilèges, en-têtes, force brute | 41 | 41 réussis |
| `browser/gestionnaires_js` — 864 gestionnaires inline définis, 0 erreur au chargement, 0 id dupliqué | 3 | réussis |
| `browser/scanner_membre` — « Scanner ma carte » réel (carte inconnue, inactive, active) | 7 | 7 réussis |
| `browser/connexion_unique` — formulaire unique des responsables, **connexion réelle à l'Espace Fédération** sans gel, session serveur silencieuse avec le même identifiant, circuit sans 2e connexion, réceptionniste directement au circuit | 14 | 14 réussis |
| Migrations PostgreSQL 01, 02, 04, 05, 06, 07, 08 sur base vierge + `gegiss_full` | 8 scripts | appliqués sans erreur ; 08 : rejeu, retour arrière, réapplication OK |
| Sauvegarde chiffrée → restauration | 1 cycle | structure et lignes identiques ; altération détectée |
| `check-security.sh` | 16 vérifications | 14 OK ; 2 échecs attendus sur le `.env` d'exemple (mot de passe DB d'exemple, droits 644) |

## Éléments non testés
Voir `RAPPORT_AUDIT.md` § 4 (MySQL, serveur web réel, e-mails réels, caméra/visage, charge, parcours manuel de chaque module).

## Remarque
Les « ERROR … Suppression interdite » visibles dans la sortie des tests sont **voulus** : ce sont les déclencheurs de la base qui refusent la suppression/modification de l'historique du courrier, vérifiés par le test.

## V1.63 — Cahier « Gestion du courrier » (PostgreSQL 16, navigateur Chromium)
Serveur : courrier_circuit 109/109, roles_delegations 71/71, attaques_api 41/41, **fonctions_supervision 66/66** (fonctions, attribution, destinataires, reprise par le directeur, suspension / désactivation / déconnexion forcée en cours de session, retrait de permission immédiat, journal inaltérable, déconnexion). Navigateur : gestionnaires_js, scanner_membre 7/7, connexion_unique 14/14, **supervision_ui 9/9**.
Deux anciens tests ont été adaptés car la règle a changé volontairement : le directeur peut transmettre dans sa structure ; `perm_set` exige un motif.
Non testé : MySQL (migration 09), HTTPS/Apache/Nginx réels, charge, appareil mobile réel.

## V1.64 — Comptes et module Membres (serveur)
- `server/membres_users` : 78/78 (authentification, verrouillage, jetons falsifiés, droits, cloisonnement entre églises, concurrence 409, corbeille/restauration, lots, audit, migration à blanc/réelle/réimport/doublons, super-administrateur) — rejoué avec rôle superutilisateur ET rôle `gegiss_app` (RLS).
- `browser/membres_serveur` : 11/11 (admin/admin123 refusé, connexion serveur, ajout/modification/suppression arrivant au serveur, rechargement depuis le serveur, aucun nom/téléphone de membre dans le stockage du navigateur, lecteur : écriture refusée et fiche rétablie).
- `browser/migration_membres` : 9/9 (analyse sans écriture, fiche d'une autre église écartée, compte par défaut non migré, identifiants conservés, comptes créés avec mot de passe provisoire, copie de sécurité, réimport sans doublon).
- Non-régression : 109/71/41/66 serveur + 4 suites navigateur, sur base neuve.
- **Non testé** : MySQL (scripts jamais exécutés), Nginx/HTTPS/PHP-FPM réels, envoi de courriel réel, scripts Windows, caméra.

## V1.65 — Étape 0 (correctifs d'audit)
- `server/etape0_securite` : 54/54 (rejeu des sondes : prise de contrôle de l'admin par un secrétaire refusée ; jeton d'application seul refusé sur transactions ; cloisonnement des transactions entre églises en lecture et écriture ; import de membres avec identifiant déjà présent dans une autre église). Rejoué avec le rôle PostgreSQL restreint (RLS) : 54/54. **Rejoué contre l'ancien code : 32 échecs** (les failles étaient bien reproduites).
- `browser/membres_serveur` : 19/19 (suppression par le vrai chemin de l'écran sans copie locale ; aucune empreinte de mot de passe persistée ; restauration depuis la corbeille). Contre l'ancien `index.html` : 3 échecs ciblés (copie locale, empreintes, restauration).
- `tools/test_nginx_allowlist.py` : 0 anomalie (contre l'ancienne configuration : 4 anomalies, `auth.php` et `users.php` bloqués).
- Migration 10 PostgreSQL : application, idempotence, annulation, réapplication testées. **MySQL : non exécuté.**
