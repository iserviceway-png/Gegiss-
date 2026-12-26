# Q2 — Analyse : remplacer la liste des églises par un « code d'église » (AUCUNE modification faite)

## Situation actuelle
À la connexion, le membre choisit son église dans une liste (id + nom) servie par `espace_membre.php?a=churches` (jeton d'application + limite par IP). Un appareil porteur du jeton peut donc énumérer les églises du réseau. Le vrai secret reste le couple téléphone + code personnel (6 chiffres, verrouillage serveur).

## Options comparées
| Option | Principe | Avantages | Limites |
|---|---|---|---|
| A. Liste (actuel) | choix dans une liste | simple | énumération des églises |
| B. Code d'église | code court (8 caractères sans ambiguïté, ex. `K7M2-QX9R`) saisi par le membre | plus d'énumération ; rotation possible | le code n'est pas un secret fort : il protège contre l'énumération, pas contre un membre malveillant |
| C. Lien/QR d'invitation par membre | la feuille de codes porte un QR/lien signé (église + membre) | le membre ne tape rien ; lié à une personne | plus lourd ; QR à protéger |
| D. Téléphone + code seulement | recherche dans toutes les églises | rien à saisir | collisions de numéros, fuite d'existence, coûteux |
**Recommandation à valider : B (obligatoire) + C (facultatif, plus tard).**

## Points demandés
1. **Génération** : code aléatoire cryptographique (≥ 40 bits, alphabet sans 0/O/1/I), unique, stocké dans une table dédiée (nouvelle colonne/table, migration à part, MySQL non exécutée) ; affichage au personnel autorisé seulement ; régénération = ancien code invalide aussitôt.
2. **Distribution et confidentialité** : imprimé sur la feuille de codes et affiché au secrétariat ; jamais dans les journaux ni les rapports ; transmis en main propre ou lieu d'annonce interne, **jamais dans le même message que le téléphone et le code personnel** ; rotation annuelle ou à la moindre fuite.
3. **Appartenance réelle du membre** : le code d'église **ne prouve pas** l'appartenance. Elle est prouvée par la fiche créée par le personnel + le code personnel remis par le secrétariat après vérification d'identité. Aucune auto-inscription : aucun point d'entrée ne crée de membre depuis l'espace membre.
4. **Changements d'église** : le transfert crée une fiche dans l'église d'arrivée (nouveau code personnel, nouvelle carte) ; l'accès et le QR de l'église de départ sont révoqués (version QR incrémentée, code effacé) ; l'historique reste dans l'église d'origine. Le code d'église d'arrivée est celui de la nouvelle église.
5. **Anciens membres** : aucun code serveur n'existe encore ; émission en masse par le personnel (voir procédure de renouvellement) ; les anciens codes à 4 chiffres ne sont pas convertibles ; période de transition pendant laquelle l'ancien espace local reste utilisable hors mode serveur.
6. **Fraude** : réponses génériques (ne distinguent pas « église inconnue » de « code faux ») ; limite par IP **et** par code d'église ; verrouillage par membre (déjà fait) ; alerte au personnel après N échecs sur une église ; journalisation sans secret ; aucune liste publique ; option de désactiver temporairement l'accès membre d'une église.
**Impacts techniques si validé** : un champ/table pour le code d'église, ajustement de `a=login` et de l'écran de connexion, suppression de `a=churches`, tests. Rien de cela n'est fait.
