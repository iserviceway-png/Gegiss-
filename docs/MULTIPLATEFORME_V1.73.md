# GEGISS multiplateforme (V1.73) — Android, Windows, Web

> **État honnête en une phrase** : les projets **Android (Capacitor)** et **Windows (Electron)** sont **écrits, configurés et testés dans leurs parties vérifiables** ; **aucun fichier `GEGISS.apk`, `GEGISS.aab` ni `GEGISS-Setup.exe` n'a pu être construit** dans l'environnement de développement (aucun accès réseau : ni npm, ni Android SDK, ni binaire Electron, ni Windows). Ces fichiers ne sont donc **pas livrés** ; un workflow GitHub Actions fourni les construit en quelques minutes (§5). Rien n'a été testé sur un vrai téléphone ni sous Windows.

## 1. Architecture réelle de GEGISS (analyse avant intervention)

- **Client** : une application web monopage (`public_html/index.html`, ≈22 000 lignes de JavaScript natif, sans framework ni compilation), `style.css`, `gegiss-config.js` (configuration non secrète). Données de travail conservées dans le navigateur (`localStorage` « egl_v2 ») pour les modules non encore migrés ; comptes, membres, baptêmes, courrier, paiements Mobile Money et sauvegardes passent par le serveur.
- **Serveur** : API PHP 8 (`public_html/api/*.php`, 15 points d'entrée), base **PostgreSQL** (testée) ou **MySQL/MariaDB** (écrite, non exécutée), nginx/Apache + règles de sécurité (`security/`).
- **Sessions** : jeton porteur (`Authorization: Bearer`) obtenu à la connexion ; **pas de cookie de session**. L'API **n'active volontairement pas le CORS** (« réservée au même site »).
- **Mode serveur** : `cfg().base` = `api/` relatif à la page, déduit de `location` quand la page est servie en http(s).

### Conséquence sur le choix d'architecture
Une application **empaquetée localement** (fichiers dans l'APK/EXE) aurait une origine différente du serveur (`https://localhost`, `file://`…) : il aurait fallu ouvrir le CORS de l'API, dupliquer le code client à chaque version et gérer des clés/URL dans l'application. **Ce n'est pas retenu.** Les deux coques **chargent GEGISS depuis le serveur central HTTPS** (même origine que le site Web) :

| | |
|---|---|
| Même code, même API, même base | ✔ une seule application ; **aucune base indépendante** par plateforme |
| Comptes, permissions, membres, finances, baptêmes, documents synchronisés | ✔ par construction (tout vient du même serveur) |
| Aucun CORS à ouvrir, aucune clé secrète dans le client | ✔ |
| Mise à jour de l'application | ✔ automatique : déployer le site met à jour Web, Android et Windows |
| Hors ligne | ✘ pas de mode hors ligne complet : page « Connexion impossible » + nouvelle tentative automatique ; les données restent sur le serveur |

Les modules fonctionnant sur les données locales du navigateur (non encore migrées) **conservent ce comportement dans chaque coque** (stockage propre à l'application installée) : ce n'est pas synchronisé entre appareils tant qu'ils n'ont pas été migrés vers le serveur (voir `docs/MIGRATION_MEMBRES.md`). **C'est une limite préexistante de GEGISS, pas introduite ici.**

## 2. Ce qui a été ajouté / modifié

| Élément | Fichier(s) |
|---|---|
| Pont natif Web (notifications Android, téléchargements de fichiers) ; inactif dans un navigateur | `public_html/native-bridge.js` (+ 1 ligne `<script>` dans `index.html`) |
| Bandeau supérieur adapté aux téléphones (aucun débordement horizontal) | 1 règle CSS dans `index.html` |
| Projet Android (Capacitor 6) | `mobile/` |
| Projet Windows (Electron 31 + electron-builder + electron-updater) | `desktop/` |
| Icônes / écran de démarrage depuis le logo officiel (`INTRO_LOGO`) | `tools/generate_app_icons.py` → `mobile/resources/`, `desktop/build/` |
| Construction automatique APK + AAB + EXE | `.github/workflows/build-apps.yml` |
| Tests | `tests/native/coques.test.js` (34), `tests/browser/natif_web.test.js` (11) |

Aucune fonctionnalité métier, permission, structure de base ou module existant n'est modifié.

## 3. Android (GEGISS Mobile)
- Nom **GEGISS**, identifiant `org.gegiss.app`, écran de démarrage (logo officiel, 2,2 s), icônes classique/ronde/adaptative.
- Charge `server.url` (HTTPS obligatoire, `cleartext:false`, `allowMixedContent:false`, navigation limitée au domaine du serveur). Connexion perdue : page locale `offline.html` avec nouvelle tentative automatique (15 s et au retour du réseau).
- Notifications : relais `Notification` → `@capacitor/local-notifications`. Ce sont des **notifications locales** (affichées pendant que l'application tourne/interroge le serveur, comme les alertes actuelles de GEGISS) ; **pas de notification « push » quand l'application est fermée** (cela exige Firebase Cloud Messaging et un envoi côté serveur : non réalisé).
- Fichiers : les téléchargements `blob:` (reçus, certificats, exports) sont enregistrés dans **Documents** puis proposés au partage. L'impression directe depuis le WebView Android n'est pas garantie : utiliser « Partager » / PDF.
- Signature : par secrets CI (`ANDROID_KEYSTORE_*`). **Sans keystore, les fichiers produits sont non signés** (non installables, refusés par Google Play).

## 4. Windows (GEGISS Desktop)
- Nom **GEGISS**, icône `.ico`, fenêtre 1366×850 (minimum 900×600), menu minimal, instance unique.
- Installateur **NSIS** `GEGISS-Setup.exe` : choix du dossier, raccourcis bureau/menu Démarrer, désinstallation propre **sans effacer les données utilisateur** ; Windows 10/11 x64.
- Sécurité : `contextIsolation`, `sandbox`, pas de Node dans la page, navigation limitée au serveur (autres sites HTTPS → navigateur du système ; `file:`, `javascript:`, `data:`, `http:` bloqués), permissions limitées aux notifications, **erreurs de certificat jamais contournées**.
- Mises à jour : `electron-updater` (source `GEGISS_UPDATE_URL`, dossier HTTPS où publier `GEGISS-Setup.exe` + `latest.yml`). Vérification au démarrage puis toutes les 6 h ; installation à la fermeture ou sur demande. **Non testé en conditions réelles.**
- **Sans certificat de signature de code**, Windows SmartScreen affichera un avertissement à l'installation (fonctionnement normal, non bloquant) ; fournir `WIN_CSC_LINK`/`WIN_CSC_KEY_PASSWORD` pour signer.

## 5. Construire les fichiers (une fois, sur une machine avec Internet)

### A. Avec GitHub Actions (recommandé, rien à installer)
1. Placer le dossier du projet dans un dépôt GitHub **privé**.
2. (Facultatif, pour des fichiers installables/publiables) Ajouter les *Secrets* : `ANDROID_KEYSTORE_B64` (keystore encodé base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD`.
3. Onglet **Actions → Construire GEGISS → Run workflow**, saisir l'adresse HTTPS du serveur (ex. `https://gegiss.exemple.org`) et, si voulu, le dossier de mises à jour Windows.
4. Télécharger les *artifacts* `GEGISS-Android` (`GEGISS.apk`, `GEGISS.aab`) et `GEGISS-Windows` (`GEGISS-Setup.exe`, `latest.yml`).
   Créer le keystore (une fois, à conserver précieusement) : `keytool -genkeypair -v -keystore gegiss.jks -alias gegiss -keyalg RSA -keysize 2048 -validity 10000`

### B. À la main
- **Android** (JDK 17, Android SDK 34, Node 20) : `cd mobile && npm install && GEGISS_SERVER_URL=https://... npm run sync` après `npx cap add android` (une fois), puis `cd android && ./gradlew assembleRelease bundleRelease` et signer (`apksigner`, `jarsigner`).
- **Windows** (Windows ou CI, Node 20) : `cd desktop && npm install && set GEGISS_SERVER_URL=https://... && npm run dist` → `desktop/dist/GEGISS-Setup.exe`.

## 6. Installation et mise à jour pour les utilisateurs
- **Android** : copier `GEGISS.apk`, autoriser « sources inconnues » pour le gestionnaire de fichiers, ouvrir le fichier, puis ouvrir GEGISS. (Google Play : envoyer `GEGISS.aab` dans la Play Console.)
- **Windows** : exécuter `GEGISS-Setup.exe`. Désinstallation : *Paramètres → Applications → GEGISS*.
- **Poste Windows sans adresse intégrée** : créer `%APPDATA%\GEGISS\serveur.json` contenant `{"serverUrl":"https://votre-domaine/"}`.
- **Mise à jour du contenu (fonctionnalités GEGISS)** : déployer le site sur le serveur — Web, Android et Windows reçoivent la nouvelle version automatiquement.
- **Mise à jour des coques** (nouvelle icône, nouvelle version d'Electron/Capacitor) : relancer le workflow ; Android : installer le nouvel APK/AAB (version incrémentée) ; Windows : publier `GEGISS-Setup.exe` + `latest.yml` dans `GEGISS_UPDATE_URL`, les postes se mettent à jour seuls.

## 7. Sécurité
HTTPS obligatoire ; jetons de session dans l'application web habituelle (aucune donnée de connexion stockée par les coques) ; aucune clé serveur, URL secrète, mot de passe ni keystore dans les projets (test automatique) ; permissions et contrôles financiers **toujours appliqués par le serveur** ; erreurs réseau → page de reprise, aucune donnée perdue.

## 8. Tests : exécuté / non exécuté
| | |
|---|---|
| Logique de configuration, sécurité de navigation, permissions, `electron-builder`, `prepare.js`, `apply-android.js` (projet simulé), tailles d'icônes, absence de secrets | **exécuté : 34/34** |
| Pont natif avec plugins Capacitor/Electron **simulés** ; absence d'effet dans un navigateur ordinaire | **exécuté : 11/11** (inclut 4 tailles d'écran sans débordement horizontal) |
| Suite complète de non-régression GEGISS | **exécutée : tous réussis** (`docs/preuves/suite_complete_multiplateforme_V1.73.txt`) |
| Capture téléphone / tablette | `docs/preuves/multiplateforme/` |
| **Construction** APK / AAB / EXE | **NON exécutée** (pas de réseau/SDK) |
| Installation et exécution sur Android réel ; notifications réelles ; téléchargements réels | **NON testé** |
| Installation, désinstallation, mise à jour automatique sous Windows 10/11 | **NON testé** |
| Synchronisation entre appareils (3 plateformes sur un même serveur) | **NON testée** en réel ; garantie par l'architecture (même serveur), à vérifier après installation |
| Notifications « push » application fermée | **NON réalisé** |
| Publication Google Play | **NON réalisée** (compte développeur, fiche, politique de confidentialité à fournir) |

## 9. À faire avant diffusion
1. Construire via le workflow (§5) avec **votre** adresse HTTPS.
2. Installer l'APK sur un téléphone et le `.exe` sur un PC Windows ; dérouler : connexion/déconnexion, un module par domaine, permissions (compte restreint), un reçu/certificat, un paiement GEGISS Pay en simulation, coupure du réseau puis reprise.
3. Vérifier la synchronisation (créer un membre sur le Web, le voir sur Android et Windows).
4. Signer (keystore Android, certificat de signature de code Windows).
