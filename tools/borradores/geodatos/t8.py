import numpy as np,axis,geom,ref
from circuits import C as CF
from scipy.spatial import cKDTree
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
fig,ax=plt.subplots(3,3,figsize=(30,18))
for a,cid in zip(ax.T,['monza','monaco','spa']):
    P,tw,pr,info=axis.solve(CF[cid]); n=round(CF[cid]['L']/4.2); X,L=geom.resample_spline(P,n); ds=L/n
    r=ref.Ref(cid,axis.CACHE,P); print(cid,'err',r.err,'rot',r.rot,r.marks(X,ds))
    Ln=r.line(P); La,LL=geom.resample_spline(Ln,n); T,N,k=geom.frame(La); print(' long linea',LL, 'Rmin',1/abs(k).max())
    stp=np.full(n,LL/n); v,t=geom.lap(k,stp); print(' vuelta sobre linea real',t[-1],'vmin',v.min()*3.6)
    C,z=r.cloud(); tr=cKDTree(geom.resample_poly(Ln,.5)); D=geom.resample_poly(Ln,.5); T2,N2,_=geom.frame(D); d,j=tr.query(C); o=((C-D[j])*N2[j]).sum(1)
    print(' dispersión lateral a línea',np.std(o),np.percentile(abs(o),[50,90,99]))
    Tx,Nx,kx=geom.frame(X); d,j=cKDTree(X).query(La); of=((La-X[j])*Nx[j]).sum(1); print(' offset linea-eje',np.percentile(of,[0,5,50,95,100]))
    a[0].plot(j*ds,of,'r.',ms=2); a[0].set_title(cid+' offset línea real vs eje'); a[0].grid()
    a[1].plot(np.arange(n)*ds,kx,'b',lw=.8); a[1].plot(j*ds,k,'r.',ms=2);a[1].grid()
    # velocidad real mejor vuelta
    A=r.laps[0][0]; q=r.to(A[:,1:3]); vv=np.hypot(*np.gradient(q,axis=0).T)/np.gradient(A[:,0]); jj=cKDTree(X).query(q)[1]
    a[2].plot(jj*ds,vv*3.6,'g.',ms=3); a[2].plot(j*ds,v*3.6,'r.',ms=1.5);a[2].grid();a[2].set_ylim(0,400)
plt.tight_layout();plt.savefig('img/t8.png',dpi=48)
