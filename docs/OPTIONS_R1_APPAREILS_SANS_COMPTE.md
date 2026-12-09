# R1 — Appareils sans compte : options et conséquences hors ligne (aucun code modifié)
Date : 2026-11-12 · À vous de choisir ; je n'implémente rien avant.

## Constat de base (prouvé par les sondes S1–S8, `docs/preuves/sondes_relay_R1_R2_20261112.txt`)
Tant que l'authentification est **une clé commune**, le serveur ne sait pas *qui* écrit. Il est donc impossible de garantir qu'une église ne lit/modifie/supprime pas les éléments d'une autre : même les messages légitimes (chat, courrier) peuvent être lus ou falsifiés par tout détenteur de la clé (S5, S6). Supprimer seulement `bk` ou `del` ne suffit pas (la falsification par écrasement et la lecture inter-églises restent possibles) → **R1 ne peut pas être déclaré résolu avec une clé commune.** Il faut une identité.

## Ce que transporte le relais
Messagerie (chat, groupes), courrier circuit (`cw:*`), correspondances, annonces, appels, présence, etc. (≈ 40 familles). Les clés `a`/`b` désignent des églises (ou `fed:…` pour les structures fédérales) ; un message va de l'église A à l'église B.

## Options
**Option 1 — Session utilisateur serveur obligatoire (recommandée pour la production)**
- Chaque appel au relais porte la session du compte serveur (`X-User-Token`, 8 h) ; l'église vient du compte, jamais du navigateur.
- Lecture : éléments dont `a` ou `b` = mon église. Écriture/remplacement/suppression : seulement sur les éléments dont `owner_church_id` = mon église. Les sauvegardes `bk` quittent le relais.
- Les éléments `fed:…` s'authentifient avec les jetons de responsables fédéraux existants (`fed_auth`).
- La production impose déjà des comptes serveur (`serverRequired:true`) : aucun utilisateur de production n'est « sans compte ».
- **Hors ligne** : le travail local continue (tous les modules sont dans le navigateur) ; les changements sont estampillés et partent à la reconnexion, comme aujourd'hui. Il faut être **en ligne pour se connecter** et se **reconnecter après 8 h** pour reprendre la synchronisation ; un appareil resté hors ligne plusieurs jours synchronise après reconnexion (rien n'est perdu). Les appareils non reliés à un compte serveur **ne synchronisent plus** (messagerie/courrier inter-églises indisponibles) jusqu'à création de leur compte.
- Il faut un petit ajout côté client (envoi de la session avec chaque appel du relais).

**Option 2 — Jeton d'appareil par église (enrôlement approuvé)**
- Un administrateur de l'église enrôle l'appareil (jeton long, lié à l'église, révocable, stocké hors du code) ; le relais applique le même cloisonnement par église.
- **Hors ligne** : fonctionne des semaines sans reconnexion de session ; utile pour les sites à connexion rare.
- Limites : identifie l'**église/l'appareil**, pas la personne ; un appareil volé donne accès à son église jusqu'à révocation ; plus de développement (écran d'enrôlement, table de jetons, révocation) et de procédure.

**Option 3 — Combinaison 1 + 2** : session utilisateur par défaut ; jeton d'appareil seulement pour les sites hors ligne prolongés. Plus complet, plus long à tester.

**Option 4 (écartée) — garder la clé commune en désactivant seulement les opérations dangereuses** : n'empêche ni la lecture inter-églises ni la falsification des messages (S5/S6) → R1 resterait exploitable.

## Environnement local / développement
Si aucune option ne s'applique à un poste (mode local sans compte serveur) : relais **désactivé par défaut** (réponse 403) ; réactivation uniquement par réglage explicite `RELAY_LEGACY=1` réservé à un réseau privé de test, avec avertissement ; il est alors **déclaré vulnérable** dans le registre.

## Données existantes
Colonne `owner_church_id` ajoutée **nullable** (migration additive + `.down`). Les lignes existantes sont conservées ; l'église propriétaire est déduite du nom d'église `a` quand elle correspond exactement à une église connue, sinon laissée vide (alors **lecture seule** pour les comptes d'église ; seul le Super Administrateur peut les rattacher). Aucune suppression.

## Ce que je recommande
**Option 1 pour l'Étape 2** (la production exige déjà des comptes), relais désactivé par défaut hors mode serveur, et l'Option 2 **étudiée à part** si des sites ont besoin de longues périodes hors ligne. R1 sera marqué « corrigé » **uniquement pour les accès via compte** ; tout poste restant en `RELAY_LEGACY=1` restera « ouvert/vulnérable » dans le registre.

## Question
Quelle option retenez-vous (1, 2 ou 3) ? Souhaitez-vous que je commence dès maintenant la partie **sauvegarde/restauration chiffrée (R2)**, qui ne dépend pas de ce choix ?
