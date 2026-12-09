# Rapport V1.72 — Module Baptême : permissions et en-tête des certificats

## 1. Cause exacte du « boutons visibles 1 seconde puis disparus »
Les droits d'un utilisateur (`actions`, `perms`, `rbac`) étaient **mémorisés localement** lors d'une session précédente et **jamais revalidés auprès du serveur** après connexion, rafraîchissement ou modification par l'administrateur. L'écran s'affichait d'abord avec ces valeurs locales (boutons visibles), puis un rendu ultérieur (rechargement serveur, nouvelle lecture du profil) appliquait les droits réels et masquait des éléments. À l'inverse, un droit retiré restait visible tant que la session locale survivait (constaté : 8 onglets encore affichés après retrait). La V1.70 n'avait corrigé que le cas de la connexion.
Ce n'est **pas** un problème CSS : c'est une désynchronisation entre droits locaux et droits serveur.

## 2. Corrections des permissions
- `applyRights` / `refreshRights` : les droits effectifs du serveur (`auth.php?a=me`) remplacent les droits locaux ; modules retirés remis à zéro.
- Appels : à la connexion, au démarrage (`boot`), toutes les 45 s, et au retour sur l'onglet.
- Serveur : `baptemes.php` (`save`) refuse désormais (403 + journal de sécurité) tout utilisateur sans droit `bapteme` ajouter/modifier **avant** toute validation de contenu.
- Aucun droit n'est accordé automatiquement ; l'administrateur garde l'accès complet ; pas de second système de permissions.

## 3. Certificats (3 modèles, même en-tête)
Nouvel en-tête entre les deux logos (positions inchangées) : mission en capitales espacées, « Église Locale de » + nom de l'église mis en valeur, communauté/adresse si configurées, puis titre « CERTIFICAT DE BAPTÊME » orné de filets à losange. Taille auto-ajustée (jusqu'à 50 %) pour noms courts/longs, sans chevauchement ni coupure. Données officielles inchangées.

## 4. Tests
**Exécutés** (PostgreSQL + Chromium) : suite complète `WITH_BROWSER=1 bash tests/run_tests.sh` → « TOUS LES TESTS RÉUSSIS » (`docs/preuves/suite_complete_bapteme_V1.72_20261115.txt`).
- `browser/bapteme_permissions_cahier` 25/25 : admin, utilisateur autorisé, actualisation, reconnexion, droit retiré, navigation, requêtes API directes refusées.
- `browser/ui_ajustements` 55/55 (tests d'en-tête mis à jour : texte en capitales, en-tête centré sur la ligne des logos), `bapteme_flux` 58/58, `bapteme_serveur` 18/18.
- Aperçus : 9 cas (3 modèles × nom court/moyen/long), A4 paysage, **1 page PDF** chacun, sans chevauchement ni coupure — `docs/preuves/certificats/avant_*` et `apres_*`.
**Non exécutés** : impression sur imprimante physique ; test sur navigateurs autres que Chromium ; MySQL.

## 5. Fichiers modifiés
`public_html/index.html`, `public_html/api/baptemes.php`, `tests/browser/ui_ajustements.test.js`, `tests/browser/bapteme_permissions_cahier.test.js` (nouveau), `tests/run_tests.sh`, `tests/tools/apercu_certificats.js` (nouveau), `docs/preuves/*`, `docs/REGISTRE_ANOMALIES.md`.
**Migration de base : aucune.** Sauvegarde avant modification : `backups/index.avant-entete-cert-20261115.html`.

## 6. Points restés ouverts (aucun clos sans votre accord)
- Droits fins Baptême (valider/enregistrer/intégrer, `db.baptDroits`) : **propres à l'appareil**, non partagés entre appareils (N7 — demande une évolution serveur à autoriser).
- N8 (certificats dans le navigateur), N9 (anciens liens par nom).
- GEGISS PAY : opérateurs réels non validés ; migrations MySQL 14/15 non exécutées.
- Q2 (code église) et Option 2 (jeton d'appareil) : non touchés, autorisation séparée requise.
