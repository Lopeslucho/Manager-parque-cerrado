import numpy as np,axis,geom,ref
from circuits import C
for cid in ('shanghai','monaco'):
    cfg=dict(C[cid],id=cid); P,tw,pr,info=axis.solve(cfg); n=int(round(cfg['L']/4.5)); X,L=geom.resample_spline(P,n)
    R=ref.Ref(cid,axis.CACHE,P); Ln=R.line(P,lam=2500.); w=np.full(n,cfg['w']*1.)
    f=lambda X: (round(1/abs(geom.frame(X)[2]).max(),1), round(geom.arclen(X)[-1],1))
    Y0,ex=axis.contain(X,Ln,w); print('  contain sobre base',ex,f(Y0)); Z0=axis.min_radius(Y0,w,5.); print('  +minr',f(Z0),np.hypot(*(Z0-Y0).T).max(), 'contain2',axis.contain(Z0,Ln,w,iters=1)[1])
    print(cid,'base',f(X), 'línea real',f(geom.resample_spline(Ln,n)[0]))
    if cfg.get('axis'):
        X=axis.from_line(X,Ln,cfg['w'],n); print(' from_line',f(X))
    Y,ex=axis.contain(X,Ln,w); print(' contain',ex,f(Y))
    Z=axis.min_radius(Y,w,6.); print(' minr',f(Z), 'mov',np.hypot(*(Z-Y).T).max())
