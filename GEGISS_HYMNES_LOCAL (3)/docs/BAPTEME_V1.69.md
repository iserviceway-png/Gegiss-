# Module Baptême V1.69 — fusion et liaison avec Membres

Voir aussi `docs/BAPTEME_INVENTAIRE_AVANT_FUSION.md` (transcription de l'existant, écarts, anomalies d'origine).

## Principe
- **Registre** (`db.bapteme`) : inchangé (7 rubriques, formulaire, liste, impression, rapports). Seuls ajouts, facultatifs : `ref`, `lieu`, `type`, `certNo`, `certDoc`, `membreId`, `hist`, `integreLe`. Les anciens enregistrements ne sont pas réécrits.
- **Candidats** (`db.baptCand`) et **cérémonies** (`db.baptCer`) : nouvelles collections. Un candidat n'est compté comme baptisé qu'après *enregistrement définitif* (création d'UN dossier au registre) ; aucun double comptage.
- **Étapes distinctes** : inscrit → préparation → validé → programmé → baptême célébré (confirmé) → dossier enregistré définitivement → intégré aux membres.
- **Un seul membre par personne** : l'intégration est une action explicite. Le système propose les fiches existantes (nom, ou téléphone) ; l'utilisateur confirme le rattachement (la fiche reçoit seulement `baptId` et la date de baptême si elle était vide) ou, sinon, la création d'un membre. Un homonyme exige une seconde confirmation. Le lien est un identifiant (`membreId` ↔ `baptId`), plus le nom.
- **Responsabilités** : le module Baptême ne modifie jamais les informations administratives d'un membre ; supprimer un dossier ou un membre ne supprime jamais l'autre.
- L'ancienne synchronisation par le nom (`syncBaptises`) et la création de membre dans `sv('bapteme')` sont retirées.

## Droits
Droits existants `bapteme` (voir/ajouter/modifier/supprimer) inchangés. Trois droits fins sont stockés à part (`db.baptDroits`, réglés par l'administrateur dans l'onglet « Droits ») : *valider/programmer*, *confirmer et enregistrer définitivement*, *intégrer aux membres*. « Par défaut » = droit « Modifier » actuel. L'intégration exige en plus « Ajouter » (création) ou « Modifier » (rattachement) sur Membres. **Limite** : ces trois droits fins sont appliqués dans l'application ; le serveur applique les droits `bapteme` et `membres` existants (voir N7).

## Serveur
`api/baptemes.php` (`list`, `count`, `save`, `import`, `delete`) : session utilisateur, droits `bapteme`, église imposée par la session, validation, 1 dossier max par membre, référence définitive, audit applicatif + déclencheur. Aucune écriture dans `members`. Reprise des dossiers déjà saisis : onglet « Serveur » (vérification à blanc, puis envoi ; idempotent ; copie seulement).
Migration `13_bapteme_dossier` (PostgreSQL testée ; MySQL écrite, **jamais exécutée**). Annulation : `13_bapteme_dossier.down.*`.

## Tests
`tests/server/bapteme_serveur.test.js` (39), `tests/browser/bapteme_flux.test.js` (58), `tests/browser/bapteme_serveur.test.js` (18), `tests/tools/test_migration13.sh` (12).
