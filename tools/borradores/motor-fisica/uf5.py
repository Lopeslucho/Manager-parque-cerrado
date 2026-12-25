import json,sys,numpy as np
A=[json.loads(l) for f in sys.argv[1].split(',') for l in open(f'out/{f}.jsonl')]; B=[json.loads(l) for f in sys.argv[2].split(',') for l in open(f'out/{f}.jsonl')]
tr=[r for r in A if r['ok2']]; te=[r for r in B if r['ok2']]
F=dict(g=lambda r:r['g'],us=lambda r:r['us'],ud=lambda r:r['ud'],df=lambda r:np.clip(r['df'],-1.5,1.5),pd=lambda r:np.clip(r['pd'],-2,2),ow=lambda r:r['ow'],cw=lambda r:r['cw'],oa=lambda r:r['oa'],ca=lambda r:r['ca'],cost=lambda r:min(5,r['cost']),near=lambda r:1.*(r['ah']<1.5),bh=lambda r:1.*(r['bh']<1.2),ov=lambda r:r['ov']/100-.5,okS=lambda r:1.*(r['ok']=='S'),okH=lambda r:1.*(r['ok']=='H'),knH=lambda r:1.*(r['kn']=='H'),knS=lambda r:1.*(r['kn']=='S'),same=lambda r:1.*(r['ok']==r['ck']),da=lambda r:np.clip(r['oa']-r['ca'],-12,12)/10,f=lambda r:r.get('f',1))
X=lambda S,ks: np.array([[1]+[F[k](r) for k in ks] for r in S],float); y=lambda S: np.array([r['won'] for r in S],float)
def fit(X,y):
    b=np.zeros(X.shape[1])
    for _ in range(80):
        p=1/(1+np.exp(-X@b)); W=p*(1-p)+1e-9; b=b+np.linalg.solve((X*W[:,None]).T@X+.05*np.eye(len(b)),X.T@(y-p))
    return b
nll=lambda p,y: -(y*np.log(np.clip(p,.01,.99))+(1-y)*np.log(1-np.clip(p,.01,.99))).mean()
Y,Z=y(tr),y(te); print(len(tr),len(te),'base',nll(np.full(len(Z),Y.mean()),Z).round(4),'actual',nll(np.array([r['said'] for r in te]),Z).round(4))
for ks in ('g us df','g ud df','g us pd','g us df ow','g us df ow cw','g us df da','g us df ow near','g us df ow ov','g us df ow bh','g us df ow cost','g us df ow knH knS','g us df ow okS okH','g us df ow f','g us pd ow'):
    k=ks.split(); b=fit(X(tr,k),Y); p=1/(1+np.exp(-X(te,k)@b)); print(f'{ks:24s}',nll(p,Z).round(4),b.round(2))
print('todo junto'); S=tr+te; YY=y(S)
for ks in ('g us df da','g us df da ov'):
    k=ks.split(); print(ks,fit(X(S,k),YY).round(2)); b=fit(X(tr,k),Y); p=1/(1+np.exp(-X(te,k)@b))
    for lo,hi in ((0,.2),(.2,.4),(.4,.6),(.6,.8),(.8,1.01)):
        m=(p>=lo)&(p<hi)
        if m.any(): print(f'   prueba: dice {p[m].mean():.2f} sale {Z[m].mean():.2f} n {m.sum()}')
