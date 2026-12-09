# Migration du module Membres vers le serveur (V1.64)

## Prérequis serveur
1. Base à jour (migrations 01 à 09), `.env` complet (API_TOKEN, FED_TOKEN_SECRET), HTTPS actif.
2. Créer le premier compte serveur (ligne de commande, hors web) :
   - église précise : `php security/scripts/create-admin.php --login=admin --name="Nom" --church-name="Nom de l'église"`
   - compte global (plusieurs églises) : `... --super`
   Le mot de passe (12 caractères min.) est saisi sans écho ; il devra être changé à la première connexion (l'assistant le propose).

## Migration depuis l'appareil qui contient les données
1. Ouvrir l'application en HTTPS, se connecter en administrateur local, cliquer **Migrer maintenant** (bandeau en bas à gauche).
2. Saisir l'adresse de l'API, le jeton d'application, puis l'identifiant/mot de passe du compte serveur. L'assistant **analyse sans rien écrire** (membres à créer, déjà présents, doublons probables, comptes locaux).
3. Cocher la confirmation : une **copie de sécurité JSON est téléchargée** et conservée dans le navigateur (`egl_members_premigration`), puis comptes et membres sont envoyés par lots.
4. Contrôle automatique : nombre avant/après, fiches retrouvées. Les mots de passe provisoires s'affichent **une seule fois** (export CSV possible).
5. Mode serveur activé. La copie locale n'est supprimée que sur clic explicite.
Plusieurs appareils : migrer depuis un seul ; les autres se connectent ensuite avec leur compte serveur. Les doublons (mêmes identifiants ou même nom + téléphone) ne sont jamais recréés.

## Retour arrière
Les données d'origine restent dans la copie de sécurité (fichier + clé locale) ; les suppressions serveur sont restaurables (`a=restore`).
