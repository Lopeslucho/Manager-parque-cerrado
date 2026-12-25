import json,sys
import numpy as np
F=sys.argv[1]; A=[json.loads(l) for f in sys.argv[2:] for l in open(f)]; A=[r for r in A if F=='x' or str(r.get('f',1))==F]; R=[r for r in A if r['ok2']]
g=lambda k,S=None: np.array([r[k] for r in (S or R)],float); y=g('won'); one=np.ones(len(R)); ch='SMH'
print('n',len(A),'validos',len(R),'gana',y.mean().round(3),'dice',g('said').mean().round(3),'por d',[(d,int((g('d')==d).sum()),y[g('d')==d].mean().round(2)) for d in (1,2,3,4) if (g('d')==d).any()])
for lo,hi in ((0,.2),(.2,.4),(.4,.6),(.6,.8),(.8,1)):
    m=(g('said')>=lo)&(g('said')<hi)
    if m.any(): print(f'  dice {g("said")[m].mean():.2f} sale {y[m].mean():.2f} n {m.sum()}')
gain=np.clip(g('g')-g('g2'),-8,10)
for k in ('g','ud','us','df','cost','ah','bh','pd','cw','ow','ca','oa','warm','ov','pos','d','lap'): 
    if k in R[0]: print(k,'corr won',np.corrcoef(g(k),y)[0,1].round(2),'gan',np.corrcoef(g(k),gain)[0,1].round(2),end=' | ')
print()
def fit(X,y):
    b=np.zeros(X.shape[1])
    for _ in range(80):
        p=1/(1+np.exp(-X@b)); W=p*(1-p)+1e-9; b=b+np.linalg.solve((X*W[:,None]).T@X+1e-2*np.eye(len(b)),X.T@(y-p))
    return b
nll=lambda p,y: -(y*np.log(p)+(1-y)*np.log(1-p)).mean()
def cv(X,y,K=8):
    idx=np.arange(len(y))%K; np.random.seed(1); np.random.shuffle(idx); p=np.zeros(len(y))
    for k in range(K): b=fit(X[idx!=k],y[idx!=k]); p[idx==k]=1/(1+np.exp(-X[idx==k]@b))
    return p
pb=y.mean(); print('nll base',nll(np.full(len(y),pb),y).round(3),'actual',nll(np.clip(g('said'),.02,.98),y).round(3))
old=np.array([{'S':0,'M':1,'H':2}.get(r['ck'],1) for r in R],float); tr=(g('ah')<2)*1.
M=dict(g=[one,g('g')],mg=[one,g('mg')],g_us=[one,g('g'),g('us')],g_us_df=[one,g('g'),g('us'),g('df')],g_df=[one,g('g'),g('df')],g_us_pd=[one,g('g'),g('us'),g('pd')],g_us_df_cost=[one,g('g'),g('us'),g('df'),g('cost')],g_us_df_tr=[one,g('g'),g('us'),g('df'),tr],g_us_df_ov=[one,g('g'),g('us'),g('df'),g('ov')/100],todo=[one,g('g'),g('us'),g('df'),g('cost'),g('warm'),g('ow'),g('cw')])
for n,x in M.items():
    X=np.array(x).T; b=fit(X,y); p=cv(X,y); print(f'{n:14s}',b.round(2),'cv',nll(p,y).round(3))
