import json,sys,pickle,collections
import statistics as st
sys.path.insert(0,'.'); 
from yo import R
def conv(r):
    D={}
    for k,v in r['D'].items():
        d={}
        for i,l in enumerate(v['lap']):
            t=v['time'][i]; s=v['sesT'][i]
            if not isinstance(t,(int,float)) or t!=t or not isinstance(s,(int,float)) or s!=s: continue
            d[int(l)]=(s,t,v['pin'][i] not in(None,'None') or v['pout'][i] not in(None,'None'),v['status'][i] in('1','2',1,2,'12','21'))
        if d: D[k]=d
    return D
def h(D,k,H,C):
    N=max(max(d) for d in D.values())
    for n in range(4,N):
        S=sorted((D[i][n][0],i) for i in D if n in D[i] and n+1 in D[i]); 
        if len(S)<6: continue
        med=st.median([D[i][n+1][1] for _,i in S])
        for (ta,a),(tc,c) in zip(S,S[1:]):
            A,X=D[a][n+1],D[c][n+1]
            if D[a][n][2] or D[c][n][2] or A[2] or X[2] or not(A[3] and X[3]) or A[1]>med+4*k or X[1]>med+4*k: continue
            b=int((tc-ta)*10)
            if b<20: H[b]+=1; C[b]+=X[0]<A[0]
def show(nm,H,C,n): print(f'{nm:16s}{n:3d} '+' '.join(f'{H[b]/n:4.0f}' for b in range(16))+'\n'+' '*20+' '.join(f'{100*C[b]/H[b]:4.0f}' if H[b]>8 else '   -' for b in range(16)))
print(' '*20+' '.join(f'{b/10:4.1f}' for b in range(16)))
names={'Las':'las-vegas','Italian':'monza','Azerbaijan':'baku','Belgian':'spa','Chinese':'shanghai','Hungarian':'hungaroring','Mexico':'mexico','Barcelona':'barcelona'}
G=collections.defaultdict(lambda:[collections.Counter(),collections.Counter(),0])
for r in R:
    if r['y']<2023: continue
    y='26' if r['y']==2026 else '23-25'; n=names.get(r['gp'].split()[0])
    for key in ([y+' todas']+([y+' '+n] if n else [])):
        g=G[key]; g[2]+=1; h(conv(r),(r['q'] or 85)/85,g[0],g[1])
for k in sorted(G): show(k,*G[k])
G=collections.defaultdict(lambda:[collections.Counter(),collections.Counter(),0])
for f in sys.argv[1:]:
    for l in open(f):
        r=json.loads(l); D={i:{int(n):v for n,v in d.items()} for i,d in r['D'].items()}
        for key in ('sim todas','sim '+r['id']): g=G[key]; g[2]+=1; h(D,r['k'],g[0],g[1])
for k in sorted(G): show(k,*G[k])
