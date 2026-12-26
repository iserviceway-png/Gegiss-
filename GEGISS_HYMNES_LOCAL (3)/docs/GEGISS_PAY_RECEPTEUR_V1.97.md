# GEGISS PAY — Numéro RÉCEPTEUR (V1.97)

> **État honnête** : le code est écrit, la syntaxe JavaScript de `index.html` est vérifiée et l'équilibre des blocs PHP est contrôlé, mais **le PHP n'a pas pu être exécuté**
> pendant le développement (pas de PHP dans l'environnement) : **la migration 25, l'API et l'écran n'ont pas encore été essayés sur votre serveur**, et les tests
> automatiques existants n'ont pas été rejoués. Le parcours réel avec M-Pesa / Orange Money / Airtel Money n'est toujours **pas validé** (voir PAIEMENTS_MOBILE_MONEY_V1.71.md §5).

## Ce qui est ajouté (rien n'est supprimé ni remplacé)

| Élément | Fichier |
|---|---|
| Table `momo_receivers` + 2 colonnes facultatives `receiver_id`, `receiver_mask` sur `momo_payments` | `database/{postgres,mysql}/25_recepteur_gegiss_pay*` (+ `.down`) |
| Fonctions du numéro récepteur (liste, choix, ajout, désactivation) et passage à l'opérateur | `config/momo.php` (ajouts en fin de fichier + 6 petites lignes dans `momo_initiate`, `momo_view`, `momo_receipt` et le corps de requête générique) |
| Actions `staff_receivers`, `staff_receiver_add`, `staff_receiver_toggle` ; `config` renvoie `receivers` et `church` | `public_html/api/paiements.php` |
| Champ « Numéro récepteur », récapitulatif avant paiement, gestion des numéros (onglet Connexions), affichage dans listes et reçu | `public_html/index.html` (bloc GEGISS PAY uniquement) |
| Témoin de la migration 25 | `security/scripts/migrer-base.php` |

## Parcours

1. **Trésorier** (droit Finance « ajouter ») : GEGISS PAY → onglet **⚙️ Connexions** → *Numéros récepteurs* → opérateur, numéro, titulaire → **Ajouter**.
   Contrôles : format du numéro, préfixe cohérent avec l'opérateur, pas de doublon, 6 numéros actifs maximum par église. Le numéro est **chiffré** (AES-256-GCM, `MOMO_DATA_KEY`).
   Une **alerte** part vers la trésorerie, l'ajout est **audité** et inscrit au journal de sécurité.
2. **Délai de sécurité** : un nouveau numéro n'est utilisable qu'après `MOMO_RECEIVER_DELAY_H` heures (défaut **24 h en réel, 0 en simulation**). Désactiver est immédiat ; réactiver relance le délai.
3. **Membre** : formulaire GEGISS PAY → choisit le numéro à débiter ; le **numéro récepteur** (masqué, ex. `24381•••••12`) proposé est celui de l'église pour **l'opérateur choisi**. Il ne peut pas en saisir un autre.
4. **Récapitulatif** (église, montant, opérateur, numéro à débiter, numéro récepteur) → **Confirmer et payer**.
5. Ensuite, comme avant : l'opérateur demande le **code secret sur le téléphone du membre** → confirmation serveur à serveur → crédit unique → accusé de réception du trésorier → formulaire de déclaration → écriture au grand livre → message de remerciement avec le nom de l'église. Le formulaire est vidé après chaque paiement lancé et après chaque déclaration validée.

## Règles de sécurité de cette version

- Le numéro récepteur est **choisi côté serveur** parmi ceux de l'église du membre, de l'opérateur demandé, actifs et utilisables ; tout autre identifiant est refusé (`422`) et journalisé. Un pirate ne peut pas détourner un paiement en modifiant la requête.
- **Aucun code PIN** n'est demandé, transmis ni stocké par Gegiss (il n'existe aucun champ pour cela). Le PIN se tape chez l'opérateur.
- Si la migration 25 n'est pas appliquée : en **simulation** le comportement reste celui d'avant ; en **réel**, les paiements sont **refusés** (on ne paie jamais sans destinataire contrôlé).
- En **réel**, si l'église n'a aucun numéro récepteur disponible pour l'opérateur choisi, le paiement est refusé avec un message clair.
- Aucun `DELETE` pour le rôle applicatif sur `momo_receivers` : un numéro se désactive, il ne s'efface pas.
- Le numéro récepteur est transmis à l'opérateur via le champ `{receiver}` du corps de requête (`MOMO_<OP>_INIT_BODY`). **À utiliser seulement si le contrat de votre opérateur / agrégateur prévoit un champ bénéficiaire.** Sinon, l'argent suit le compte marchand de votre contrat (comportement d'avant) et le numéro récepteur sert au contrôle, à l'affichage et au rapprochement.

## Installation (PostgreSQL local, comme les versions précédentes)

1. Copier les fichiers en gardant les dossiers.
2. Double-cliquer `APPLIQUER-V197.bat` (sauvegarde de la base → état avant → migration 25 → test d'écriture).
3. Redémarrer le serveur PHP, puis Ctrl+F5.
4. Facultatif dans `.env` : `MOMO_RECEIVER_DELAY_H=0` pour supprimer le délai (déconseillé en production).
5. Retour arrière : `database/postgres/25_recepteur_gegiss_pay.down.postgres.sql`.

## Non fait / limites

- PHP non exécuté ici : à essayer d'abord en mode simulation (`MOMO_MODE=sandbox`) avant tout usage réel.
- MySQL : migration écrite, **jamais exécutée**.
- Pas de vérification d'identité du titulaire du numéro récepteur auprès de l'opérateur (aucune API publique commune) : le trésorier saisit le titulaire.
- Pas de double validation à deux personnes pour ajouter un numéro (seulement délai + alerte + audit).
- Pas de nouveau test automatique pour cette version.
