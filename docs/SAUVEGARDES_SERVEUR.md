# Sauvegardes serveur chiffrées et relais authentifié (V1.67, Étape 2)

> Statut : **écrit, exécuté et testé en environnement de test (PostgreSQL)**. Non validé en production, non exécuté sous MySQL, non validé derrière Nginx/PHP-FPM réels.

## 1. Relais (R1)
- Identité = session du compte (`X-User-Token` église/super, `X-Fed-Token` fédération). Sans session : 401 « Session de compte requise ». L'ancienne clé partagée `RELAY_KEY` n'est plus acceptée nulle part (pas de repli).
- L'église propriétaire d'un message est **déduite du compte, côté serveur** ; elle ne peut pas être choisie par la requête. Lecture, écriture, remplacement, suppression et synchronisation sont tous filtrés par cette appartenance.
- Messages inter-églises : l'expéditeur doit être le compte authentifié ; le destinataire est résolu uniquement si le nom d'église est unique (sinon non résolu, jamais deviné).
- Lignes historiques (sans propriétaire) : non déduites du nom de l'église ; conservées, « en attente », invisibles aux comptes d'église/fédération, non modifiables ; seul le Super Administrateur les liste et les adopte (journalisé). Aucune ligne n'est supprimée.
- Appareils sans compte serveur : ne synchronisent pas (volontaire). Option 2 (jeton d'appareil par église) : à étudier à part, non développée.

## 2. Sauvegardes (R2)
- Table `server_backups` (migration 12) ; fichiers hors web dans `SERVER_BACKUP_DIR` ; format `GBK1 | nonce(12) | tag(16) | chiffré` — AES-256-GCM, clé dérivée (HKDF) de `BACKUP_ENC_KEY` ; données authentifiées (AAD) : version, id, église, type, auteur, horodatage ; SHA-256 enregistré ; vérification immédiate après création.
- Types : `client` (instantané navigateur nettoyé), `securite` (état avant restauration), `serveur` (membres, état du QR, demandes, messages ; jamais comptes/codes).
- Nettoyage de l'instantané navigateur : comptes, fiches membres, clé QR, codes/empreintes, jetons retirés.
- API `api/sauvegardes.php` : `list`, `create`, `verify`, `restore_check`, `restore_apply`, `trash`, `untrash`. Droits `sauvegarde.view/add/edit/delete` ; une église ne voit/restaure jamais celles d'une autre ; la « corbeille » ne change qu'un statut (le fichier est conservé).
- Restauration : (1) `restore_check` = vérification à blanc, aucune écriture, billet signé 10 min lié à l'utilisateur, la sauvegarde et l'église ; (2) `restore_apply` : sauvegarde de sécurité automatique, puis application transactionnelle (tout ou rien) ; instantané navigateur : exige une sauvegarde `securite` de l'utilisateur créée après la vérification.
- Jamais écrasés : comptes, droits/rôles, sessions, mots de passe, codes personnels. **La restauration n'efface jamais** : elle remet des valeurs et ajoute ce qui manque.

## 3. Retour arrière (rollback)
1. Chaque restauration crée une sauvegarde `securite` (identifiant renvoyé). 2. Pour revenir : `restore_check` puis `restore_apply` sur cette sauvegarde. 3. Limite : les enregistrements **créés** par la restauration ne sont pas supprimés (règle « jamais de suppression »). 4. Restauration complète de la base : `security/scripts/restore-db.sh` (transaction unique, sauvegarde `gegiss-securite-*` automatique, .sha256 obligatoire).

## 4. Perte de la clé BACKUP_ENC_KEY
Les sauvegardes serveur existantes deviennent illisibles ; l'application continue de fonctionner. Restaurer la clé depuis la copie hors serveur. Si aucune copie : produire de nouvelles sauvegardes avec une nouvelle clé (les anciennes fichiers sont conservés, jamais supprimés automatiquement).

## 5. Limites connues
Voir `docs/REGISTRE_ANOMALIES.md` (sections R1/R2 et nouveaux constats).

## 6. V1.68 — compléments
- **R3** : un identifiant déjà pris (par une autre église, une ligne en attente ou un concurrent simultané) est refusé avec la même réponse « identifiant indisponible » ; aucune écriture, aucune erreur serveur ; plus de 20 refus/heure depuis une même adresse : suspension temporaire (429) et journal `relay_id_conflict`.
- **R4** : le serveur répond `accepted` ; le client ne marque « envoyé » que ces éléments.
- **R5** : écran « En attente » (Super Administrateur) ; `relay.php?a=held` (liste, propositions non automatiques) et `a=adopt` (par lot, `force` si l'église choisie n'est pas partie prenante) ; ces lignes n'apparaissent plus dans la synchronisation du Super et ne peuvent pas être réécrites avant rattachement.
- **B4** : en mode serveur, un fichier de sauvegarde ne peut qu'être **fusionné** ; comptes, droits, codes personnels, clés et fiches d'une autre église ne sont jamais importés ; garde-fou anti-suppression de masse sur les fiches membres (≥ 5 fiches et ≥ 30 % retirées d'un coup : rien n'est supprimé, la liste du serveur est rétablie). La restauration serveur (deux temps) reste le seul chemin qui remplace des données de l'église, jamais les comptes ni les membres.
- **MySQL** : voir `docs/MYSQL_AUDIT_V1.68.md` (non exécuté).
