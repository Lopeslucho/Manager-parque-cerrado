# pares.py a b: compara dos corridas con las mismas semillas, partida por partida (saltos de 5+ %, años de cada equipo último desde 2030)
import re,sys,statistics as st,collections
M='/tmp/claude-0/s/446207330628/scratchpad/motor/out/'
def rd(n):
    R=[]
    for f in (n+'.y1.txt',n+'.y2.txt'):
        for l in open(M+f):
            m=re.match(r'^(\d{4}) · ',l)
            if m: y=int(m[1]); (R.append({}) if y==2026 else None)
            if l.startswith('  equipos'): R[-1][y]=[x.split()[0] for x in l[9:].strip().split(' · ')]
    return R
def big(r): d=[abs(r[y].index(t)-r[y+1].index(t)) for y in r if y+1 in r for t in r[y] if t in r[y+1]]; return 100*sum(x>=5 for x in d)/len(d), st.mean(d)
for n in sys.argv[1:]:
    R=rd(n); b=[big(r)[0] for r in R]; h=[sum(r[y][-1]=='haas' for y in r if y>=2030) for r in R]; u=collections.Counter(r[y][-1] for r in R for y in r if y>=2030)
    print(n,len(R),'partidas · 5+ por partida',[round(x,1) for x in b],'media %.1f ± %.1f'%(st.mean(b),st.stdev(b)/len(b)**.5),'· salto medio %.2f'%st.mean(big(r)[1] for r in R),'· Haas último por partida',h,'· racha máx del mismo último',[max((sum(1 for _ in g) for k,g in __import__('itertools').groupby(r[y][-1] for y in sorted(r) if y>=2030)),default=0) for r in R],dict(u))
