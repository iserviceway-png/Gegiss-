#!/usr/bin/env python3
"""Audit STATIQUE de compatibilité MySQL/MariaDB (V1.68, étape 3).
AUCUN serveur MySQL n'est exécuté : ce script lit les fichiers et signale les constructions PostgreSQL ou MySQL à risque.
Résultat 0 anomalie ≠ validation MySQL : seule une exécution réelle (tests/mysql/) valide.
"""
import re, sys, glob, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
bad = []; info = []
def A(f, n, msg): bad.append(f"{os.path.relpath(f, ROOT)}:{n}: {msg}")
def strip_comments(s):
    s = re.sub(r'/\*.*?\*/', lambda m: '\n' * m.group(0).count('\n'), s, flags=re.S)
    return '\n'.join(re.sub(r"(^|\s)--.*$", '', l) for l in s.split('\n'))

# ---------- 1. fichiers SQL MySQL ----------
PG_ONLY = [
 (r'\bILIKE\b', 'ILIKE inexistant sous MySQL (utiliser LIKE avec collation _ci)'),
 (r'::\s*[a-z]+', 'cast PostgreSQL « :: »'),
 (r'\bON\s+CONFLICT\b', 'ON CONFLICT inexistant (INSERT IGNORE / ON DUPLICATE KEY UPDATE)'),
 (r'\bRETURNING\b', 'RETURNING inexistant sous MySQL 8'),
 (r'\bJSONB\b', 'JSONB inexistant (JSON)'),
 (r'\bSERIAL\b|\bBIGSERIAL\b|GENERATED\s+(ALWAYS|BY DEFAULT)\s+AS\s+IDENTITY', 'identité PostgreSQL (AUTO_INCREMENT sous MySQL)'),
 (r'\bCREATE\s+POLICY\b|ROW\s+LEVEL\s+SECURITY', 'RLS inexistant sous MySQL'),
 (r'\bCOMMENT\s+ON\b', 'COMMENT ON inexistant (COMMENT=…)'),
 (r'COLLATE\s+"C"', 'collation PostgreSQL "C"'),
 (r'\bCREATE\s+(UNIQUE\s+)?INDEX\s+IF\s+NOT\s+EXISTS\b', 'CREATE INDEX IF NOT EXISTS non supporté par MySQL'),
 (r'\bDROP\s+INDEX\s+IF\s+EXISTS\b', 'DROP INDEX IF EXISTS non supporté par MySQL (MariaDB seulement)'),
 (r'\bADD\s+(COLUMN|CONSTRAINT)\s+IF\s+NOT\s+EXISTS\b', 'ADD … IF NOT EXISTS : MariaDB seulement, pas MySQL 8'),
 (r'\bDROP\s+(COLUMN|CONSTRAINT)\s+IF\s+EXISTS\b', 'DROP … IF EXISTS : MariaDB seulement'),
 (r'\bCASCADE\s*;', 'DROP … CASCADE absent sous MySQL'),
 (r'\bBOOLEAN\b(?!.*TINYINT)', 'BOOLEAN : accepté (alias TINYINT(1)) mais préférer TINYINT(1) explicite'),
 (r'\bTIMESTAMPTZ\b|\bTIMESTAMP\s+WITH', 'TIMESTAMPTZ PostgreSQL'),
 (r'\bTEXT\[\]|\bARRAY\b', 'tableaux PostgreSQL'),
 (r'\bnow\(\)\s*\+\s*interval|\binterval\s+\'', 'INTERVAL PostgreSQL (DATE_ADD … INTERVAL n UNIT)'),
 (r'\bCHECK\s*\(', None),  # info seulement
]
sqlfiles = sorted(glob.glob(os.path.join(ROOT, 'database/mysql/*.sql')))
for f in sqlfiles:
    base = os.path.basename(f)
    raw = open(f, encoding='utf-8').read()
    txt = strip_comments(raw)
    lines = txt.split('\n')
    for pat, msg in PG_ONLY:
        for m in re.finditer(pat, txt, flags=re.I):
            n = txt.count('\n', 0, m.start()) + 1
            if msg is None: info.append(f"{base}:{n}: CHECK (MySQL ≥ 8.0.16 requis, ignoré avant)"); continue
            if 'BOOLEAN' in pat and 'gegiss_full' in base: continue
            A(f, n, msg)
    # concaténation || (hors littéraux de chaîne)
    for n, l in enumerate(lines, 1):
        l2 = re.sub(r"'(?:[^']|'')*'", "''", l)
        if '||' in l2: A(f, n, "opérateur « || » (concaténation PostgreSQL) : CONCAT() sous MySQL (|| = OU logique)")
    if base.endswith('.down.mysql.sql') or 'gegiss_full' in base: continue
    # CREATE TABLE : moteur, jeu de caractères
    for m in re.finditer(r'CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?`?(\w+)`?\s*\((.*?)\)\s*(ENGINE[^;]*);', txt, flags=re.S | re.I):
        tail = m.group(3)
        n = txt.count('\n', 0, m.start()) + 1
        if not re.search(r'ENGINE\s*=\s*InnoDB', tail, re.I): A(f, n, f"table {m.group(1)} : ENGINE=InnoDB manquant (transactions/FK)")
        if not re.search(r'utf8mb4', tail, re.I): A(f, n, f"table {m.group(1)} : utf8mb4 manquant")
    for m in re.finditer(r'CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?`?(\w+)`?\s*\(', txt, flags=re.I):
        end = txt.find(';', m.end())
        if not re.search(r'ENGINE\s*=\s*InnoDB', txt[m.end():end], re.I):
            A(f, txt.count('\n', 0, m.start()) + 1, f"table {m.group(1)} : ENGINE=InnoDB absent")
    # booléens : colonnes is_/has_/…_active/… doivent être TINYINT(1)
    for n, l in enumerate(lines, 1):
        m = re.match(r'\s*`(\w+)`\s+(TINYINT\b(?!\s*\(1\))|SMALLINT|BIT|BOOL\b|BOOLEAN)', l, re.I)
        if m and re.match(r'(is_|has_|can_|est_|actif|active|enabled|verified|locked|read|lu|valid)', m.group(1), re.I):
            A(f, n, f"colonne booléenne {m.group(1)} : TINYINT(1) attendu")
    # TEXT/BLOB/JSON avec DEFAULT littéral
    for n, l in enumerate(lines, 1):
        if re.search(r'\b(TEXT|MEDIUMTEXT|LONGTEXT|BLOB|JSON)\b[^,]*\bDEFAULT\s+[\'0-9]', l, re.I): A(f, n, "DEFAULT littéral sur TEXT/BLOB/JSON (interdit avant MySQL 8.0.13)")
    # identité sans AUTO_INCREMENT : clé « id BIGINT NOT NULL » sans AUTO_INCREMENT dans une table dotée d'une PK sur id seule
    # (contrôlé par la parité de schéma ci-dessous)
    # ALTER … ADD COLUMN sans garde d'idempotence : information seulement
    if re.search(r'ALTER\s+TABLE[^;]*ADD\s+COLUMN', txt, re.I) and not re.search(r'information_schema|PROCEDURE', txt, re.I):
        info.append(f"{base}: ALTER … ADD COLUMN non idempotent (à n'exécuter qu'UNE fois ; vérifier information_schema avant)")

# ---------- 2. parité de schéma PostgreSQL ↔ MySQL (tables et colonnes) ----------
def tables(path, quote):
    out = {}
    txt = strip_comments(open(path, encoding='utf-8').read())
    for m in re.finditer(r'CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"]?(\w+)[`"]?\s*\(', txt, flags=re.I):
        depth = 1; i = m.end(); start = i
        while depth and i < len(txt):
            c = txt[i]; depth += (c == '('); depth -= (c == ')'); i += 1
        body = txt[start:i - 1]
        cols = set()
        d = 0; cur = ''
        parts = []
        for c in body:
            if c == '(': d += 1
            if c == ')': d -= 1
            if c == ',' and d == 0: parts.append(cur); cur = ''
            else: cur += c
        parts.append(cur)
        for p in parts:
            p = p.strip()
            mm = re.match(r'[`"](\w+)[`"]\s+\w+', p)
            if mm and not re.match(r'(PRIMARY|UNIQUE|KEY|CONSTRAINT|INDEX|FOREIGN|CHECK)\b', p, re.I): cols.add(mm.group(1))
        out[m.group(1)] = cols
    for m in re.finditer(r'ALTER\s+TABLE\s+(?:ONLY\s+)?[`"]?(\w+)[`"]?\s+(.*?);', txt, flags=re.S | re.I):
        t = m.group(1)
        for c in re.finditer(r'ADD\s+COLUMN\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"]?(\w+)[`"]?', m.group(2), re.I): out.setdefault(t, set()).add(c.group(1))
    for m in re.finditer(r"CALL\s+g\d+_col\(\s*'(\w+)'\s*,\s*'(\w+)'", txt, re.I): out.setdefault(m.group(1), set()).add(m.group(2))
    return out
EXPECTED_DIFF = {('courrier_missions', 'active_key'): "colonne générée MySQL qui remplace l'index unique PARTIEL de PostgreSQL (écart voulu)"}
pg = {}; my = {}
for f in sorted(glob.glob(os.path.join(ROOT, 'database/postgres/[0-9]*.postgres.sql'))):
    if '.down.' in f: continue
    for t, c in tables(f, '"').items(): pg.setdefault(t, set()).update(c)
for f in sorted(glob.glob(os.path.join(ROOT, 'database/mysql/[0-9]*.mysql.sql'))):
    if '.down.' in f: continue
    for t, c in tables(f, '`').items(): my.setdefault(t, set()).update(c)
for t in sorted(set(pg) - set(my)): bad.append(f"parité : table PostgreSQL « {t} » absente du schéma MySQL")
for t in sorted(set(my) - set(pg)): bad.append(f"parité : table MySQL « {t} » absente du schéma PostgreSQL")
for t in sorted(set(pg) & set(my)):
    for c in sorted(pg[t] - my[t]): bad.append(f"parité : colonne {t}.{c} présente sous PostgreSQL, absente sous MySQL")
    for c in sorted(my[t] - pg[t]):
        if (t, c) in EXPECTED_DIFF: info.append(f'écart voulu {t}.{c} : ' + EXPECTED_DIFF[(t, c)]); continue
        bad.append(f"parité : colonne {t}.{c} présente sous MySQL, absente sous PostgreSQL")
info.append(f"parité : {len(pg)} tables PostgreSQL, {len(my)} tables MySQL")

# ---------- 3. PHP : SQL non portable ----------
php = [f for f in glob.glob(os.path.join(ROOT, 'public_html/**/*.php'), recursive=True) + glob.glob(os.path.join(ROOT, 'config/*.php'))]
PHP_PAT = [
 (r"\bILIKE\b", 'ILIKE (utiliser g_is_pg ? ILIKE : LIKE)'),
 (r"::(?:text|int|bigint|jsonb|json|date|timestamp|varchar|bool)\b", 'cast PostgreSQL'),
 (r"\bON\s+CONFLICT\b", 'ON CONFLICT'),
 (r"\bRETURNING\b", 'RETURNING'),
 (r"\bstring_agg\b|\bdate_trunc\b|\bgenerate_series\b|\bFILTER\s*\(\s*WHERE", 'fonction PostgreSQL'),
 (r"->>|#>>|\s@>\s", 'opérateur JSON PostgreSQL'),
 (r"\bcurrent_setting\b|\bpg_[a-z_]+\(", 'fonction système PostgreSQL'),
 (r"\bnow\(\)\s*[-+]\s*interval|\binterval\s+'", 'INTERVAL PostgreSQL'),
 (r"\bANY\s*\(\s*\?|\bARRAY\[", 'tableau PostgreSQL'),
]
for f in sorted(php):
    src = open(f, encoding='utf-8').read()
    # ne garder que les littéraux de chaîne SQL probables
    for m in re.finditer(r"'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\"", src):
        s = m.group(1) if m.group(1) is not None else m.group(2)
        if not re.search(r'\b(SELECT|INSERT|UPDATE|DELETE|FROM|WHERE)\b', s): continue
        n = src.count('\n', 0, m.start()) + 1
        line = src.split('\n')[n - 1]
        garde = 'g_is_pg' in line or 'g_is_pg' in '\n'.join(src.split('\n')[max(0, n - 3):n])
        for pat, msg in PHP_PAT:
            if re.search(pat, s, re.I) and not garde: A(f, n, msg + ' (non gardé par g_is_pg)')
        s2 = re.sub(r"'(?:[^']|'')*'", "''", s)
        if '||' in s2 and not garde and re.search(r'\b(SELECT|UPDATE|INSERT|WHERE)\b', s): A(f, n, "« || » en SQL : CONCAT() sous MySQL")
        # ONLY_FULL_GROUP_BY : liste (à examiner) des requêtes GROUP BY
        if re.search(r'\bGROUP\s+BY\b', s, re.I): info.append(f"{os.path.relpath(f, ROOT)}:{n}: GROUP BY à relire (ONLY_FULL_GROUP_BY) → {s[:110].strip()}")
        # booléens littéraux
        if re.search(r"=\s*(true|false)\b|\bIS\s+(TRUE|FALSE)\b", s, re.I) and not garde: A(f, n, 'booléen littéral TRUE/FALSE (acceptable MySQL mais comparer à 1/0 pour la portabilité)')
        # LIMIT/OFFSET liés par paramètre avec EMULATE_PREPARES=false : OK si PARAM_INT ; on signale « LIMIT ? »
        if re.search(r'\bLIMIT\s+\?', s, re.I): info.append(f"{os.path.relpath(f, ROOT)}:{n}: LIMIT ? (vérifier le type entier lié sous MySQL)")
# ---------- 4. connexion ----------
dbp = open(os.path.join(ROOT, 'config/db.php'), encoding='utf-8').read()
if 'ATTR_EMULATE_PREPARES   => false' not in dbp and 'ATTR_EMULATE_PREPARES => false' not in dbp: bad.append('config/db.php : EMULATE_PREPARES=false attendu')
if 'ERRMODE_EXCEPTION' not in dbp: bad.append('config/db.php : ERRMODE_EXCEPTION attendu')
if not re.search(r'utf8mb4', dbp): bad.append('config/db.php : charset utf8mb4 attendu pour MySQL')
if not re.search(r"sql_mode|STRICT_TRANS_TABLES|ONLY_FULL_GROUP_BY", dbp): info.append("config/db.php : le mode SQL (STRICT/ONLY_FULL_GROUP_BY) n'est pas imposé à la connexion → à fixer (voir recommandation)")
print('\n'.join('INFO  ' + i for i in sorted(set(info))))
print('\n'.join('ANOMALIE  ' + b for b in bad))
print(f"\n{len(bad)} anomalie(s) ; {len(set(info))} point(s) d'information")
sys.exit(1 if bad else 0)
