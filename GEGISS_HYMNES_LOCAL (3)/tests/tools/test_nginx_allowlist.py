#!/usr/bin/env python3
"""Vérifie que CHAQUE point d'accès PHP public (public_html/api/*.php hors fichiers commençant par _) est autorisé par la liste blanche Nginx,
et que les fichiers PHP internes ne le sont pas. Test STATIQUE (pas de vrai Nginx) : il aurait détecté l'oubli de auth.php/users.php."""
import re, sys, glob, os
root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
api = sorted(os.path.basename(f)[:-4] for f in glob.glob(root + '/public_html/api/*.php') if not os.path.basename(f).startswith('_'))
bad = 0
for conf in ('env-templates/gegiss.nginx.conf', 'security/nginx/gegiss.conf'):
    t = open(os.path.join(root, conf), encoding='utf-8').read()
    m = re.search(r'location ~ \^/api/\(([^)]*)\)\\\.php\$', t)
    if not m: print('✗', conf, ': liste blanche introuvable'); bad += 1; continue
    allowed = set(m.group(1).split('|'))
    for e in api:
        ok = e in allowed
        print(('✓' if ok else '✗'), conf, '→ /api/%s.php %s' % (e, 'autorisé' if ok else 'BLOQUÉ (404)')); bad += (not ok)
    for extra in sorted(allowed - set(api)): print('✗', conf, ': entrée sans fichier :', extra); bad += 1
    for internal in ('_init', 'userauth', 'bootstrap'):
        if internal in allowed: print('✗', conf, ': fichier interne exposé :', internal); bad += 1
print('\n%d anomalie(s)' % bad); sys.exit(1 if bad else 0)
