import numpy as np,axis,geom,ref,sys,json
from circuits import C as CF
from scipy.spatial import cKDTree
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
ids=sys.argv[1:]
fig,ax=plt.subplots(3,len(ids),figsize=(13*len(ids),30))
for a,cid in zip(ax.T.reshape(len(ids),3),ids):
    P,tw,pr,info=axis.solve(CF[cid]); n=round(CF[cid]['L']/4.2); X,L=geom.resample_spline(P,n); ds=L/n
    r=ref.Ref(cid,axis.CACHE,P); m=r.marks(X,ds); s0=m['start'][0]
    X=np.roll(X,-int(round(s0/ds)),0); T,N,k=geom.frame(X); tr=cKDTree(X)
    g=r.o['grid']; rows=np.array([(t,d,x,y,z) for t,d,x,y,z in g['rows']]); print(cid,g['year'],{k:round(v[0]-s0,1) for k,v in m.items()})
    out=[]
    for d in np.unique(rows[:,1]):
        R=rows[rows[:,1]==d]; R=R[R[:,0]<g['t0']-1]; 
        if len(R)<5: continue
        q=r.to(np.median(R[-20:,2:4],axis=0)[None])[0]; sd=np.std(R[-20:,2:4]); j=tr.query(q)[1]; 
        s=j*ds+(q-X[j])@T[j]; s=s if s<L/2 else s-L
        out.append((round(s,1),round((q-X[j])@N[j],1),int(d),g['pos'].get(int(d)),round(sd,1)))
    print(' grid',sorted(out,reverse=True))
    a[0].plot(*np.vstack([X,X[:1]]).T,'b-',lw=.8)
    lo=[]
    for p in r.o['pits']:
        A=p['loc']
        if len(A)<30: continue
        q=r.to(A[:,1:3]); d,j=tr.query(q); 
        v=np.r_[0,np.hypot(*np.diff(q,axis=0).T)/np.diff(A[:,0])]*3.6; 
        off=((q-X[j])*N[j]).sum(1); s=(j*ds+L/2)%L-L/2
        a[0].plot(q[:,0],q[:,1],'.',ms=3)
        a[1].plot(s,off,'.-',ms=3,lw=.5); vs=np.convolve(v,np.ones(5)/5,'same'); a[2].plot(s,vs,'.',ms=4)
        # parado
        st=np.hypot(*(q[2:]-q[:-2]).T)<.6; k_=np.where(st)[0]
        lo.append((p['team'],p['dur'],round(float(np.median(s[k_+1])),1) if len(k_) else None,round(float(np.median(off[k_+1])),1) if len(k_) else None))
    print(' pits',lo, r.o['pits'][0]['raw'])
    a[1].set_ylim(-60,60);a[1].set_xlim(-900,900);a[1].grid();a[2].set_xlim(-900,900);a[2].grid();a[2].set_ylim(0,150)
    c=X[0]; a[0].set_xlim(c[0]-500,c[0]+500);a[0].set_ylim(c[1]-500,c[1]+500);a[0].set_aspect(1)
plt.tight_layout();plt.savefig('img/t11.png',dpi=40)
