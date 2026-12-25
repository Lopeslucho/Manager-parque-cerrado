# ritmo de carrera por equipo contra la mediana de la parrilla en la misma vuelta (sin vueltas lentas): juego contra real 2026
import pickle,json,statistics as st,collections,sys
def team_pace(D,skip=()):
    # D: cod -> lista de tiempos por vuelta
    n=max(len(v) for v in D.values()); g=collections.defaultdict(list); base={}
    for l in range(3,n):
        v=[x[l] for x in D.values() if len(x)>l and x[l]]
        if len(v)<10 or l+1 in skip: continue
        m=st.median(v); base[l]=m
    if not base: return {}
    ok=st.median(base.values())*1.06
    for c,x in D.items():
        for l,m in base.items():
            if m<ok and len(x)>l and x[l] and x[l]<m*1.05: g[c].append((x[l]/m-1)*100)
    return {c:st.median(v) for c,v in g.items() if len(v)>15}
T={}
S=collections.defaultdict(list)
for f in sys.argv[1:]:
    for r in map(json.loads,open(f)):
        p=team_pace({c:d['t'] for c,d in r['D'].items()},r['fl']); b={}
        for c,d in r['D'].items():
            T[c]=d['team']
            if c in p: b[d['team']]=min(b.get(d['team'],9),p[c])
        m=min(b.values())
        for t,v in b.items(): S[t].append(v-m)
R=collections.defaultdict(list)
for r in pickle.load(open('pr/real.pkl','rb')):
    if r['y']!=2026: continue
    D={c:[x if isinstance(x,(int,float)) and x==x else None for x in d['time']] for c,d in r['D'].items()}; p=team_pace(D); b={}
    for c,v in p.items():
        if c in T: b[T[c]]=min(b.get(T[c],9),v)
    if len(b)<8: continue
    m=min(b.values())
    for t,v in b.items(): R[t].append(v-m)
print('equipo: ritmo de carrera contra el mejor, % (juego / real 2026)')
for t in sorted(R,key=lambda t:st.median(R[t])): print(f"{t:12} {st.median(S[t]):.2f} / {st.median(R[t]):.2f}   n {len(R[t])}")
