import json,sys
import numpy as np
P=[]
for f in sys.argv[1:]:
  for l in open(f):
    r=json.loads(l); L={}
    for q in r['laps']: L.setdefault(q[0],{})[q[1]]=q
    T={}; pit={}
    for i,d in L.items():
        t=0; T[i]={0:0}; pit[i]=[]
        for n in range(1,max(d)+1):
            if n not in d: break
            t+=d[n][2]; T[i][n]=t
            if n>1 and d[n][11]<=d[n-1][11] and n-1 in d: pit[i].append(n-1)   # paró al final de la vuelta n-1 (la edad vuelve a empezar)
    for c in T:
        for p in pit[c]:
            if p<4 or p+1 not in T[c]: continue
            for a in T:
                if a==c or p-1 not in T[a]: continue
                g=T[c][p-1]-T[a][p-1]
                if not(0<g<6): continue
                if any(abs(x-p)<=0 for x in pit[a]) : continue
                nx=[x for x in pit[a] if x>p and x<=p+4]
                if not nx: continue
                q=nx[0]; e=q+2
                if e not in T[a] or e not in T[c]: continue
                if any(p<x<=e for x in pit[c]): continue
                if not all(L[i][n][10] for i in (a,c) for n in range(p-1,e+1) if n in L[i]): continue
                P.append((g,T[c][e]-T[a][e],q-p,L[c][p-1][16] if len(L[c][p-1])>16 else 0,L[c][p-1][11],L[a][p-1][15]-L[c][p-1][15],r['id'],r['k'],L[c][p+1][2]-L[a][p+1][2]))
A=np.array([x[:6]+(x[7],x[8]) for x in P],float); print('casos',len(A))
gain=A[:,0]-A[:,1]
for d in (1,2,3,4):
    s=A[:,2]==d
    if s.sum()>5: print('contesta a',d,'v: n',s.sum(),'ganado real med',np.median(gain[s]).round(2),'sd',(1.48*np.median(abs(gain[s]-np.median(gain[s])))).round(2),'previsto',np.median(A[s,3]).round(2),'corr',np.corrcoef(np.clip(gain[s],-8,8),A[s,3])[0,1].round(2),'pasa',(A[s,1]<0).mean().round(2),'hueco',np.median(A[s,0]).round(2))
s=A[:,2]<=3; m=A[s,3]-A[s,0]
for lo,hi in [(-9,-2),(-2,-.7),(-.7,0),(0,.7),(.7,2),(2,9)]:
    z=(m>=lo)&(m<hi); print('margen previsto',lo,hi,'n',z.sum(),'gana el puesto',(A[s,1][z]<0).mean().round(2) if z.sum() else '-')
x=np.c_[np.ones(s.sum()),A[s,3],A[s,2]-1,A[s,5]]; y=np.clip(gain[s],-6,8); b,*_=np.linalg.lstsq(x,y,rcond=None); print('gan = cte, previsto, vueltas extra, dforma',b.round(2),'sd',(y-x@b).std().round(2))
np.save('pr/uc.npy',A)
