# GEGISS V1.74 — Finance : recettes, répartition Église / Fédération, transferts

## Fonctionnalités ajoutées
- Récapitulatif global des recettes collectées (dîmes / offrandes / autres × USD, CDF, EUR) avant toute répartition.
- Conversion en USD avec les taux du module Budget (`gegConv`) ; montants d'origine jamais modifiés.
- Répartition : 100 % des dîmes + 50 % des offrandes → Fédération ; autres recettes inchangées.
- Sorties : champ obligatoire « Destination des fonds » (Fédération / Autre dépense). Fédération : identification automatique, totaux, reste dû, montant proposé, plafonds (dû et solde disponible).
- Suivi des transferts : En attente / Validée / Transférée / Rejetée / Annulée, historique, annulation motivée, anti-doublon, protection contre suppression.
- 12 indicateurs et filtres de période (jour, semaine, mois, trimestre, année, personnalisée).

## Fichiers modifiés
- `public_html/index.html` (bloc V1.74 + `window.gegConv`)
- `tests/browser/finance_federation.test.js` (nouveau), `tests/run_tests.sh`

## Tables / colonnes
Aucune nouvelle table ni colonne SQL, aucune migration. Champs ajoutés sur les sorties locales : destFonds, fedNom, typeRec, modePay, refTrans, usd, taux, ts.

## Mécanismes réutilisés
Circuit des sorties, déduction `accountBal` / `so(id,'pay')` (inchangée, une seule fois), conversion Budget, `log()`, verrou financier.

## Garanties
Les statistiques ne déduisent jamais de caisse ; la part de 50 % de l'Église reste en trésorerie.

## Tests
`finance_federation.test.js` : 54/54 (tests A–K). Suite complète exécutée : verte. MySQL non exécuté.
