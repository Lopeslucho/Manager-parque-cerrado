"""Cuánto cambia la tabla de constructores de un año al otro: juego contra 2000-2025 reales. Uso: python3 tools/balance/year-jump.py salida-de-season-report.txt [...]"""
import json,re,sys
from statistics import mean
def stat(seqs,n):
    d=[];big=0;tot=0;t4=[];pts=[]
    for a,b in seqs:
        for t in a:
            if t in b: d.append(abs(a[t]-b[t])); tot+=1; big+=abs(a[t]-b[t])>=5
        t4.append(sum(1 for t in a if a[t]<=4 and b.get(t,99)<=4))
    print(n,'salto medio',round(mean(d),2),'>=5 lugares',round(100*big/tot,1),'%','siguen entre los 4',round(mean(t4),2))
h=json.load(open('src/core/data/json/history.json'))['seasons']; h={x['year']:{c['name']:i+1 for i,c in enumerate(x['constructorsTop10'])} for x in h}
al={'Kick Sauber':'S','Alfa Romeo':'S','Sauber':'S','BMW Sauber':'S','Alpine':'R','Renault':'R','Lotus F1':'R','AlphaTauri':'T','Toro Rosso':'T','RB':'T','Racing Bulls':'T','Force India':'F','Racing Point':'F','Aston Martin':'F','Spyker':'F','BAR':'M','Honda':'M','Brawn':'M','Mercedes':'M','Jaguar':'RB','Red Bull':'RB'}
g=lambda y:{al.get(k,k):v for k,v in h[y].items()}
for a,b in((2000,2025),(2010,2025)): stat([(g(y),g(y+1)) for y in range(a,b)],f'real {a}-{b}')
runs=[];cur=None
for f in sys.argv[1:]:
    for l in open(f):
        m=re.match(r'^(\d{4}) · ',l)
        if m:
            if m[1]=='2026': cur=[];runs.append(cur)
        if l.startswith('  equipos'): cur.append({x.split()[0]:i+1 for i,x in enumerate(l[9:].strip().split(' · '))})
stat([(r[i],r[i+1]) for r in runs for i in range(len(r)-1)],'juego')
for i in range(9): stat([(r[i],r[i+1]) for r in runs if len(r)>i+1],f'  {2026+i}-{2027+i}')
for y in (2008,2013,2016,2020,2021,2024): stat([(g(y),g(y+1))],f'  real {y}-{y+1}')
