# Procédure sécurisée — renouvellement et distribution des codes personnels (6 chiffres)
Les anciens codes à 4 chiffres ne sont pas convertibles : chaque membre reçoit un nouveau code généré par le serveur.

## Avant
1. Sauvegarde vérifiée de la base (script `backup-db.sh`, empreinte contrôlée) ; test sur la copie avant l'église réelle.
2. Vérifier les fiches : chaque membre doit avoir un **téléphone** renseigné et unique dans l'église (la connexion se fait par téléphone + code). Corriger les doublons.
3. Désigner 1 à 2 personnes habilitées (droit `membres.edit` ou `qrCards.edit`/`qrActiv.edit`) ; poste de travail personnel, écran non visible, imprimante contrôlée.

## Génération
4. Bouton « 🔑 » (un membre) ou génération en masse (membres sans code). Les codes sont créés **par le serveur**, affichés **une seule fois** dans la fenêtre, stockés uniquement sous forme d'empreinte. Ils n'apparaissent ni dans les journaux d'audit (vérifié par test), ni dans les rapports.
5. Imprimer ou copier immédiatement ; fermer la fenêtre. Pas de capture d'écran, pas de fichier partagé, pas de messagerie de groupe.

## Distribution
6. Remise **en main propre** après vérification d'identité (ou enveloppe fermée par un responsable). Ne jamais envoyer le code en même temps que l'église et le numéro de téléphone dans un même message. Consigner « remis le … à … par … » sans noter le code.
7. Détruire les feuilles imprimées non remises (déchiquetage). Conserver le journal de remise sans code.
8. Demander au membre de **changer son code** dès la première connexion (« Changer mon code » dans son espace). *Amélioration proposée (non faite, à valider) : exiger ce changement au premier accès.*

## Perte, vol, suspicion
9. Perte : vérifier l'identité, régénérer (l'ancien code et les sessions ouvertes sont invalidés immédiatement).
10. Compromission : régénérer le code **et** la carte QR (l'ancienne carte est refusée), contrôler le journal (`member_login`, `memberlogin_fail`).
11. Membre verrouillé (5 erreurs) : attendre 15 minutes ou régénérer.

## Bascule
12. Annoncer la date ; émettre les codes par vagues (une église à la fois) ; en production l'ancien espace local est désactivé (`serverRequired`). Les anciennes cartes (format GEG1) sont refusées : réimprimer les cartes via « Cartes QR » puis activer.
13. Après émission : contrôler « état des accès » (aucune empreinte affichée), nombre de membres sans code, et clôturer.

## Garanties techniques déjà testées / limites
Testé : code jamais stocké en clair, absent de `audit_logs`, jamais renvoyé après la remise, verrouillage serveur. Non vérifié : les journaux d'accès/erreurs du serveur Web de production (à contrôler lors du test Nginx/PHP-FPM), l'impression physique, les canaux de distribution réels.
