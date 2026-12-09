# GEGISS V1.75 — Audit complet, stabilité, transfert de membre à exécution unique

Date : 17/11/2026. Environnement de TEST uniquement (PostgreSQL local jetable, PHP intégré, Chromium). **Rien n'a été déployé en production.** MySQL : scripts écrits, **jamais exécutés**.

## 1. Erreurs découvertes, causes, corrections

| # | Constat | Cause réelle | Correction | Preuve |
|---|---------|--------------|------------|--------|
| 1 | **Transfert de membre non protégé côté serveur et base** | Le transfert n'existait qu'en local (navigateur) : aucune clé d'opération, aucune contrainte en base, aucune action serveur. Seules des protections locales (verrou « busy », `activatedAt`) existaient. | Migration 16 (additive, réversible) : `member_transfers.idem_key` + `open_key`, deux index UNIQUE. Nouvelle action `membres.php?a=transfer` : clé `idem` obligatoire, verrou de ligne `FOR UPDATE`, transaction, rejeu → 200 sans doublon, 2ᵉ transfert du même membre → 409. Client : `trfActivate` appelle le serveur d'abord ; le dossier n'est activé qu'après la réponse ; clé stable `TRM:<id dossier>` (survit à l'actualisation) ; échec → nouvelle tentative avec la même clé. | `tests/server/transfert_membre.test.js` 23/23, `tests/browser/transfert_membre_ui.test.js` 12/12 |
| 2 | Après un transfert exécuté par le serveur, le client aurait provoqué un faux conflit (« fiche modifiée par quelqu'un d'autre ») puis le verrou de statut « Membre » aurait rétabli l'ancien statut | Versions de fiche périmées + `memberGuard` (statut verrouillé) | Le serveur écrit des champs cohérents (`lockStatut=false`, `active=false`, `transferredAt`, `transferVers`) ; le client relit les fiches (`__srv.reload`) avant d'exécuter le flux d'origine | idem (étape « document archivé », « membre Transféré ») |
| 3 | « Too much recursion » | **Cause NON reproduite** : 79 écrans × 5 rôles (clics réels, 3 s de repos), mode serveur, 20 changements de page enchaînés, profondeur de pile constante après 8 cycles de connexion, analyse statique des enveloppes de fonctions (aucun appel récursif direct). | **Pas de correction de cause possible sans reproduction.** Ajout d'un garde-fou *diagnostic* : `go()` interrompt toute cascade > 25 niveaux avant le débordement de pile, trace la chaîne de vues dans la console (`V1.75 boucle de rendu interrompue …`) et garde le menu intact. Le message d'erreur n'est pas masqué. Si l'erreur réapparaît, relever cette trace (F12 → Console) : elle désigne la vue fautive. | `audit_global_stabilite` 13/13 (boucle artificielle confinée) |
| 4 | Boutons Baptême côté utilisateur | Corrigé en V1.72 (voir `RAPPORT_BAPTEME_PERMISSIONS_CERTIFICATS_V1.72.md`) | — | suite complète |
| 5 | Boutons Membres côté utilisateur | **Non reproduit** : avec tous les droits, l'utilisateur voit exactement les 12 boutons de l'administrateur (fiche incluse) ; en lecture seule il en voit moins (droits respectés) ; stables après changement de page, 40 navigations enchaînées, actualisation, ajout. | Aucune modification nécessaire (test de non-régression ajouté). | `audit_serveur_membres` 12/12 |
| 6 | `go()` d'une vue interdite compte 3 « tentatives » puis **bloque et déconnecte même l'administrateur** | Garde d'intrusion sans exception pour l'admin (atteignable seulement par appel direct, pas par le menu) | Non modifié (comportement de sécurité existant) ; consigné dans le registre. | — |

**Observation (non défaut)** : le menu d'un utilisateur se construit en deux temps — 7 entrées à la connexion, puis ~12 entrées environ 0,5 à 3 s plus tard (décorations/ajouts des couches successives). Aucune entrée ne disparaît ; les tests attendent la stabilisation avant de comparer. Un affichage progressif de ce type peut donner l'impression de « boutons manquants » juste après un changement de page.

## 2. Fichiers créés
`database/{postgres,mysql}/16_transfert_membre_idempotent[.down].*.sql`, `tests/server/transfert_membre.test.js`, `tests/browser/{transfert_membre_ui,audit_serveur_membres,audit_global_stabilite,audit_roles_clics}.test.js`, ce rapport.

## 3. Fichiers modifiés
`public_html/api/membres.php` (action `transfer`), `public_html/index.html` (blocs V1.75 : exposition `__srv.transfer/reload/on`, `trfActivate` serveur, garde-fou `go`), `tests/run_tests.sh`, `docs/REGISTRE_ANOMALIES.md`, `docs/INSTALLATION.md`.

## 4. Vérification des fichiers de déploiement
Présents : front (`public_html/index.html`, `native-bridge.js`), API PHP (`public_html/api/*.php`), configuration (`config/`, `env-templates/`), migrations PostgreSQL et MySQL (01–16), sécurité (`security/` : nginx, apache, fail2ban, modsecurity, php.ini), stockage (`storage/`), sauvegardes (`tools/`), tests. **Supabase : aucun fichier ni référence dans le projet** — l'architecture est PHP + PostgreSQL/MySQL ; rien n'a été inventé. Les clés et secrets sont uniquement dans les variables d'environnement (`.env`, hors `public_html`).

## 5. Limites et problèmes restants
- Le transfert serveur marque le membre « Transféré » et enregistre l'opération une seule fois ; la **création de la fiche dans l'église d'accueil** reste assurée par le flux de correspondance existant (non modifié).
- MySQL : migration 16 écrite, **non exécutée**.
- La cause de « Too much recursion » n'a pas été reproduite : voir §1.3.
- APK/AAB/EXE : non construits (V1.73).
