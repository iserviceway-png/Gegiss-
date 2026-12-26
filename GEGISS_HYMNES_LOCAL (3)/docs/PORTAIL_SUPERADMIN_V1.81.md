# GEGISS V1.81 — Portail public chez le super administrateur, accueil après déconnexion, logo de l'Église, images, recherche d'églises

Base : V1.78 restaurée + V1.79R (connexion par profil). Sauvegarde avant modification : `/home/claude/work/backups/index.avant-portail-superadmin-20261120.html` (copie vérifiée identique). Seul `public_html/index.html` est modifié (+ un test et son enregistrement dans `tests/run_tests.sh`). Aucune base de données, aucun droit existant, aucun menu supprimé.

## 1. Gestion du portail → super administrateur
- Actualités, blog, événements, encouragements, coordonnées et publication du portail ne sont plus accessibles qu'au **super administrateur** (compte `sup`). Elles apparaissent dans sa page « Super administrateur » et dans ses « Paramètres » (carte « Portail public GEGISS » → « Gérer le portail ») ainsi que sur son tableau de bord.
- Retirées de l'Espace Admin UCO / fédérations (plus de carte « Portail public ») et des tableaux de bord de l'administrateur ordinaire, du pasteur et du secrétaire.
- **Demandes de prière** : inchangées (choix validé : « tout le portail sauf les prières confidentielles ») — administrateur, pasteur et ancien gardent l'onglet « Demandes de prière » ; la confidentialité reste celle de V1.78.
- Pour accéder à ces fonctions, un compte super administrateur doit exister (création dans Paramètres par le propriétaire de l'application, mécanisme existant).

## 2. Déconnexion → page d'accueil
Après « Se déconnecter » et le générique de fermeture du logo, GEGISS affiche la **page d'accueil du portail** (et non la page de connexion). « Se connecter » rouvre le choix des profils.

## 3. En-tête du portail
- Le logo de l'Église et le texte « Église adventiste du 7e jour » sont réunis en haut à droite, juste après « Se connecter » (sur téléphone/tablette : juste avant le bouton de menu), texte tout près du logo.
- La marque GEGISS est à gauche, **logo à gauche du nom « GEGISS », sur une seule ligne** (aussi sur téléphone ; vérifié à 320, 360 et 390 px, sans débordement). Rien n'est supprimé.
- L'emplacement du logo est géré par le super administrateur : « Gestion centrale des images » → « En-tête du portail ».

## 4. Gestion centrale des images (V1.80 réintroduite)
Reprise de la fonction V1.80 uniquement (sans la page GEGISS CONNEXION V1.80 ni la hiérarchie V1.79 initiale) : inventaire de **44 emplacements photo répartis en 12 rubriques** (carrousel d'accueil, Méditation, Enseignement, Vie chrétienne, MIFEM, Jeunesse, Musique, Camp Meeting, École du Sabbat, annonces/événements, autres, en-tête). Remplacer, activer/désactiver, retirer (réversible), titre/description, ordre des carrousels, ajout dans un carrousel. Réservé au super administrateur (refusé à tout autre, testé). Les originaux ne sont jamais supprimés.

## 5. Recherche d'églises
- Rayons **20 / 30 / 40 km** (20 km par défaut).
- Uniquement des églises **adventistes du 7e jour** : requête à la carte limitée à ce critère ; résultats filtrés (inscrites dans GEGISS, ou adventistes d'après l'étiquette ou le nom de la carte). Les autres confessions ne sont jamais affichées.
- Les résultats (liste, distance, fiche) s'affichent dans GEGISS ; Google Maps ne sert que pour le lien « Itinéraire » (et le plan de secours déjà existant en cas de panne réseau).
- **Limite honnête** : GEGISS ne possède pas d'annuaire mondial des églises. Il interroge OpenStreetMap (ou Google si une clé est configurée) : une église non répertoriée sur ces cartes n'apparaît pas, sauf si elle est inscrite dans GEGISS avec ses coordonnées. Le test utilise des réponses de carte simulées (aucune donnée inventée dans l'application) ; la recherche réelle n'a pas pu être exécutée ici (réseau bloqué).

## 6. Connexion « Identifiant ou mot de passe incorrect » après migration serveur
Pas un défaut de code : les mots de passe locaux ne sont pas transférables ; à la migration, chaque compte reçoit un **mot de passe provisoire** (affiché une fois, fichier `comptes-provisoires.csv`, changement obligatoire à la première connexion). Sans lui : compte `admin` serveur → « Comptes serveur » → « Réinit. mdp ». Aucun changement de code effectué.

## 7. Tests
`tests/browser/portail_superadmin_v181.test.js` (68 contrôles) : en-tête sur ordinateur/téléphone/tablette (émulation Chromium), droits (super admin / admin / pasteur / secrétaire / Espace Admin fédération), images, déconnexion → accueil, recherche 20/30/40 km avec réponses simulées. Suite complète : voir `docs/preuves/suite_complete_V1.81.txt`.


## 8. Correctif du 20/11 — deux onglets en mode serveur (message « fiches membres supprimées », droits/menu perdus)
**Défaut reproduit** : en mode serveur, quand GEGISS est ouvert dans **deux onglets** du même navigateur, l'enregistrement d'un onglet fait « adopter » ses données par l'autre (`adoptStored`). Or, en mode serveur, les membres, les empreintes de mots de passe et la corbeille du serveur ne sont volontairement jamais écrits dans le navigateur : l'onglet qui adopte les perdait. Conséquences observées : liste des membres vidée en mémoire (déclenchant la protection « N fiches membres semblaient supprimées… » — le serveur n'a jamais rien perdu), empreinte du compte perdue, modifications suivantes non enregistrées.
**Correction** (`index.html`) : avant l'adoption, l'application mémorise ces données serveur et les remet aussitôt (`__srv.keep` / `__srv.afterAdopt`) ; les relectures du serveur ne peuvent plus s'imbriquer (`resync`).
**Test** `tests/browser/onglets_serveur_v181.test.js` (10 contrôles) : deux onglets connectés, enregistrements croisés, aucune perte de membres, menu intact (10 sections), modification enregistrée, 7 membres toujours sur le serveur, aucun message, aucune erreur JS. Le même test **échoue** sur l'ancien fichier (empreinte perdue, modification non enregistrée) → la correction est bien l'effet mesuré.
**Non reproduit** : l'erreur exacte « InternalError … » vue sur votre capture (message propre à Firefox, ici « too much recursion » probable) et le menu réduit à deux sections n'ont pas pu être reproduits avec Chromium (seul navigateur disponible ici). Le cas des deux onglets est la seule cause confirmée. Si l'erreur persiste avec un seul onglet : appuyer sur F12 → onglet « Console », copier la première ligne rouge.


## 9. V1.82 — permutation des écrits de l'en-tête, « Enregistrement refusé » des membres, base serveur en retard
**Sauvegardes avant modification** : `/home/claude/work/backups/index.avant-permutation-global-20261120.html`, `membres.avant-global-20261120.php`.

**A. Écrits permutés** (demande) : à gauche, le logo GEGISS reste en place et « Église adventiste du 7e jour » prend la place du nom ; à droite, près de « Se connecter », le logo de l'Église est accompagné du nom « GEGISS ». Vérifié par capture à 1300, 390 et 820 px (ordinateur, téléphone, tablette — émulation Chromium), sans débordement.

**B. « Enregistrement refusé : … compte global »** — cause trouvée dans le code : un compte **global** (super administrateur, rattaché à aucune église) envoyait les membres au serveur sans dire à quelle église ils appartiennent ; le serveur refusait (statut 422 sur votre capture). La fiche restait enregistrée localement (d'où « Enregistré avec succès » en même temps) mais n'allait pas au serveur.
Correctif : le navigateur envoie chaque fiche vers **son** église (champ « église » de la fiche, sinon l'église choisie à l'écran, sinon l'unique église du serveur) ; le serveur applique le même repli s'il n'existe qu'**une** église, et sinon refuse avec un message clair (« Choisissez d'abord l'église concernée »). Aucune église n'est devinée au hasard.
Tests : `server/membres_compte_global_v182` (6 contrôles base à plusieurs églises + 5 contrôles base à église unique) et `browser/membre_compte_global_v182` (5 contrôles : compte global, fiche enregistrée dans la bonne église, modification suivante, aucun message, aucune erreur JS).

**C. Erreur du terminal `Undefined column recipient_church_id` (503 sur `relay.php?a=push`)** : ce n'est pas le code, c'est la **base PostgreSQL de votre serveur** : elle n'a pas reçu la mise à jour `12_relais_session_sauvegardes` (ni peut-être 13 à 16 : les erreurs 422 sur `paiements.php` s'y rattachent probablement). `gegiss_full` ne contient pas ces mises à jour : elles se chargent à la suite (docs/INSTALLATION.md).
Outil ajouté : `security/scripts/migrer-base.php` — sans option il **vérifie seulement** (lecture seule) ; avec `--appliquer` il rejoue, dans l'ordre, les migrations 06 à 16 (additives, `IF NOT EXISTS`, rien n'est supprimé, rejouables). Essai réalisé sur une base jetable reproduisant votre cas (colonne absente) : vérification → KO, application → OK, rejeu → OK, vérification finale → 0 KO. **Rien n'a été exécuté sur votre base** : faites d'abord une sauvegarde.

**Tests V1.82** : suite complète « TOUS LES TESTS RÉUSSIS » (`docs/preuves/suite_complete_V1.82.txt`). Une première passe avait échoué sur le nouveau test serveur (la base de test ne contenait qu'une seule église, donc le repli automatique s'appliquait) : le test a été rendu indépendant du nombre d'églises, puis la suite relancée en entier. Contrôle sur l'ancien fichier : la fiche n'était pas enregistrée dans la bonne église (le script de contrôle s'est ensuite arrêté sur une erreur de page, contrôle partiel).


## 10. V1.83 — reprise de compte, mode serveur, choix de l'église, relais sans session
**Sauvegardes avant modification** : `index.avant-verrou-local-20261121.html`, `index.avant-relais-sans-session-20261121.html`, `index.avant-choix-eglise-20261121.html` (dans `/home/claude/work/backups/`).
- **Reprise de compte** : `security/scripts/reset-password.php` (`--liste`, `--login=`, `--verifier`) : nouveau mot de passe avec confirmation, compte réactivé, verrous compte + adresse levés. Testé sur base d'essai.
- **« Trop de tentatives échouées. Patientez N min »** : verrou du navigateur (clé `egl_lock`) déclenché par des échecs de connexion LOCALE ; il apparaît quand le navigateur a perdu son réglage « mode serveur ». Outil `outils/reparer-connexion.html` (hors projet, à copier temporairement dans `public_html` puis supprimer) : remet le mode serveur et enlève le verrou. Une tentative de modification du verrou dans `index.html` a été annulée (non démontrée).
- **Relais sans session** : en mode serveur, plus d'appel `relay.php` avant la connexion (évite le 401 `relay_no_session` toutes les quelques secondes). Test `browser/relais_sans_session_v183` (échoue sur l'ancien fichier : 6 appels en 401 avant connexion).
- **Choix de l'église (compte global)** : si le nom de l'église choisie n'est pas reconnu parmi celles du serveur, une liste des églises du serveur est proposée (choix gardé pour la session) ; la correspondance de nom accepte aussi un nom contenu dans l'autre quand il n'y a qu'un candidat. Test `browser/membre_compte_global_v182` (8 contrôles).
- Base serveur : mise à jour 12 (colonne `relay_items.recipient_church_id`) appliquée par l'utilisateur avec `migrer-base.php` ; état final « témoins tous présents » rapporté par l'utilisateur (non vérifié par moi sur sa base). Sauvegarde `pg_dump` non faite au moment de l'application.
- **Compte « super » rattaché à une église** (cas de l'utilisateur) : côté serveur un super ignore son église (`ua_church_scope`) ; l'application n'envoyait aucune église → refus « church_id requis ». Corrigé : l'application envoie toujours l'église de la fiche pour un super ; `membres.php` prend l'église de rattachement du super par défaut. **Chaque fiche part dans SON église** (champ `egl`/`eglise`) ; une fiche déjà enregistrée dont l'église n'est pas reconnue n'est JAMAIS envoyée dans une autre église (pas de doublon) ; lots de 150 maximum. Tests `browser/membre_super_avec_eglise_v183` (9 contrôles, dont « fiche d'une autre église modifiée dans son église, aucun doublon ») ; il échoue sur la version précédente.
- Limite connue : une fiche existante dont le nom d'église n'a pas d'équivalent exact (ou contenu) parmi les églises du serveur reste modifiée localement mais n'est pas envoyée (volontairement, pour ne pas la déplacer).
- Suite complète : « TOUS LES TESTS RÉUSSIS » (`docs/preuves/suite_complete_V1.83.txt`).

## 11. V1.83f — cause réelle du refus « Choisissez d'abord l'église concernée… (church_id) »
- **Cause** : après un rechargement de la page (session conservée), le profil de l'utilisateur (`S.user`) n'était jamais relu : le navigateur ne savait plus que le compte était global et envoyait le lot **sans `church_id`** ; le serveur refusait donc (422).
- **Correctif** (`index.html`) : `S.user` est relu via `auth.php?a=me` au rétablissement de la session et, par sécurité, juste avant chaque envoi si absent. Le message de refus garde le repère `[V1.83e]`.
- **Test** : `tests/browser/membre_rechargement_v183f.test.js` (connexion, rechargement, compte sans église, enregistrement/modification, fiche d'une autre église sans doublon) : 10/10 ; suite complète : `docs/preuves/suite_complete_V1.83f.txt`.
- **Limite honnête** : l'ancienne version n'a pas été rejouée jusqu'au message exact dans le test (le test s'arrêtait avant) ; le diagnostic repose sur la lecture du code et sur la correspondance avec votre message. Résultat chez vous = à confirmer.

## 12. V1.84 — Baptêmes avec un compte global
- **Constat** : le module Baptême envoyait ses dossiers à `baptemes.php` (via `GS.srvApi`) sans église ; un compte global (sans église) était refusé (« church_id requis (compte global) »). Même défaut que pour les membres.
- **Correctif page** (`index.html`) : contexte « église » partagé `chCtx()` (profil relu, liste des églises du serveur, reconnaissance par nom, église par défaut, choix demandé une fois) ; `GS.srvApi` ajoute `church_id` aux appels `baptemes` (save, delete, import — l'import mixte est découpé par église, indices de résultats conservés). Compte rattaché à une église : rien ne change. Un nom d'église porté par **deux** églises n'est plus jamais deviné.
- **Correctif serveur** : `ua_church_write()` (config/userauth.php) ; `baptemes.php` l'utilise (église de rattachement du compte global, sinon l'unique église, sinon refus explicite).
- **Tests** : `tests/browser/bapteme_compte_global_v184.test.js` (9 contrôles ; échoue avec l'ancien code sur « church_id requis (compte global) ») ; suite complète : `docs/preuves/suite_complete_V1.84.txt`.
- **Non fait / limites** : visiteurs et finance ne sont PAS reliés au serveur (voir ci-dessous) ; les baptêmes restent saisis d'abord dans le navigateur puis envoyés (modèle existant) ; une fiche dont le nom d'église est ambigu reste locale.
- **Visiteurs / finance (état constaté)** : table `visitors` sans colonne pour les champs de l'application, `legacy_id` unique globalement, aucune API ; `finance_entries` sans clé d'origine ni modification/suppression côté API, la page n'y envoie rien. Les relier demande une migration additive + une API : à valider avant.

## 13. V1.85 — Visiteurs et finance (entrées / sorties) envoyés au serveur
- **Modèle** : identique aux baptêmes — la fiche reste saisie dans le navigateur, puis une COPIE est enregistrée en base (envoi automatique des fiches modifiées toutes les 5 s ; suppression envoyée au moment où elle est faite depuis l'écran, avec copie en corbeille). Le navigateur ne relit PAS ces tables au démarrage (pas de reprise depuis le serveur) : la base sert de sauvegarde et de source pour les états serveur.
- **Migrations** (additives, rejouables, annulables, testées sur base jetable) : `17_visiteurs_serveur` (colonne `extra`, unicité de l'identifiant d'origine PAR église) et `18_finance_serveur` (unicité par église). Équivalents MySQL écrits **mais jamais exécutés**. `security/scripts/migrer-base.php` les connaît (06 à 18).
- **API** : `api/visiteurs.php`, `api/finances.php` (listes, enregistrement, reprise groupée, suppression ; droits « visiteurs », « finance » (entrées), « sorties » ; église imposée au compte rattaché ; compte global = église de la fiche). Ajoutées à la liste blanche nginx.
- **Finance — règles** : montant ≥ 0 à 2 décimales au plus, devise USD/CDF/EUR, date valide ; une écriture invalide est REFUSÉE (message affiché une fois), jamais corrigée en silence. Pièces jointes (`att`) non envoyées. Les clôtures, soldes et transferts calculés restent côté navigateur (non reliés).
- **Tests** : `visiteurs_serveur_v185` (14), `finances_serveur_v185` (18) ; suite complète : `docs/preuves/suite_complete_V1.85.txt`.
- **Limites** : le compte global qui a des fiches d'une église dont le nom n'est pas reconnu ou est porté par deux églises voit ces fiches refusées/ignorées (jamais envoyées dans une église devinée) ; données déjà saisies = envoyées au premier passage connecté (repris sans doublon) ; la base de l'utilisateur n'est migrée qu'avec son accord et après sauvegarde.

## 14. V1.86 — Échecs d'envoi visibles, diagnostics de base
- **Constat** : l'envoi d'un baptême au serveur, en cas d'échec, n'enregistrait l'erreur que dans la fiche (`srvErr`) sans rien afficher : la fiche restait « seulement dans le navigateur » sans que l'utilisateur sache pourquoi. Désormais un message clair (motif exact du serveur) s'affiche (au plus une fois par 20 s) ; la fiche reste conservée localement et peut être renvoyée (Baptême › ☁️ Serveur). Testé (serveur simulé en panne).
- **`security/scripts/migrer-base.php`** : témoins ajoutés pour les migrations 13, 14, 15, 16, 18 (avant, ces migrations étaient « sans témoin » : l'outil pouvait annoncer « tous présents » alors que 13 manquait) ; affiche la base vérifiée.
- **`security/scripts/verifier-ecriture.php`** (nouveau) : tente une écriture d'essai par module (membres, baptêmes, visiteurs, finance) puis ANNULE (ROLLBACK) ; indique le motif exact en cas d'échec (colonne absente, droit refusé…).
- **Limite honnête** : la cause du blocage constaté chez l'utilisateur n'est pas établie ici (reproduction impossible dans l'environnement de test, où le formulaire enregistre bien en base) ; ces correctifs rendent la cause visible. Les candidats/cérémonies du module Baptême restent locaux : seul le dossier baptisé (registre) est envoyé.

## 15. V1.87 — Écouter les enseignements reliés au serveur

**Ce qui est fait (écrit ET testé ici, PostgreSQL de test)** :
- Publication réservée au **superadmin et à l'administrateur** (avec droit « enseign ») : fiche + fichiers **audio, PDF, page HTML, APK** envoyés au serveur (100 Mo max par fichier, contrôle du contenu réel : un faux fichier est refusé).
- **Écoute pour tous**, sans connexion (page publique comprise), depuis n'importe quel appareil ; lecture progressive (Range).
- **Téléchargement** seulement si l'administrateur l'autorise (réglage par enseignement, appliqué côté serveur : 403 sinon). Les APK ne sont jamais ouverts dans le navigateur.
- **Avis / impressions** du public (joie, émotion, bon, mauvais + commentaire) ; l'administrateur peut supprimer un avis.
- Suppression : fichiers déplacés en `_corbeille` (pas effacés). Échec d'envoi : message visible « ⚠ … PAS sur le serveur » + bouton « ☁ Envoyer au serveur ».
- Migration `19_enseignements_serveur` (PostgreSQL, additive, `.down` fourni). MySQL : fichier écrit, **jamais exécuté**.
- Tests : `browser/enseignements_serveur_v187` (45/45), `browser/enseignements_client_v187` (15/15).

**Limites honnêtes** : le navigateur de l'éditeur garde sa copie (modèle « copie locale + envoi ») ; un lecteur qui a déjà joué un fichier peut le garder en cache ; nginx doit autoriser 100 Mo sur `enseignements.php` (`client_max_body_size 110m;`) — **non testé** ici (serveur PHP intégré seulement).

## 16. V1.88 — Trésorerie liée à la base (transferts, clôtures annuelles, archives)

- API `public_html/api/tresorerie.php` (même modèle que `finances.php`) : `list`, `count`, `save`, `import` (lots de 500 max, résultat ligne par ligne). Droit requis : module « finance » (voir / ajouter / modifier). **Aucune suppression** par cette API (transferts et clôtures sont des écritures comptables).
- Trois types : `T` → `finance_transfers`, `C` → `fiscal_closings` (année, date, auteur), `A` → `treasury_archives`. Identifiant d'origine unique **par église** (migration 20 ; PostgreSQL exécutée sur base jetable, MySQL écrite et **non exécutée**).
- Le serveur ne recalcule aucun solde : montants validés (positifs, 2 décimales, USD/CDF/EUR) puis enregistrés tels quels.
- Église : celle du compte ; un compte global l'indique, elle n'est jamais devinée.
- Écran : même mécanisme « copie serveur » que baptêmes/visiteurs/finance (envoi toutes les 5 s des fiches modifiées, rien n'est lu au démarrage). Bug trouvé par le test : une clôture n'a pas d'identifiant propre dans l'écran → identifiant `c_<année>` fabriqué à l'envoi.
- Limites : les soldes et rapports restent calculés par le navigateur ; les transferts ne sont pas encore relus depuis le serveur ; Nginx : `tresorerie` ajouté aux listes blanches (non déployé).
- Tests : `tests/browser/tresorerie_serveur_v188.test.js` (22 contrôles).

## 17. V1.89 — Soldes calculés par le serveur et relecture au démarrage

- `GET api/tresorerie.php?a=soldes` : le **serveur** calcule, par église et devise, les soldes caisse, banque, camp meeting, Développement et École du Sabbat (ouverture + entrées + camp + activités + cotisations − sorties « Archivée » ± transferts source→destination). Chaque compte n'est renvoyé que si l'utilisateur a le droit de consultation correspondant (finance, camp, développement, école).
- Règle de clôture : les entrées, camps et sorties datés d'avant la dernière clôture annuelle sont exclus (déjà dans le solde d'ouverture). Les copies « miroir » des transferts Développement/École ne sont plus comptées deux fois (**défaut corrigé** : l'écran comptait deux fois les transferts de l'École du Sabbat).
- Nouveaux types envoyés au serveur : camp meeting (`finance_entries`, id `k_`), Développement (activités, transferts), École du Sabbat (cotisations, transferts), soldes d'ouverture (nouvelle table `finance_openings`, migration 21). `finance_accounts` (crédits Mobile Money) n'est pas modifiée.
- Écran : `accountBal`, `bal` et `schoolBal` renvoient le solde du serveur dès que tout a été envoyé ; pendant l'envoi (quelques secondes) l'écran calcule provisoirement. Au démarrage puis toutes les 45 s, l'écran relit transferts, clôtures, archives, camp, Développement, École, ouverture, entrées/sorties, visiteurs et baptêmes ; une fiche modifiée localement et pas encore envoyée n'est jamais écrasée. Suppressions : camp, activités Développement, cotisations École (copie en corbeille) ; jamais les transferts ni les clôtures.
- Régression évitée pendant les tests : une première version modifiait la contrainte de `finance_accounts` et cassait les paiements Mobile Money ; la suite complète l'a détecté.
- Reste hors de ce circuit (non fait) : soldes des départements, chorales et biens ; contrôle de découvert côté serveur ; relecture des baptêmes déjà présents localement (seuls les manquants sont ajoutés).
- Tests : `tests/browser/soldes_serveur_v189.test.js` (46 contrôles).

## 18. V1.90 — Départements, biens, chorales, contrôle de découvert, relecture des baptêmes

- Mêmes mécanismes que §16–17 (envoi + relecture + soldes calculés par le serveur) pour : comptes des départements et des biens (entrées, transferts, archives — types P/Q/R), mouvements de caisse des départements (W), caisse des chorales (séances F, contributions G, transferts H). `department_finance_entries` sert de stockage (migration 22 : identifiant d'origine unique par église ; le type d'enregistrement se reconnaît au préfixe `p_ q_ r_ f_ g_ h_ w_`). Droits : `depts` (ou `biens` pour la clé « biens »), `chorale`/`musique`.
- Soldes : `GET api/tresorerie.php?a=soldes` renvoie aussi `departements`, `caisses_dep` et `chorales`, filtrés selon les droits. L'écran (`dcBal`, `v57Bal`, totaux de chorale, cartes de la caisse de département) affiche ces valeurs dès que tout est envoyé.
- Contrôle de découvert côté serveur (`config/soldes.php`, `soldes_guard`) : refus 409 « Solde insuffisant » si un compte débité devient négatif ET plus bas qu'avant — caisse/banque/camp/développement/école (transferts, sorties « Archivée »), comptes de départements (transferts), caisses de chorale (sorties payées, transferts), caisses de département (sorties payées). Un compte déjà négatif ne peut plus être débité ; les crédits ne sont jamais bloqués. Suppression d'une écriture dont dépend le solde : refusée (409). Sur l'écran, l'enregistrement bloqué est mis en attente 30 s (pas « refusé définitivement »), un message est affiché une fois, et le solde affiché reste celui du serveur.
- Baptêmes : relecture complète — une fiche déjà présente est mise à jour depuis le serveur seulement si elle y a été modifiée APRÈS le dernier envoi réussi (marge 5 s) et si aucun envoi n'est en échec ; certificat et historique locaux conservés.
- Nginx : `location = /api/enseignements.php` dédié (corps jusqu'à 110 Mo, délais 300 s) ; **syntaxe non vérifiée par nginx** (absent ici).
- Limites : une suppression refusée par le serveur laisse l'écran la montrer supprimée jusqu'à la relecture suivante (la fiche revient alors) ; les listes biens/patrimoine (inventaire, plans) et les documents du secrétariat ne sont pas encore reliés ; MySQL non exécuté.
- Tests : `tests/browser/comptes_depts_v190.test.js` (59 contrôles).

## 19. V1.91 — Magasin de données serveur (biens, secrétariat, ClerPay, budget…)
- Table `app_records` (migration 23) + `api/donnees.php` : collections biens, plansFed, archivesBiens, besoins, docs, corr, archivesMembres, statutDemandes, transfertsMembres, rapHist, gcvRapports (fiches) ; clerpay, budget (objet unique). Droits par module (secrétariat, biens, besoins, archives, membres, transferts, clerpay, budget, rapport), église imposée au compte rattaché, taille maximale par fiche (413), import ≤ 300 lignes, suppression copiée en corbeille serveur (`donnees:<coll>`), objets uniques non supprimables, lecture incrémentale `since`.
- Navigateur : envoi toutes les 5 s (lots ≤ 200 fiches et ≤ 1,2 Mo), relecture à la connexion puis toutes les 45 s (le serveur fait foi pour toute fiche non modifiée ici), suppression constatée sur 2 contrôles de suite → supprimée aussi sur le serveur. ClerPay/budget : copie du serveur adoptée seulement si la copie locale est vide ou inchangée depuis le dernier envoi.
- Non couvert : journaux d'archive `logArch` (tableaux sans identifiant, serveur prêt mais non branché) ; MySQL jamais exécuté.
- Tests : `tests/browser/donnees_v191.test.js` (49 contrôles).

## 20. V1.92 — Verrouillage financier serveur, statuts de membres, balayage
- Migration 24 : colonnes `fin_unlocked_at`, `fin_fail_count`, `fin_block_until` sur `user_sessions`.
- `config/finlock.php` + `api/finlock.php` : la configuration (collection `finlock` du magasin de données, écrite par l'administrateur) est APPLIQUÉE PAR LE SERVEUR sur `finances.php` (entrées/sorties), `tresorerie.php` (rubriques « finance ») et le budget (`donnees.php`). Niveaux none / view / valid / full par rôle, ré-authentification par mot de passe vérifié par le serveur (5 échecs = session bloquée 5 min), expiration après « idle » minutes d'inactivité, `ping` toutes les 60 s tant que l'écran est ouvert. Comptes globaux non concernés. Migrations absentes = aucune restriction (sinon l'application serait bloquée).
- Le verrou serveur ne devient contraignant que lorsque l'administrateur ENREGISTRE explicitement sa configuration dans l'écran « Verrouillage financier » (la valeur par défaut du navigateur n'est jamais envoyée toute seule).
- Non protégés par le verrou : `soldes` (lecture), statistiques/rapports calculés dans le navigateur.
- Magasin de données : ajout anciens, suivi des anciens, comité, diffusions, numéros de membres, cartes imprimées, visites pastorales, fiches FDO, passations, problèmes signalés. Objet unique jamais écrasé par du vide.
- Vérifié par test (navigateur + second appareil) : radiation, censure, témoignage (motif, historique, date de fin), PV, demandes de statut, transfert sortant (member_transfers) et registre des transferts.
- Tests : `verrou_financier_v192` (36), `membres_statuts_v192` (12), `donnees_v191` (51).

## 21. V1.93 — Calendrier, Échanges et contacts
- **Constat** : chat, appels, groupes de conversation, contact, plannings (Musique) circulaient déjà par le relais serveur (V1.67). Trouvé et corrigé :
  1. **Messagerie privée (discussions, groupes, messages de groupe) restée locale** → branchée au relais (`pchat`, `pgroups`, `pgchat`).
  2. **Confidentialité** : le relais remettait tous les messages privés à tous les comptes de l'église (tri fait à l'écran). Le serveur ne remet désormais `chat`, `pchat`, `pgchat`, `pgroups` qu'à l'expéditeur, au destinataire (ou membres du groupe) et à l'administrateur. Identifiants reconnus : `u:<id local>`, `u:srv<id serveur>`.
  3. **Annonces de fédération `db.fedAnn`** (avec pièces jointes) non relayées → type `fedann` (diffusion par fédération).
  4. Magasin de données : programme de la semaine, programme du Pasteur, message du Pasteur, contenu du site public, droits du module baptême (dictionnaires par clé), événements, suivi pastoral (demandes, visites, parcours), talents, contacts/courrier/bordereaux externes, rapports financiers conservés, archives (trésorerie, membres, comptes), alertes de sécurité, candidats et cérémonies de baptême, affectations, groupes GCV, « À propos », numérotation des membres, autorisation d'impression des cartes, clé QR des cartes.
  5. Doublons évités : `corr`, `besoins`, documents « dep » restent gérés par le relais seul.
- **Limites** : confidentialité des fiches de suivi pastoral (`conf`) toujours appliquée à l'écran (le serveur filtre par droit de module « suivi ») ; un message privé entre deux membres connectés via l'espace membre (sans compte) n'utilise pas le relais ; la clé QR : une clé locale antérieure est remplacée par celle du serveur (cartes déjà imprimées avec l'ancienne clé locale à ré-imprimer).
- Tests : `messages_prives_v193` (11), `messagerie_privee_v193` (5), `relais_session` (86 dont 4 nouveaux), `donnees_v191` (52).
