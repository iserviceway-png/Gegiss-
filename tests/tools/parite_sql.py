#!/usr/bin/env python3
"""Compare tables et colonnes de gegiss_full PostgreSQL / MySQL (contrôle statique, n'exécute rien). Usage : python3 tests/tools/parite_sql.py"""
import re,os,sys
R=os.path.join(os.path.dirname(__file__),'..','..','database')
def parse(p):
    s=open(p,encoding='utf-8').read();T={}
    for m in re.finditer(r'CREATE TABLE(?: IF NOT EXISTS)?\s+[`"]?(\w+)[`"]?\s*\((.*?)\n\)\s*[^;]*;',s,re.S|re.I):
        c=set()
        for l in m.group(2).split('\n'):
            mm=re.match(r'\s*[`"]?(\w+)[`"]?\s+\w',l)
            if mm and mm.group(1).upper() not in('PRIMARY','UNIQUE','FOREIGN','CONSTRAINT','CHECK','KEY','INDEX'):c.add(mm.group(1).lower())
        T[m.group(1).lower()]=c
    return T
pg=parse(f'{R}/postgres/gegiss_full.postgres.sql');my=parse(f'{R}/mysql/gegiss_full.mysql.sql')
d={t:sorted(pg[t]^my[t]) for t in pg if t in my and pg[t]!=my[t]}
print('tables PostgreSQL:',len(pg),'MySQL:',len(my),'| seulement PG:',sorted(set(pg)-set(my)),'| seulement MySQL:',sorted(set(my)-set(pg)),'| colonnes divergentes:',d)
sys.exit(0 if len(pg)==len(my) and not d and set(pg)==set(my) else 1)
