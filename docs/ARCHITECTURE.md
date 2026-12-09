# GEGISS — Architecture, arborescence, modules, base de données

## Vue d'ensemble
- **Client** : `public_html/index.html` — application monopage (HTML/CSS/JS, ≈ 21 000 lignes, 92 blocs de script). Les données des modules « locaux » sont conservées dans le navigateur (`localStorage`, objet `db`) et synchronisées via le relais ; l'interface applique les permissions (`can()`, `MODS`, `initActions`).
- **Serveur** (PHP 8.1, PDO) : API REST JSON dans `public_html/api/` ; logique commune dans `config/`.
  - Authentification API : `Authorization: Bearer <API_TOKEN>` (comparaison à temps constant, blocage après échecs).
  - Session des responsables Fédération/Union : jeton HMAC `X-Fed-Token` (8 h), émis par `fed_auth.php` après vérification `password_verify`.
  - Droits : calculés **côté serveur** à chaque requête (fonction réelle + structure + département + délégations actives) ; jamais déduits d'un rôle envoyé par le navigateur.
- **Base** : MySQL/MariaDB ou PostgreSQL (172 tables, 268 clés étrangères), journal d'audit par déclencheurs, historique du courrier inaltérable (déclencheurs), isolation par église (RLS PostgreSQL).

## Arborescence
| Chemin | Rôle |
|---|---|
| `public_html/index.html`, `style.css`, `app.js` | application |
| `public_html/.htaccess`, `robots.txt` | durcissement Apache (HTTPS, CSP, fichiers sensibles bloqués) |
| `public_html/api/_init.php`, `health.php` | amorçage des API, contrôle de santé |
| `public_html/api/fed_auth.php` | connexion des responsables → jeton de session |
| `public_html/api/courrier.php` | circuit officiel du courrier (≈ 33 actions) + délégations |
| `public_html/api/rapports.php` | rapports Fédération/Union (sections contrôlées par droits) |
| `public_html/api/membres.php`, `transactions.php` | membres et opérations financières |
| `public_html/api/relay.php` | relais de messagerie / synchronisation |
| `config/bootstrap.php`, `db.php` | environnement, en-têtes, limitation de débit, journal de sécurité, PDO |
| `config/fedauth.php` | jetons de session, droits explicites, périmètre Fédération/Union |
| `config/courrier.php` | rôles du circuit, correspondances, délégations, visibilité, pièces jointes |
| `database/mysql`, `database/postgres` | scripts SQL (voir `INSTALLATION.md`) |
| `security/` | Apache, Nginx, ModSecurity, fail2ban, php.ini, cron, scripts (sauvegarde, restauration, rotation des secrets, contrôle, comptes DB, création d'admin, purge) |
| `storage/courrier/` | pièces jointes (hors web, `.htaccess` « tout refuser » en secours) |
| `tests/` | campagne de tests (ne pas déployer) |
| `docs/` | documentation |

## Modules de l'application (33)
Accueil · Programme de la semaine · Écouter les enseignements · École du Sabbat · Développement · G.C.V · Ministère Personnel · Membres · Visiteurs · Baptême · Départements · Activités · Camp meeting · Finance · Dépenses/Sorties · Secrétariat · Site public · Correspondance inter-églises · Statistiques secrétariat · Statistiques finance · Rapport · Archives · Archives trésorerie · Nous écrire · Gestion des biens · Plans d'action fédéraux/UCO · Historique · Super administrateur · Utilisateurs · Rôles · Églises · Paramètres · Politique de confidentialité — plus les **Espaces Fédération / UCO** (rapports, statistiques officielles, responsables, attributions) et le **Circuit de courrier Fédération ↔ Union**.

## Circuit de courrier — rôles
Président → Directeur général ; Secrétaire → Directeur administratif ; Trésorier → Directeur financier (droits de direction) · Secrétaire particulier / de direction : rattaché à **un** directeur (`federation_accounts.superior_id`), droits de secrétariat seulement, décisions uniquement par **délégation** (`courrier_delegations`, ≤ 90 j, révocable, journalisée) · Archiviste · Réceptionniste · Responsable départemental (`department`) · Super Administrateur (supervision). Les rôles sans droit général (réceptionniste, archiviste, secrétaire de direction) sont refusés sur `rapports.php`.

## Base de données (grands ensembles)
Églises/districts/fédérations/unions (`churches`, `federations`, `unions` …) · membres et baptêmes · finances (entrées, sorties, devises USD/CDF/EUR) · secrétariat et rapports · utilisateurs, rôles, permissions · comptes fédéraux (`federation_accounts`) · circuit de courrier (`courriers`, `courrier_missions`, `courrier_historique`, `courrier_pieces_jointes`, `courrier_validations`, `courrier_archives`, `courrier_delegations` …) · journaux d'audit. Clés étrangères systématiques ; index sur toutes les clés étrangères (migration 08 pour les 18 qui manquaient en PostgreSQL).

## Sessions et supervision (V1.63)
Le jeton fédéral porte un `sid` ; `courrier_sessions` en garde l'état (présence, dernière opération, révocation). `fed_account()` vérifie à chaque requête session + `federation_accounts.courrier_access` : toute coupure est donc immédiate. Les droits sont relus en base à chaque appel. Les interventions sensibles vont dans `courrier_supervision_log` (triggers anti-modification/suppression).
