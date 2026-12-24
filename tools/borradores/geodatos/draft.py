# borrador: mapa con candidatos de curva, edificios y s cada 200 m
import sys,json,math,numpy as np,time
sys.path.insert(0,'/home/user/manager-parque-cerrado/tools/geo')
import axis,geom,overture as ov,shapely
from circuits import C as CF
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from scipy.signal import find_peaks
for cid in sys.argv[1:]:
    cfg=CF[cid]; t0=time.time()
    P,tw,pr,info=axis.solve(cfg)
    c=axis.bacinger(cfg['b'])
    st=cfg.get('start') or (c[0,1],c[0,0])
    e0=np.array(pr.fwd(st[1],st[0]))
    n=round(cfg['L']/4.2)
    # rotar al arranque
    F,L=geom.resample_spline(P,len(P)*3)
    i=np.argmin(np.hypot(*(F-e0).T)); F=np.roll(F,-i,0)
    X,L=geom.resample_spline(F,n); ds=L/n
    T,N,k=geom.frame(X); ks=geom.smooth(k,1.5)
    w=np.full(n,6.); e=geom.raceline_qp(X,w,w,1.0)
    R=X+N*e[:,None]; _,_,rk=geom.frame(R); rk=geom.smooth(rk,1.2); 
    stp=np.hypot(*(np.roll(R,-1,0)-R).T)
    v,t=geom.lap(rk,stp)
    print(cid,{a:round(b,2) for a,b in info.items()},'L',round(L,1),'lap',round(t[-1],1),'kmax',round(1/abs(ks).max(),1),'rkR',round(1/abs(rk).max(),1),'t',round(time.time()-t0,1))
    pk,_=find_peaks(np.r_[abs(ks),abs(ks[:40])],height=1/450,distance=5,prominence=1/900); pk=sorted(set(pk%n))
    print('  '+'  '.join(f"{j}:{q*ds:.0f}{'L' if ks[q]>0 else 'R'}{1/abs(ks[q]):.0f}/{v[q]*3.6:.0f}" for j,q in enumerate(pk)))
    m=250; bb=(*pr.inv(X[:,0].min()-m,X[:,1].min()-m),*pr.inv(X[:,0].max()+m,X[:,1].max()+m))
    rows=ov.query('theme=buildings/type=building',bb,['geometry','height','names'],axis.CACHE)
    W=np.ptp(X[:,0])+2*m;H=np.ptp(X[:,1])+2*m; sc=16/max(W,H)
    fig,a=plt.subplots(figsize=(W*sc,H*sc))
    from matplotlib.collections import PolyCollection
    pg=[]
    for r in rows:
        g=shapely.from_wkb(r['geometry'])
        for q in getattr(g,'geoms',[g]):
            c2=np.array(q.exterior.coords); pg.append(np.c_[pr.fwd(c2[:,0],c2[:,1])])
    a.add_collection(PolyCollection(pg,fc='#ddd',ec='#999',lw=.3))
    sr=a.scatter(X[:,0],X[:,1],c=v*3.6,s=7,cmap='turbo')
    B=np.c_[pr.fwd(*axis.bacinger(cfg['b']).T)]; a.plot(*B.T,'k.',ms=2)
    for q in range(0,n,int(round(200/ds))): a.text(X[q,0]-N[q,0]*28,X[q,1]-N[q,1]*28,f'{q*ds:.0f}',fontsize=7,color='#357',ha='center',va='center')
    for j,q in enumerate(pk): a.text(X[q,0]+N[q,0]*26,X[q,1]+N[q,1]*26,str(j),fontsize=9,color='r',weight='bold',ha='center',va='center')
    a.plot(*X[0],'ks',ms=7); a.annotate('',X[25],X[8],arrowprops=dict(arrowstyle='->',color='k',lw=2))
    a.set_aspect(1);a.set_xlim(X[:,0].min()-m,X[:,0].max()+m);a.set_ylim(X[:,1].min()-m,X[:,1].max()+m);a.set_title(cid);a.grid(alpha=.3)
    plt.tight_layout();plt.savefig(f'img/d-{cid}.png',dpi=75);plt.close()
