# orden de grilla conservado entre los que terminan: real 2026 contra tanda
import json,sys
def met(F):
    b=a=pb=pa=0; w=0; pod=0
    for f in F:
        for i in range(min(6,len(f))):
            for j in range(i+1,min(10,len(f))):
                if f[i] and f[j]:
                    a+=1; b+=f[i]<f[j]
                    if i==0: pa+=1; pb+=f[i]<f[j]
        w+=f[0]==1; pod+=0<f[0]<=3
    n=len(F); return f"n {n} · orden conservado top6-top10 {b/a:.3f} · la pole le gana a los 2º-10º {pb/pa:.3f} · pole gana {w/n:.2f} · pole en podio {pod/n:.2f}"
d=json.load(open('/home/user/manager-parque-cerrado/src/core/data/json/calib2026.json')); R=[]
for r in d['races']:
    f=[0]*30
    for x in r['result']:
        if isinstance(x[2],int) and x[2]>0: f[x[2]-1]=x[3] if isinstance(x[3],int) else 0
    R.append(f)
print('real',met(R))
for n in sys.argv[1:]:
    print(n, met([json.loads(l)['fin'] for x in 'ab' for l in open(f'/tmp/claude-0/s/446207330628/scratchpad/motor/out/{n}.{x}.jsonl')]))
def pr(F):
    o=[]
    for i,j in ((0,1),(0,2),(0,3),(0,4),(0,5),(1,2),(1,3),(2,3),(3,4),(4,5),(6,7),(8,9),(10,11)):
        x=[f[i]<f[j] for f in F if f[i] and f[j]]; o.append(f"{i+1}-{j+1} {sum(x)/max(1,len(x)):.2f}")
    return ' '.join(o)
print('real',pr(R)); 
for n in sys.argv[1:]: print(n,pr([json.loads(l)['fin'] for x in 'ab' for l in open(f'/tmp/claude-0/s/446207330628/scratchpad/motor/out/{n}.{x}.jsonl')]))
