import re,sys
L=open(sys.argv[1],encoding='utf8').read()
m=re.search(r"\n=+ *Drivers'? ?'?(?:[Cc]hampionship)? ?[Ss]?t?andings?.*|\n=+ *Drivers.*[Cc]hampionship.*|\n=+ *Drivers' standings.*",L); s=L[m.start():]
k=re.search(r"\n==+ *(Teams|Rookie|Secondary|Junior|Women)",s); s=s[:k.start()] if k else s
rows=re.split(r'\n\|-[^\n]*',s)
for r in rows:
    cells=[c.strip().lstrip('|!').strip() for c in re.split(r'\n|\|\|',r) if c.strip()]
    cells=[re.sub(r'\{\{nowrap\|([^}]*)\}\}',r'\1',re.sub(r'^[^|<]*\|','',c)).strip() for c in cells]
    if len(cells)>8: print(cells[0],'|',cells[1],'|',' '.join(cells[2:-1])[:150],'|',cells[-1])
