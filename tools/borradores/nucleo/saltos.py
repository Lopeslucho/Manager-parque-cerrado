# saltos por año, sin el equipo del jugador, y brecha de auto (Q) por año: saltos.py nombre
import re,sys,collections,statistics as st
M='/tmp/claude-0/s/446207330628/scratchpad/motor/out/'
for n in sys.argv[1:]:
    runs=[]
    for f in(n+'.y1.txt',n+'.y2.txt'):
        y=None
        for l in open(M+f):
            m=re.match(r'^(\d{4}) · ',l)
            if m: y=int(m[1]); (runs.append({}) if y==2026 else None); runs[-1][y]={}
            if l.startswith('  brecha Q'): runs[-1][y]['q']=sorted(float(x.split()[1]) for x in l[11:].strip().split(' · '))
            if l.startswith('  equipos'): runs[-1][y]['e']=[(x.split()[0],int(x.split()[1])) for x in l[9:].strip().split(' · ')]
            if l.startswith('  jefe en'): runs[-1][y]['j']=l.split()[2]
    C=collections.Counter(); T=collections.Counter(); seed=[]
    for r in runs:
        k0=0
        for y in r:
            if y+1 not in r: continue
            a={t:k+1 for k,(t,p) in enumerate(r[y]['e'])}; b={t:k+1 for k,(t,p) in enumerate(r[y+1]['e'])}
            for t in a:
                if t in b and t not in(r[y].get('j'),r[y+1].get('j')): T[y+1]+=1; C[y+1]+=abs(a[t]-b[t])>=5; k0+=abs(a[t]-b[t])>=5
        seed.append(k0)
    big={2030,2035}; e=sum(v for y,v in C.items() if y not in big); et=sum(v for y,v in T.items() if y not in big); g=sum(C[y] for y in big); gt=sum(T[y] for y in big)
    print(f'{n}: total {100*(e+g)/(et+gt):.1f} % · reglas estables {100*e/et:.1f} % ({e}/{et}) · año de reglamento nuevo {100*g/gt:.1f} % ({g}/{gt}) · por semilla {seed} · por año',dict(sorted(C.items())))
    for ys in((2026,),(2027,2028,2029),(2030,),(2031,2032),(2033,2034),(2035,)):
        q=[r[y]['q'] for r in runs for y in ys if y in r]; print('   ',ys,[round(st.mean(a[i] for a in q),2) for i in range(1,11)])
    z=[r[y]['e'][-1][1]==0 for r in runs for y in r]; print('    último en cero',sum(z),'de',len(z))
