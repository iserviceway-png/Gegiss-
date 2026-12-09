# Audit de sécurité GEGISS — 08/12/2026

## Failles / risques trouvés dans le zip « HONOR » (et traitement)
| # | Gravité | Constat | Traitement |
|---|---|---|---|
| 1 | CRITIQUE | `.env` réel dans l'archive (secrets) | Retiré. **À faire par vous : changer TOUS les secrets** (voir plus bas) |
| 2 | CRITIQUE | `config/hash.php` contenait un mot de passe en clair | Retiré. Utiliser `security/scripts/reset-password.php` |
| 3 | HAUTE | `config/turn.ini` avec secret TURN | Remplacé par `turn.ini.example` ; ignoré par `.gitignore` |
| 4 | HAUTE | `public_html/index.zip` (copie du code) téléchargeable | Retiré |
| 5 | MOYENNE | `docs/preuves` (12 Mo), `tests/`, `tools/` dans l'arbre de déploiement | Retirés de ce zip (originaux intacts dans l'ancien zip) |
| 6 | MOYENNE | Le superadmin échappait au verrouillage anti-force-brute | Limitation de débit appliquée + liste blanche d'IP optionnelle (`SUPERADMIN_IPS`) |
| 7 | MOYENNE | Un admin pouvait supprimer sans autorisation du superadmin | Suppression = superadmin, ou admin porteur d'un **ordre** (durée/usages limités, journalisé) |
| 8 | MOYENNE | CSP avec `unsafe-inline` / `unsafe-eval` ; CDN sans SRI | **Corrigé en grande partie** (lots 1–3, voir `LOTS_CSP_CHECKLIST.md`) : plus de `<script>` inline (118 blocs extraits), empreintes SHA-384 sur face-api, police locale. **Reste** : attributs `on…=` / `style=` (Lot 4) et `unsafe-eval` (à retirer si le rapport n'en montre pas le besoin) |
| 9 | BASSE | HSTS sans `includeSubDomains` | Corrigé (bootstrap.php + .htaccess) |

## Points déjà solides (vérifiés à la lecture du code)
Argon2id ; requêtes paramétrées (`g_query`) ; authentification par jeton (Bearer API_TOKEN + X-User-Token, pas de cookie de session → CSRF non applicable) ; limites de débit ; journal de sécurité ; en-têtes de sécurité ; HTTPS forcé ; HMAC et idempotence des paiements ; téléversements en liste blanche et plafonnés ; réinitialisation par mot de passe temporaire à changer ; CORS restreint.

## Droits
Superadmin : tous les droits, sans exception (ajout/modification/suppression). Admin : suppression d'un membre, d'une finance, d'une trésorerie, d'un baptême ou d'une donnée **uniquement sur ordre** (`api/ordres.php`, bouton « 🛡️ Ordres » côté superadmin).

## Ce que vous devez faire vous-même (je ne peux pas le faire à votre place)
1. **Révoquer/remplacer** : mot de passe BDD (Supabase/MySQL), `API_TOKEN`, `FED_TOKEN_SECRET`, `BACKUP_ENC_KEY`, clés `MOMO_*`, secret TURN, et le mot de passe qui était dans `hash.php`. Générer : `php security/scripts/generer-secrets.php`.
2. Copier `.env.production.example` en `.env` (chmod 600), puis `php security/scripts/verifier-env.php`.
3. Lancer `bash security/scripts/scan-secrets.sh` dans votre dépôt Git (l'historique n'était pas dans le zip : **non analysé**). Si un secret y apparaît, il est compromis même après suppression du fichier.
4. Exécuter `database/*/39_ordres_suppression.*.sql` (la table se crée aussi automatiquement).
5. Mettre à jour les dépendances/CDN (non vérifiable hors ligne) ; envisager d'héberger les bibliothèques en local.

## Tests réalisés
Ordres de suppression : 12/12 OK ; PHP lint : 0 erreur ; affichage téléphone 360 px / tablette 820 px / PC 1366 px : aucun débordement horizontal, aucune erreur JS. Non testé : Windows réel, Supabase/MySQL réels, TURN réel, ordres via l'interface graphique connectée.
