# CSP — Lots 1 à 3 : checklist de déploiement unique

## Hébergement Render + Supabase : voir `GUIDE_RENDER_SUPABASE.md`

## Après envoi du zip (dans cet ordre)
1. **Ressources vérifiées** (une seule fois, machine connectée à Internet) :
   - sur le serveur : `php security/scripts/preparer-ressources.php`
   - ou sur votre PC : double-clic `PREPARER_RESSOURCES.bat`, puis envoyer `public_html/assets/js/face-sri.js` et `public_html/assets/fonts/`.
   Sans cette étape, l'application fonctionne (reconnaissance faciale en mode local, police système).
2. `php security/scripts/verifier-env.php` (secrets/.env) puis ouvrir le site, Ctrl+F5.
3. Console (F12) : aucune erreur rouge « Content Security Policy » sur : connexion, tableau de bord, membres (enregistrer une fiche), finances, portail public, carte/recherche d'églises, impression d'un reçu/rapport (la fenêtre d'impression doit s'ouvrir), Nos Hymnes (fichier HTML), appels.
4. Reconnaissance faciale fédérale : l'état doit passer à « fa » (moteur en ligne vérifié). Si « lbp » : console → message « [GEGISS] face-api refusé… » (empreintes absentes ou différentes).
5. `https://votre-domaine/storage/logs/csp-report.log` → 403/404.
6. Après quelques jours d'usage : `php security/scripts/lire-csp.php` → vérifier la ligne « unsafe-eval ». Si 0 : retirer `'unsafe-eval'` de `script-src` (meta + .htaccess + nginx).

## Politique appliquée
- `script-src-elem 'self' blob: CDN Maps` : plus aucun `<script>` inline (118 blocs extraits dans `assets/js/bNNN.js`, manifeste : `security/LOT3_MANIFESTE_SCRIPTS.txt`).
- `script-src-attr 'unsafe-inline'`, `style-src-attr 'unsafe-inline'` : attributs `on…=` et `style=` tolérés (migration future, Lot 4).
- `script-src … 'unsafe-inline' 'unsafe-eval'` : sert uniquement de repli aux très anciens navigateurs (sans CSP niveau 3) et à l'évaluation de face-api ; les navigateurs récents appliquent `script-src-elem` aux balises.
- Report-Only : même politique sans `unsafe-eval`, rapports → `api/csp-report.php`.

## En cas de problème (retour arrière sans redéployer)
L'extraction des scripts fonctionne avec n'importe quelle CSP. Pour lever un blocage soudain : remplacer la valeur de l'en-tête `Content-Security-Policy` dans `public_html/.htaccess` ET le contenu de la balise `<meta http-equiv="Content-Security-Policy">` d'`index.html` par le texte de `security/CSP_ANCIENNE.txt` (sans `frame-ancestors` dans la balise meta).

## GEGISS Pay — DÉSACTIVÉ
- Client : `b097.js` (`window.GPAY_OFF=true`, `PAY_OFF=true`) → le bouton « 💳 GEGISS Pay » affiche : « Ce service n’est pas encore configuré, merci d’entrer en contact avec l’administrateur système. » ; la carte membre n’est plus montée.
- Serveur : `config/momo.php` → `momo_mode()` renvoie `off` tant que `GEGISS_PAY_ENABLED=1` n’est pas défini ; `api/paiements.php` répond 503 avec le même message.
- Réactivation : `GPAY_OFF/PAY_OFF=false` dans b097.js + variable `GEGISS_PAY_ENABLED=1` + `MOMO_MODE=live`.

## Connexion et réinitialisation membre — DÉSACTIVÉES
- Client : `window.GMEMBER_OFF=true` (b095.js) ; `memberCheck`, `__mbLogin` (b095) et `memberLoginX`, `memberEmailLoginX`, `memberResetX` (b101) affichent : « Ce service n’est pas encore configuré, merci d’entrer en contact avec l’administrateur système. » (aucun décompte d’essais, aucune réinitialisation déclenchée).
- Serveur : `api/espace_membre.php` (a=login) et `api/portail.php` (a=membre_reset) répondent 503 tant que `MEMBER_LOGIN_ENABLED=1` n’est pas défini.
- Réactivation : `GMEMBER_OFF=false` dans b095.js + `MEMBER_LOGIN_ENABLED=1`.

## Photos du portail public
- 17 photos absentes (enfant-espoir, encouragement, evenements, chorale-dos, choraleGospel, blog, louange-nb, pasteur, med-priere, med-bible, med-recueil, ens-etude, ens-predication, ens-groupe, vie-culte, vie-communion, sabbatPsaume) remplacées par des photos existantes de `assets/photos/maj/` via `portail-images-maj.js` ; textes alternatifs et crédits adaptés dans b101.js.
- `portail-public.json` : fichier vide `{}` (ignoré) ; le bouton « Télécharger portail-public.json » du portail le remplace.

## Appels Gegiss (audio/vidéo internet) — DÉSACTIVÉS ; messagerie inchangée
- `assets/js/c002-appels-off.js` (chargé en dernier) : masque les boutons d'appel Gegiss, remplace `v31Call`/`v34Call`/`v52Call` par un message non bloquant « Ce service n’est pas encore configuré… ». Le code d'origine reste en place.
- Serveur : `api/appels.php` répond 503 tant que `CALLS_ENABLED=1` n'est pas défini.
- Messagerie, messages vocaux, pièces jointes, groupes : non modifiés.
- Réactivation : GCALL_OFF=false, retirer la ligne c002 d'index.html, `CALLS_ENABLED=1`.

## Photos ajoutées (10/12)
- campTentes1, campTentes2 → carte « Camp » des événements (diaporama) ; choraleBleue → galerie « Nos chorales » ; priereA/B/C → galerie « Ferveur dans la prière » et page Méditation/prière.

## GCV — fiche « Évaluation mensuelle des églises/groupe » (11/12)
- `b062.js` : 22 rubriques dans l'ordre et avec les libellés du formulaire papier ; en-tête officiel (Mission Évangélique… / Mission de Kinshasa / Gestion Chrétienne de la Vie) et pied (Fait à Kinshasa, le … / Par le pasteur … / Signature), à l'écran et à l'impression.
- Effectif (rubrique 1) = tous les membres de la base de l'église sauf statuts « Transféré » et « Radié » (inscrits au plus tard à la fin du mois évalué).
- Per capita dîmes/offrandes (rubriques 12 et 21) = montant du mois ÷ effectif des membres.
- Dîmes/offrandes/nombre de donateurs : tirés des entrées Finance ; présence : cultes ; visites : visites pastorales.

## Lanterne du menu (11/12)
- `assets/js/c003-lanterne.js` : lampe suspendue qui suit le curseur/le doigt et éclaire le module le plus proche (sections et pages du menu). Purement visuel. Désactivation : `window.GLANTERNE_OFF=true` ou retirer la ligne de index.html.

## Régie des annonces (module autonome)
- Nouveaux fichiers uniquement : `public_html/annonces.html`, `public_html/assets/js/annonces-app.js`, `public_html/assets/js/c004-annonces-lien.js`, `public_html/assets/css/annonces.css`, `GEGISS_REGIE_ANNONCES_AUTONOME.html` (hors application).
- `index.html` : une seule ligne ajoutée (`c004-annonces-lien.js`), qui affiche un bouton « Annonces » après connexion. Désactivable : `window.GANNONCES_LINK_OFF=true`.
- CSP : aucun script en ligne dans `annonces.html` (JS et CSS externes). Données : navigateur (localStorage) + sauvegarde JSON ; aucune route ni table de GEGISS n'est utilisée (stockage en base : étape ultérieure à valider).
- Mise à jour : `GEGISS_MAJ_GITHUB_SECURisee.bat` (dossier GitHub) et `GEGISS_MAJ_LOCALE_SECURisee.bat` (dossier local) : sauvegarde préalable, aucune suppression.

## Espace Membre (apercu, local uniquement)
- `public_html/espace-membre-pro.html` + `assets/js/espace-membre-pro.js` + `assets/css/espace-membre-pro.css` : aucun script inline (compatible CSP `script-src-elem 'self'`).
- Donnees de demonstration, aucun appel serveur. Ne pas deployer sur GitHub tant que le branchement reel (API contributions/messagerie/Gegiss Pay) n'est pas valide.
- Version autonome : `GEGISS_ESPACE_MEMBRE_AUTONOME.html` (ouverture directe sur telephone).
