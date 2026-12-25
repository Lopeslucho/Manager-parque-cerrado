import json,numpy as np,sys
R=[json.loads(l) for f in ('uca','ucb') for l in open(f'/tmp/claude-0/s/446207330628/scratchpad/nucleo/{f}.jsonl')]; R=[r for r in R if r['ok2']]
y=np.array([r['won'] for r in R],float); p=np.array([r['said'] for r in R]); print(len(R),'dice',p.mean().round(3),'sale',y.mean().round(3))
for lo,hi in((0,.2),(.2,.4),(.4,.6),(.6,.8),(.8,1.01)):
    m=(p>=lo)&(p<hi); print(lo,'dice %.2f sale %.2f n %d'%(p[m].mean(),y[m].mean(),m.sum()))
def fit(X,y,l=.05):
    b=np.zeros(X.shape[1])
    for _ in range(80):
        q=1/(1+np.exp(-X@b)); W=q*(1-q)+1e-9; b=b+np.linalg.solve((X*W[:,None]).T@X+l*np.eye(len(b)),X.T@(y-q))
    return b
nll=lambda p,y: -(y*np.log(np.clip(p,.01,.99))+(1-y)*np.log(1-np.clip(p,.01,.99))).mean()
sd=np.array([r['seed'] for r in R]); mg=np.array([r['mg'] for r in R])
F=dict(m=mg,g=np.array([r['g'] for r in R]),us=np.array([r['us'] for r in R]),df=np.clip([r['df'] for r in R],-1.5,1.5),da=np.clip([r['oa']-r['ca'] for r in R],-12,12),ov=np.array([r['ov']/100-.5 for r in R]))
for ks in(['m'],['g','us','df','da','ov'],['m','g'],['m','ov'],['m','df'],['m','da'],['m','us']):
    X=np.column_stack([np.ones(len(R))]+[F[k] for k in ks]); q=np.zeros(len(R))
    for s in set(sd): t=sd!=s; q[~t]=1/(1+np.exp(-X[~t]@fit(X[t],y[t])))
    print(ks,'nll cruzada',nll(q,y).round(4),fit(X,y).round(3))
print('actual',nll(p,y).round(4))
f=np.array([r['f'] for r in R]); g2=np.array([r['g2'] or 0 for r in R])
for w in(0,1):
    for lo,hi in((0,.4),(.4,.6),(.6,.8),(.8,1.01)):
        m=(p>=lo)&(p<hi)&(f==w); print('pedido al azar' if w else 'del muro',lo,'dice %.2f sale %.2f n %d'%(p[m].mean(),y[m].mean(),m.sum()))
for k in(.3,.36,.42,.48): print(k,nll(np.clip(1/(1+np.exp(-k*mg)),.05,.92),y).round(4))
