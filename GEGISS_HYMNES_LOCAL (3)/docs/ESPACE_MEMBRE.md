# Espace membre autonome — Étape 1 (V1.66)

## Principe
En **mode serveur** (production : `serverRequired:true`), l'espace membre n'est plus vérifié par le navigateur : le serveur (`public_html/api/espace_membre.php`) authentifie le membre, signe les cartes QR et vérifie les scans. Hors mode serveur, l'espace membre et les cartes QR fonctionnent **exactement comme avant** (aucune fonctionnalité retirée).

## Ce qui change (mode serveur)
| Élément | Avant | Maintenant |
|---|---|---|
| Code personnel | 4 chiffres, empreinte faible dans la fiche du membre, vérifiée par le navigateur | **6 chiffres**, généré par le serveur, stocké haché (`member_access.pin_hash`), jamais dans la fiche, jamais renvoyé après sa remise |
| Verrouillage | côté navigateur (contournable) | côté serveur : 5 erreurs → 15 min par membre + limite par adresse IP |
| Session du membre | aucune (tout en local) | jeton signé distinct (`X-Member-Token`, 2 h), invalidé si le code change ; jamais accepté comme session du personnel (et inversement) |
| QR | clé de signature dans le navigateur | `GEG2|église|membre|version|signature` signé par le serveur ; version incrémentée à la régénération ; **inactif par défaut** (activation par un administrateur habilité) |
| Scan | calcul local | `a=scan` : droit `qrScan.view` (ou `qrCards.view`), église imposée, réponse minimale (identité seulement si valide), journalisé |
| Demandes au secrétariat | entrées locales | table `member_requests`, par église ; traitement par le personnel (`membres.edit`) |
| Finances du membre | calculées localement | **pas encore** : message explicite tant que le module Finances n'est pas migré (aucun chiffre inventé) |

## Droits (côté serveur)
- Générer un code : `membres.edit` ou `qrCards.edit` ou `qrActiv.edit`.
- Activer / désactiver / régénérer un QR : `qrActiv.edit` ou `qrCards.edit`.
- Scanner : `qrScan.view` ou `qrCards.view`. Voir la carte : `qrCards.view/edit`.
- Voir l'état des accès / les demandes : `membres.view` ; traiter une demande : `membres.edit`.
- Cloisonnement par église imposé par le compte ; le Super Administrateur garde l'accès à toutes les églises (avec `church_id` explicite).

## Base de données
Migration **11** (`database/{postgres,mysql}/11_espace_membre*.sql`, + `.down`) : deux tables **nouvelles** `member_access` et `member_requests` ; aucune table existante modifiée. PostgreSQL : testée (idempotente, RLS active). **MySQL : écrite, jamais exécutée** — ne pas l'appliquer en production sans sauvegarde vérifiée et autorisation.

## Limites connues (honnêtes)
- Le membre choisit son église dans une liste (id + nom) fournie par `a=churches` (protégée par le jeton d'application, limitée par IP) — voir registre Q2.
- L'ancien format de carte (`GEG1`) n'est plus accepté en mode serveur : les cartes doivent être réimprimées (le serveur les sert via `a=card`).
- L'expiration annuelle du QR de l'ancien module n'est pas reprise (à décider).
- Deux membres partageant un même téléphone dans une église : chacun est identifié par son code ; les échecs verrouillent les deux le temps de la période.
- Le jeton d'application (porte d'appareil) reste commun : risque H3 inchangé (Étape 4).
