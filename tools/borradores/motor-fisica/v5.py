import json,sys
import numpy as np
ov=json.load(open('pr/ov.json')); rows=[]; foll=[]; res=[]
for f in sys.argv[1:]:
  for l in open(f):
    r=json.loads(l); L={}
    for q in r['laps']: L.setdefault(q[0],{})[q[1]]=q
    T={i:{} for i in L}
    for i,d in L.items():
        t=0
        for n in range(1,max(d)+1):
            if n not in d: break
            t+=d[n][2]; T[i][n]=t
    N=max(max(d) for d in L.values()); k=r['k']
    for n in range(3,N):
        S=sorted((T[i][n],i) for i in T if n in T[i] and n+1 in T[i])
        for (ta,a),(tc,c) in zip(S,S[1:]):
            A,C=L[a][n+1],L[c][n+1]
            if not A[10] or not C[10] or L[a][n][10]==0: continue
            if A[11]<1 or C[11]<1 : continue
            med=np.median([L[i][n+1][2] for _,i in S])
            if A[2]>med+4*k or C[2]>med+4*k: continue
            g=tc-ta; pa=L[a][n][15]+A[4]; pc=L[c][n][15]+C[4]; dp=(pa-pc)/k
            g2=T[c][n+1]-T[a][n+1]
            if g<6: rows.append((ov[r['id']],g,dp,g2<0,g2,n/N,r['id']))
O=np.array([x[:6] for x in rows],float)
print(len(O),'pares')
c=O[:,1]<1.2
for lo,hi in [(0,40),(40,60),(60,75),(75,101)]:
    s=c&(O[:,0]>=lo)&(O[:,0]<hi)
    print('ov',lo,hi,s.sum(),end=' | ')
    for a,b in [(-9,-.5),(-.5,-.2),(-.2,0),(0,.2),(.2,.4),(.4,.7),(.7,1),(1,1.5),(1.5,9)]:
        z=s&(O[:,2]>=a)&(O[:,2]<b); print(f'{a}:{O[z,3].mean():.3f}({z.sum()})' if z.sum()>15 else f'{a}:-',end=' ')
    print()
s=O[:,1]>=1.2
print('gap>1.2: cambio de hueco vs dp'); 
for a,b in [(-9,-1),(-1,-.5),(-.5,0),(0,.5),(.5,1),(1,9)]:
    z=(O[:,1]>2.5)&(O[:,2]>=a)&(O[:,2]<b); d=O[z,1]-O[z,4]; print(a,b,z.sum(),'cierra',np.median(d).round(2),'sd',d.std().round(2),'mad sd',(1.48*np.median(abs(d-np.median(d)))).round(2),'dp',O[z,2].mean().round(2))
z=c&(O[:,3]==0); print('hueco siguiente si no pasa, percentiles 10/50/90',np.percentile(O[z&(O[:,2]>0),4],[10,50,90]).round(2),np.percentile(O[z&(O[:,2]<-.2),4],[10,50,90]).round(2))
# por pista
for t in ['monaco','lusail','vegas','las-vegas','monza','bahrain','barcelona']:
    z=np.array([x[6]==t for x in rows])&c
    if z.sum(): print(t,ov[t],'pares/carrera',z.sum()/len(sys.argv[1:]),'pases',O[z,3].mean().round(3),'dp',O[z,2].mean().round(2))
# logit
from numpy.linalg import solve
z=c; x=np.c_[np.ones(z.sum()),O[z,2],O[z,0]/100,O[z,2]*O[z,0]/100,O[z,1]]; y=O[z,3]; b=np.zeros(x.shape[1])
for _ in range(30):
    p=1/(1+np.exp(-x@b)); W=p*(1-p)+1e-9; b+=solve((x*W[:,None]).T@x+1e-6*np.eye(len(b)),x.T@(y-p))
print('logit cte,dp,ov,dp*ov,gap',b.round(2),'base',y.mean().round(3))
print('--- formas')
def fit(x,y):
    b=np.zeros(x.shape[1])
    for _ in range(60):
        p=1/(1+np.exp(-np.clip(x@b,-30,30))); W=p*(1-p)+1e-9; b=b+np.clip(solve((x*W[:,None]).T@x+1e-4*np.eye(len(b)),x.T@(y-p)),-2,2)
    p=np.clip(1/(1+np.exp(-np.clip(x@b,-30,30))),1e-9,1-1e-9); return b,-(y*np.log(p)+(1-y)*np.log(1-p)).sum()
z=O[:,1]<5; g,dp,o,y,fr=O[z,1],O[z,2],O[z,0]/100,O[z,3],O[z,5]; one=np.ones(z.sum())
for nm,x in dict(a=[one,dp,o,g],b=[one,dp,o,np.maximum(0,g-dp)],c=[one,dp,o,np.maximum(.5,g)],d=[one,dp,o,g,np.maximum(0,g-1)],e=[one,np.maximum(dp,-1),o,g,np.maximum(0,g-1),dp*g],f=[one,dp,o,np.sqrt(g)],h=[one,dp,o,o*o,g,np.maximum(0,g-1),g*0+fr]).items():
    b,l=fit(np.array(x).T,y); print(nm,b.round(2),'nll',l.round(1))
b,l=fit(np.array([one,np.maximum(dp,-1),o,g,np.maximum(0,g-1),dp*g]).T,y)
x=np.array([one,np.maximum(dp,-1),o,g,np.maximum(0,g-1),dp*g]).T; p=1/(1+np.exp(-x@b))
for a,c_ in [(0,.5),(.5,.8),(.8,1.2),(1.2,1.8),(1.8,3),(3,5)]:
    for d,e in [(-9,-.3),(-.3,.3),(.3,1),(1,2),(2,9)]:
        s=(g>=a)&(g<c_)&(dp>=d)&(dp<e); print(f'g{a} dp{d}: {y[s].mean():.3f}/{p[s].mean():.3f}({s.sum()})' if s.sum()>20 else '',end=' ')
    print()
