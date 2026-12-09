# GEGISS PAY — Paiements Mobile Money (V1.71)

> **État honnête en une phrase** : tout le code de GEGISS PAY est écrit et **testé de bout en bout avec un simulateur** et avec un **faux opérateur local** ; **aucune connexion réelle à M-Pesa, Orange Money ou Airtel Money n'a pu être réalisée ni validée** (pas de contrat marchand, pas d'identifiants, pas d'accès réseau aux opérateurs depuis l'environnement de développement). Le module est donc **prêt à être branché**, pas « opérationnel en production ».

## 1. Ce qui est livré

| Élément | Fichier |
|---|---|
| Service métier (états, comptabilité transactionnelle, adaptateurs opérateurs, numéros chiffrés, catégories, reçus, rapprochement) | `config/momo.php` |
| API membre + trésorerie | `public_html/api/paiements.php` |
| Réception des notifications des opérateurs (webhook) | `public_html/api/momo_webhook.php` |
| Tables (PostgreSQL testée, MySQL écrite) | `database/{postgres,mysql}/14_paiements_mobile_money*`, `15_gegiss_pay*` (+ `.down`) |
| Écrans membre, trésorier, administration, reçu | bloc `V1.71 — GEGISS PAY` en fin de `public_html/index.html` (+ 1 appel dans l'espace membre) |
| nginx, modèles `.env` | `security/nginx/gegiss.conf`, `env-templates/*` |
| Tests | `tests/server/paiements_momo.test.js` (114), `tests/server/paiements_live_mock.test.js` (18), `tests/browser/paiements_ui.test.js` (23) |

Aucun module existant n'est remplacé : pas de nouveau menu, pas de modification de la structure, des permissions ni des données existantes. La carte « Payer par Mobile Money » s'ajoute dans l'espace membre ; la carte « GEGISS PAY » s'ajoute en bas de la vue Finance, pour les utilisateurs ayant le droit Finance (consulter).

## 2. Parcours (tel qu'implémenté)

1. **Membre** (espace membre, mode serveur) : choisit un numéro enregistré (ou saisit un autre), la devise, dîme / offrande / autre paiement (catégorie configurable). GEGISS vérifie le membre, le préfixe du numéro par opérateur, puis les contrôles préalables de l'opérateur *si son API les offre*, puis envoie la demande de paiement (push/USSD). **Le PIN se tape chez l'opérateur ; GEGISS n'a aucun champ PIN.**
2. **Opérateur → webhook** : notification authentifiée (HMAC ou jeton d'URL) ; en mode `live`, **contre-vérification serveur à serveur obligatoire** avant tout crédit.
3. **Crédit** (statut `PAID`) : dans **une transaction**, verrou de ligne, contrôle montant + devise, crédit de `finance_accounts` **une seule fois**, numéro de reçu, alerte « fonds reçus » (membre, montant, libellé, opérateur) chez le trésorier (sondage 15 s + bandeau), notification au membre.
4. **Trésorier** : bouton **Accuser réception** → notification au membre ; chez le membre, le **formulaire de déclaration prérempli** (nom, devise, libellé, répartition) s'ouvre automatiquement.
5. **Déclaration validée** (`COMPLETED`) : écritures **ENTRÉE** au grand livre (`finance_entries`, source `MOBILE_MONEY:<OP>`, idempotentes par `legacy_id`), **sans retoucher le solde** (déjà crédité à l'étape 3), message de remerciement automatique.

Statuts : `INITIATED`, `PENDING` (en attente), `PAID` (confirmée), `ACKNOWLEDGED`, `COMPLETED`, `FAILED`, `EXPIRED`, `CANCELLED`, `REVIEW` (**À vérifier** : écart de montant/devise ; jamais crédité automatiquement, clôture manuelle tracée). Une confirmation tardive d'une demande expirée ou annulée est **créditée** (l'argent a été débité).

## 3. Sécurité (vérifiée par les tests sauf mention)

- Webhook : signature HMAC-SHA256 (simulateur : horodatage ±5 min) ou jeton d'URL ; sans signature ni jeton → 401 ; signature du simulateur **rejetée** en mode live.
- Contre-vérification serveur à serveur (live) : un faux webhook correctement signé mais non confirmé par l'opérateur ne crédite rien ; opérateur injoignable → 503 (il réessaiera).
- Idempotence : unicité `(provider, event_id)`, `(operator, provider_ref)`, `(membre, clé d'idempotence)` ; 12 webhooks simultanés → **un seul crédit** ; 6 déclarations simultanées → **une seule écriture** ; double clic → une seule demande.
- Numéros enregistrés **chiffrés AES-256-GCM** (`MOMO_DATA_KEY`), empreinte HMAC pour l'unicité, jamais renvoyés en clair ; la table des paiements ne garde que le numéro masqué.
- Un numéro n'est « vérifié » **qu'après un paiement réellement confirmé** depuis ce numéro (pas de simple saisie).
- Cloisonnement : un membre ne voit que ses paiements ; chaque trésorier ne voit que son église ; PostgreSQL RLS (rôle applicatif `gegiss_app`) rejoué : même résultat. Droits : `finance.view` (consulter), `finance.add` (accuser, règlements, catégories).
- Le simulateur est **refusé** si `APP_ENV=production` et en mode `live`. Les tables de paiements n'ont **pas de DELETE** pour le rôle applicatif.
- Journalisation : `momo_events` (chaque notification), audit des tables, journal de sécurité.

## 4. Tests : écrit / exécuté / validé

| | Résultat |
|---|---|
| Flux complet + sécurité + concurrence, **simulateur** (PostgreSQL, superutilisateur) | exécuté : 114/114 |
| Même suite sous le **rôle restreint** (RLS) | exécuté : 114/114 |
| Adaptateur générique `live` contre un **faux opérateur local** (HTTP) | exécuté : 18/18 |
| Navigateur (membre + trésorier, mode serveur) | exécuté : 23/23 |
| Suite complète de non-régression | voir `docs/preuves/` |
| **MySQL / MariaDB** (migrations 14 et 15) | **écrit, audité statiquement, NON exécuté** |
| **M-Pesa, Orange Money, Airtel Money réels** | **NON testé, NON validé** |

Les tests simulés sont étiquetés « SIMULATION » dans l'interface et dans les reçus.

## 5. Ce qui N'EST PAS validé ou pas fait (à lire avant toute mise en production)

1. **Contrats réels des opérateurs.** L'adaptateur générique (M-Pesa, Orange) se règle par `.env` (URL, corps, champs, signature) ; **les valeurs exactes dépendent de votre contrat** (opérateur direct ou agrégateur) et n'ont pas pu être vérifiées. L'adaptateur Airtel reprend les valeurs publiques de la documentation Airtel Africa **à valider avec vos identifiants**. Les préfixes RDC par opérateur sont des valeurs par défaut **à confirmer** (`MOMO_PREFIXES_<OP>`).
2. **Vérification du compte et du solde avant paiement** : réalisée **dans le simulateur** (numéros de test …0001/0002/0003). Avec les vrais opérateurs, elle n'existe que si leur API l'offre (non implémenté dans l'adaptateur générique : aucun appel inventé) ; sinon, comme prévu au cahier des charges, **l'opérateur contrôle le solde au moment du PIN** et le paiement échoue.
3. **Vérification du numéro par OTP/paiement test** : non implémentée. Remplacée par la règle « vérifié après le 1er paiement confirmé ».
4. **Frais de transaction** : la colonne et l'affichage existent (reçu, rapprochement) ; seul le simulateur les renseigne. Avec un vrai opérateur, il faut déclarer le champ « frais » de leur notification. Le solde crédité est le **montant brut payé**.
5. **Règlements / rapprochement** : saisie manuelle des règlements reçus (référence du relevé) et calcul de l'écart ; **pas d'import automatique** de relevés.
6. **Reçu** : mis en page par le navigateur (consulter, imprimer / enregistrer en PDF, télécharger en HTML) ; pas de PDF généré côté serveur.
7. **Alertes** : sondage toutes les 15 s (pas de WebSocket). Notifications « push » = notifications internes ; pas de notification téléphone hors application.
8. **Mode serveur obligatoire** : sans serveur (mode local), la fonction n'apparaît pas. Les montants passent par la base du serveur (`finance_accounts`, `finance_entries`).
9. **Whitelisting des IP** des opérateurs sur le webhook : à configurer au niveau nginx/pare-feu quand ils vous communiquent leurs adresses.
10. **Miroir dans Finance → Entrées (client)** : le module Finance existant vit dans les données du navigateur. Chaque paiement *terminé* est donc recopié (une fois, clé `momoRef`) dans les Entrées du trésorier lors de l'ouverture de Finance ou du sondage, avec le compte « **Banque** » par défaut (fonds sur le compte marchand). La copie n'a lieu que sur le poste d'un utilisateur ayant le droit Finance « ajouter » ; tant qu'aucun trésorier ne l'ouvre, la référence reste `finance_entries` / `finance_accounts` côté serveur. Les soldes affichés par l'ancien module Finance (calculés localement) et ceux du serveur ne sont pas fusionnés.
11. **Tests réels autorisés avec montants contrôlés** : à faire par vous, avec les identifiants de production, avant d'ouvrir aux membres.

## 6. Éléments à fournir pour chaque opérateur

- Contrat marchand / collecte (ou compte agrégateur) et **environnement de test (sandbox)** de l'opérateur.
- Identifiants API : clé API, ou `client_id` + `client_secret` + URL d'authentification (OAuth2).
- URL d'initiation de paiement, URL d'interrogation du statut (contre-vérification), pays/devises autorisées, plafonds.
- Le **secret de signature des webhooks** (ou confirmation qu'un jeton d'URL suffit) et le format exact de la notification (champs référence, statut, montant, devise, identifiant d'événement).
- Les adresses IP d'émission des webhooks (pour la liste blanche).
- L'URL publique HTTPS du site (`MOMO_PUBLIC_BASE`) à déclarer chez l'opérateur : `https://<site>/api/momo_webhook.php?op=MPESA|ORANGE|AIRTEL` (l'écran « Connexions » l'affiche).

## 7. Procédure d'activation (environnement de test d'abord)

1. Sauvegarde vérifiée de la base et du dossier du site.
2. Appliquer `14_paiements_mobile_money` puis `15_gegiss_pay` (PostgreSQL ; sous MySQL, **les jouer une seule fois** après les avoir testés sur une copie). Retour arrière : fichiers `.down`.
3. Déployer `config/momo.php`, `api/paiements.php`, `api/momo_webhook.php`, `index.html`, les règles nginx (`paiements`, `momo_webhook`).
4. `.env` : `MOMO_MODE=sandbox` (jamais en production) pour essayer ; `MOMO_SANDBOX_SECRET`, `MOMO_DATA_KEY` (à sauvegarder à part : sans elle, les numéros enregistrés sont illisibles).
5. Pour l'opérateur : `MOMO_MODE=live`, `MOMO_<OP>_ENABLED=1`, URL/identifiants/secret, `MOMO_PUBLIC_BASE`, `MOMO_VERIFY=1` (par défaut) ; vérifier l'écran « Connexions ».
6. Essais avec l'environnement de test de l'opérateur, puis **paiements réels de faible montant**, comptage contre le relevé de l'opérateur (écran Rapprochement).
7. Seulement ensuite : ouvrir aux membres. **Arrêt d'urgence** : `MOMO_MODE=off` (aucune donnée perdue).

## 8. Variables d'environnement

Voir le bloc « GEGISS PAY » des fichiers `env-templates/*.env.example` : `MOMO_MODE`, `MOMO_PUBLIC_BASE`, `MOMO_DATA_KEY`, `MOMO_MAX_AMOUNT`, `MOMO_TTL`, `MOMO_SANDBOX_SECRET`, `MOMO_<OP>_ENABLED|INIT_URL|STATUS_URL|API_KEY|AUTH_URL|CLIENT_ID|CLIENT_SECRET|WEBHOOK_SECRET|OK_VALUES|FAIL_VALUES|WH_*_FIELD`, `MOMO_PREFIXES_<OP>`, `MOMO_VERIFY`.

## 9. V1.72 — GEGISS PAY visible pour tous
Un bouton permanent **« 💳 GEGISS Pay »** (en bas à droite) est affiché pour **tous** : dès l'écran de connexion, pour tout utilisateur connecté (quel que soit son rôle ou ses droits) et dans l'espace membre. Il ouvre l'écran de paiement (dîme, offrande, autres) : le paiement est enregistré au nom d'un **membre**, donc l'utilisateur s'identifie avec l'église, le téléphone enregistré et son code personnel à 6 chiffres (déjà utilisés par l'espace membre). Sans serveur configuré ou si le mode paiement est « off », l'écran l'explique clairement au lieu de disparaître. Les cartes Finance (trésorier) restent réservées au droit Finance. Test : `tests/browser/paiements_ui.test.js` section G (7 contrôles).
