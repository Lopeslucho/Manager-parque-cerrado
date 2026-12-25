import json,sys
import numpy as np
R=[json.loads(l) for f in sys.argv[1:] for l in open(f)]
R=[r for r in R if r['d']<=3]
g=lambda k: np.array([r[k] for r in R],float)
y=(g('g2')<0)*1.; gain=np.clip(g('g')-g('g2'),-7,10); one=np.ones(len(R))
print('n',len(R),'gana',y.mean().round(2),'gan med',np.median(gain).round(2),'por d',[(d,int((g('d')==d).sum()),np.median(gain[g('d')==d]).round(2)) for d in (1,2,3)])
print('corr con ganado:',{k:np.corrcoef(g(k),gain)[0,1].round(2) for k in ('u','us','cost','ah','df','g','ow','oa','ca','ok','ck','warm','ov','loss','d')})
def ols(ks,extra=None):
    x=np.c_[one,*[g(k) for k in ks]]; b,*_=np.linalg.lstsq(x,gain,rcond=None); print(ks,b.round(2),'sd',(gain-x@b).std().round(2)); return x@b
ols(['u']); ols(['us']); ols(['ck','ok']);ols(['us','df','d']); p=ols(['us','cost','df','d']); ols(['us','ah','df','d','warm'])
def fit(x):
    b=np.zeros(x.shape[1])
    for _ in range(60):
        p=1/(1+np.exp(-x@b)); W=p*(1-p)+1e-9; b=b+np.linalg.solve((x*W[:,None]).T@x+1e-3*np.eye(len(b)),x.T@(y-p))
    p=1/(1+np.exp(-x@b)); return b,-(y*np.log(p)+(1-y)*np.log(1-p)).mean(),p
b0=y.mean(); print('nll base',-(b0*np.log(b0)+(1-b0)*np.log(1-b0)))
for nm,x in dict(gu=[one,g('g'),g('us')],m=[one,g('us')-g('g')],full=[one,g('g'),g('us'),g('df'),g('cost')],g=[one,g('g')],gdf=[one,g('g'),g('df')],gdfc=[one,g('g'),g('df'),g('cost')],gah=[one,g('g'),g('df'),g('us'),(g('ah')<1.5)*1.]).items():
    b,l,p=fit(np.array(x).T); print(nm,b.round(2),'nll',l.round(3))
