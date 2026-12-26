# Ajustements d'interface V1.70 (2026-11-14)

Sauvegarde préalable : `/home/claude/work/backups/avant-ajustements-ui-20261113.tgz` (+ `avant-ajustements-ui.sha256`, vérifiée).
Aucune donnée, aucun droit, aucune table n'est modifié : uniquement l'affichage côté `public_html/index.html`. Test : `tests/browser/ui_ajustements.test.js` (22 validations).

## Retraits
| Demande | Réalisation |
|---|---|
| Finance : bouton « Enregistrer une entrée » | Plus généré par `decorEmpty()` dans la vue Finance (le bouton « + Ajouter une sortie » et les formulaires d'entrée existants ne sont pas touchés) |
| Finance : courbe entrées/sorties, répartitions entrées/sorties | Bloc « Graphiques financiers » retiré de la vue Finance (les graphiques de ces deux types portent le même titre « Répartition / Courbe — entrées / sorties »). Les fonctions de dessin restent dans le code ; le graphique du Camp meeting n'est pas touché |
| Finance : « Fonds des départements à réceptionner » | Carte retirée. **La réception reste possible** depuis les menus de départements (`dcReceive`) ; si une réception n'est faisable que par cette carte pour un rôle donné, le dire : à vérifier avec vous |
| Camp meeting : « Ravitaillements et transferts » et « Fonds à envoyer » | Bouton « Enregistrer une contribution » retiré des deux cartes (conservé dans « Camp meeting : contributions ») |

## Déplacements (données réelles, mêmes calculs que le panneau statistiques)
- « Effectif des membres » et « Statuts (module Secrétariat) » : retirés de Statistiques financières, affichés dans le module Secrétariat (carte « Effectif et statuts des membres »).
- « Baptisés (registre Baptême) » : retiré de Statistiques financières, affiché dans Baptême → Tableau de bord.
- Le panneau « Statistiques officielles » de l'espace Fédération/UCO garde ses sections inchangées (testé).

## Nouveautés Baptême
- Onglet « 📜 Certificat » : liste déroulante de tous les baptisés du périmètre ; le certificat affiche nom complet, date de baptême, église et pasteur officiant (si un champ manque, un avertissement s'affiche, rien n'est inventé) ; bouton Imprimer. **La mise en page est originale** (cadre, titre, verset Matthieu 28:19-20, lignes de signature) ; elle ne reprend pas l'illustration de la photo fournie.
- « Gestion des baptêmes » (personnes baptisées, baptêmes sur la période, églises concernées, dossiers documentés) : déjà présent depuis V1.69, titre et légende alignés sur la maquette.
- « Gestion des membres » : membres enregistrés, districts, fédérations et églises représentés, détail par district/fédération ; effectif réel. Placé dans le tableau de bord Baptême, comme demandé dans le message (voir question ouverte ci-dessous).
- Visiteurs : bloc « Gestion des visiteurs » (visiteurs enregistrés, visites cette semaine — lundi→aujourd'hui —, visites ce mois), visible uniquement pour l'administrateur (toutes églises compilées + détail par église) et le secrétariat (son église).

## Points ouverts
1. « Gestion des membres » placé dans Baptême comme écrit ; si vous préférez le module Membres, c'est un déplacement d'une ligne.
2. Les chiffres district/fédération dépendent du rattachement des églises à leur district/fédération (structure existante) : une église non rattachée apparaît comme « non renseigné ».

## Certificat — trois modèles (2026-11-14)
Onglet Baptême → Certificat : choix entre 3 modèles (blanc et or, bleu nuit et or, vert et or), dessinés en SVG/CSS (créations originales dans l'esprit des trois photos fournies, pas des copies). En-tête commun : « Mission Évangélique des Adventistes du 7ème Jour », « Église Locale de <église> », « CERTIFICAT DE BAPTÊME » ; logo de l'Église Adventiste en haut à gauche, logo GEGISS (celui de l'écran d'accueil de l'app) en haut à droite.
- Le logo adventiste est celui déjà utilisé par les rapports (`SDA_LOGO`, adresse du site officiel) : il s'affiche si l'appareil a Internet ; sinon la zone reste vide sans erreur. Pour un fonctionnement hors ligne, il faudrait fournir le fichier du logo à intégrer.
- Impression A4 paysage, couleurs conservées.

## Logo adventiste et personnalisation (2026-11-14)
- Le logo fourni (capture d'écran) a été rogné : barres noires retirées, marge blanche réduite, fond blanc rendu transparent, intégré à l'application (WebP, 26 Ko) ; il s'affiche donc sans Internet sur les certificats, en haut à gauche. Les rapports gardent leur logo actuel (non modifiés).
- Super-administrateur uniquement (contrôle `me.role==='admin' && me.sup`) : dans Baptême → Certificat, carte « Personnalisation des certificats » : téléverser un nouveau logo (PNG/JPG/WebP, 6 Mo max, redimensionné), remplacer chacun des **3 modèles** par une image paysage (le modèle d'origine peut être rétabli), rétablir le logo d'origine. Actions journalisées. Les autres utilisateurs ne voient pas la carte et les appels directs sont refusés (testé).
- Interprétation retenue pour « nombre limité … 3 » : 3 modèles au maximum (3 emplacements). Si vous vouliez dire « 3 impressions par certificat », c'est à préciser.
- Limite connue : le contrôle super-administrateur est appliqué dans l'application (comme les autres droits de l'écran) ; les images sont stockées dans les paramètres de l'application (`db.set`), pas dans une table serveur dédiée.

## Certificat : polices ; Baptême : droits donnés par l'administrateur (2026-11-14)
- En-tête (Mission… / Église Locale de…) passé à 24 px (22 px modèle 2), « CERTIFICAT DE BAPTÊME » réduit à 20 px : l'en-tête est plus grand que le titre (testé).
- **Droits du module Baptême** : les droits fins (valider, enregistrer définitivement, intégrer) étaient mémorisés sous le seul identifiant local du compte. Un compte connecté via le serveur porte un autre identifiant (`srv<N>`) : le droit attribué par l'administrateur n'était donc pas retrouvé. Ils sont désormais enregistrés et lus sous l'identifiant local, l'identifiant serveur et l'identifiant de connexion. Les onglets s'affichent pour tout compte ayant le droit « consulter » sur Baptême (testé : 8 onglets ; « Droits » reste réservé à l'administrateur).
- **Limite non corrigée** : ces droits fins sont stockés dans les données de l'appareil de l'administrateur ; ils n'atteignent pas l'appareil d'un autre utilisateur (seuls consulter/ajouter/modifier/supprimer transitent par le serveur). Les rendre partagés demande une évolution serveur (table ou nouveaux modules de droits) : à autoriser séparément.

## Certificat : en-tête sur la ligne des logos (2026-11-14)
L'en-tête (Mission… / Église Locale de <église>) est placé en haut, sur la même ligne que les deux logos, centré entre eux, police 28 px (24 px modèle 2) ; contrôle automatique qu'il ne touche aucun logo. Dans le modèle 3, les coins verts du haut ont été réduits pour dégager l'en-tête. Test : `tests/browser/ui_ajustements.test.js` (52 validations) ; non-régression Baptême 58/58. La suite complète n'a pas été rejouée pour ce changement purement visuel (dernière suite complète verte : changement précédent).

## Certificat : titre doublé et centré (2026-11-14)
« CERTIFICAT DE BAPTÊME » passe de 20 à 40 px (« certificat de membre » dans votre message a été compris comme ce titre) et est centré verticalement entre l'en-tête et le texte « Il est certifié que… » (écart contrôlé par test, 3 modèles). Ajustements de décor (modèles 2 et 3) pour que les signatures ne touchent plus les ornements. Tests : 55 validations ; non-régression Baptême 58/58 ; suite complète non rejouée (changement visuel).

## Baptême : onglets absents chez l'utilisateur (2026-11-14) — corrigé et testé
**Cause reproduite** (test `tests/browser/bapteme_droits_serveur.test.js`, mode serveur) : un utilisateur qui s'est connecté une première fois SANS droit Baptême gardait, dans la fiche locale de l'appareil, une « référence de droits » (`rbac`) sans Baptême. Quand l'administrateur lui attribuait ensuite le droit côté serveur, la reconnexion recopiait bien les nouveaux droits, mais le mécanisme de protection des droits (`enforce`) les remettait aussitôt à l'ancienne référence : 0 onglet, ni « Tableau de bord », ni « Registre », ni « Certificat », ni « Candidats ». Avant correction le test donne 0 onglet ; après : les 8 onglets.
**Correction** (`localUser`, connexion serveur) : les droits renvoyés par le serveur mettent aussi à jour la référence locale. Retrait de droit : onglets masqués à la reconnexion (testé).
Rappel : l'onglet « Droits » reste réservé à l'administrateur, « Serveur » apparaît en mode serveur.
Si l'utilisateur est déjà connecté pendant que l'administrateur change ses droits, il doit se reconnecter pour les voir (les droits sont lus à la connexion).
