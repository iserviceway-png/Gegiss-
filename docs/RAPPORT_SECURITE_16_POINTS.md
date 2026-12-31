# GEGISS — Rapport des 16 points (30/12/2026)

Statut global : **À SURVEILLER avant mise en ligne**. Statut des paiements réels (Mobile Money) : **NON CONFORME tant que les opérateurs ne sont pas connectés et testés**. Aucune certification (ISO, PCI) n'est revendiquée.

## 1. Protections implémentées ET testées (en local, base PostgreSQL de test, données fictives)
| Point | Résultat |
|---|---|
| 1. Clés / mots de passe dans le code | Analyse de tous les fichiers texte : aucune clé ni mot de passe réel. Seuls des modèles `.env.*example` et des empreintes factices (égalisation du temps de connexion). Les secrets montrés sur vos photos d'écran restent à **changer** (voir section 2). |
| 2. Failles | Échappement ajouté (`index.html`, F-05). Erreurs 500 sur données de type inattendu → réponse claire 422 (gestionnaire central `config/bootstrap.php`). Suppression financière : droit du module + verrou exigés aussi pour un administrateur muni d'un ordre. Restauration d'un membre en doublon ne perd plus la fiche. |
| 3. Un utilisateur ne voit pas les données d'un autre | 12/12 : balayage de toutes les routes de lecture avec identifiant d'église falsifié, lecture/écriture/suppression/transfert ciblés sur l'autre église → refusés, données intactes. |
| 4. Formulaires vides / faux / trop longs | 5 580 requêtes (vides, null, mauvais types, 200 Ko, XSS, SQL, valeurs négatives ou hors limites) sur toutes les actions de l'API : 20 anomalies trouvées puis corrigées → 0 anomalie. |
| 5. Robots et abus | Existant conservé : blocage des outils d'attaque, limitation de connexion, 2FA, limites par IP. Ajouté : limite sur le compteur de visites. **CAPTCHA non ajouté** (nécessite un compte fournisseur). |
| 6. HTTPS | Redirection HTTPS + HSTS présentes (`.htaccess`, vérifiées par lecture ; non testées sur un vrai serveur Apache ici). Aucun lien `http://` mixte dans l'application. |
| 7. Confidentialité | `public_html/confidentialite.html` (à faire valider juridiquement). Lien sur l'écran de connexion. |
| 8. Tablette / téléphone / PC | Mesure automatique à 360, 768 et 1280 px sur 12 pages : aucun débordement horizontal, aucune erreur JavaScript, aucune ressource manquante. |
| 9. Lenteur | Images déjà optimisées (≤1600 px, ≤340 Ko). Ajouté : chargement différé de 57 images, cache long images/polices. Limite : `index.html` pèse 3,9 Mo (≈1,3 Mo compressé) ; le découper risquerait de casser l'ordre des scripts. |
| 10. Liens/boutons | Tous les fichiers référencés existent ; aucun bouton sans fonction détectée (analyse statique, pas un clic sur chaque bouton). |
| 11. Page 404 | `404.html`, `403.html`, `500.html`, `503.html` + `ErrorDocument` dans `.htaccess` (testé : pages servies ; redirection par Apache non testée ici). |
| 12. Google | Titre, description, Open Graph, données structurées, `sitemap.xml` (via `sitemap.php`, variable `PUBLIC_URL` recommandée), `robots.txt`. |
| 13. Bouton principal | « Se connecter » visible dès l'arrivée à 360, 768 et 1280 px. |
| 14. Suivi des visites | Bannière d'accord, compteur anonyme sans cookie ni IP (`api/visites.php`, migration 73). Testé : rien n'est compté avant « Accepter ». Limite : le serveur ne peut pas prouver le consentement ; seule l'accueil compte. |
| 15. Sauvegarde / retour arrière | Sauvegarde chiffrée + restauration testées (voir `ROLLBACK.md`). |
| 16. Tests + agents | Tests ci-dessus + **1 revue indépendante réelle** (un seul agent, lecture du code, pas d'attaque en direct) : 8 constats, 3 corrigés (liste blanche des pages de visites, restauration, droit de suppression financière) ; le nettoyage de formulaire ne s'exécute plus qu'après une action de l'utilisateur. |
Formulaires : le module `c028` vide le formulaire après chaque enregistrement réussi (testé : vidé après succès, conservé après échec, champs de recherche et cachés préservés).

## 2. Nécessite votre configuration (serveur / Render / Supabase)
- **Changer** : mot de passe de la base Supabase (`DB_PASS`), `API_TOKEN`, `FED_TOKEN_SECRET`, mots de passe administrateurs ; MFA sur GitHub, Render, Supabase, Brevo.
- Appliquer les migrations 71, 72, 73 sur une copie Supabase puis la production ; définir `TOTP_ENC_KEY` avant d'activer la 2FA.
- Vérifier que les rôles Supabase respectent l'isolation par église (`VERIFIER_RLS_LECTURE_SEULE.sql`) : non vérifiable ici.
- `PUBLIC_URL` (adresse du site) ; `TRUST_PROXY` correct derrière Render.
- WAF (Cloudflare/ModSecurity), antivirus serveur, SPF/DKIM/DMARC : fournis en configuration, non installés ni vérifiés ici.
- Tester une restauration sur votre propre Supabase.

## 3. Reste à faire / limites connues
- CSP stricte (`unsafe-inline` et `unsafe-eval` conservés pour ne pas casser l'application) ; jeton de session en `sessionStorage` (pas de cookie HttpOnly).
- Tableau de bord de sécurité réel et mode maintenance d'urgence : non réalisés (il faut d'abord enregistrer les événements de sécurité en base).
- Téléversements de fichiers non audités en profondeur ; pas d'antimalware installé.
- CAPTCHA, audit humain externe, test d'intrusion réel.
- Paiements Mobile Money : aucune connexion réelle testée.
