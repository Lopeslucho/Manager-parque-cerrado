import numpy as np,axis,geom,ref,sys
from circuits import C as CF
from scipy.spatial import cKDTree
def from_line(Ln,w,n,iters=14,mu=0.0,verbose=None):
    """eje A tal que la línea de mínima curvatura dentro de w pase por la línea real"""
    Rf,_=geom.resample_spline(Ln,n)
    A=Rf.copy()
    fineR=geom.resample_poly(Rf,.5); tr=cKDTree(fineR)
    for it in range(iters):
        T,N,k=geom.frame(A); ww=np.full(n,w/2)
        e=geom.raceline(A,ww,ww,margin=.9,iters=6)
        Q=A+N*e[:,None]                      # línea óptima del eje actual
        d,j=tr.query(Q); D=fineR[j]-Q        # a dónde debería ir
        dn=(D*N).sum(1); dn=geom.smooth(dn,2.0)
        A=A+N*(dn*.6)[:,None]
        A=geom.fair(A,np.full(n,.6),A,6000.,h=3.0,iters=2); A,L=geom.resample_spline(A,n)
        if verbose is not None:
            dd,jj=cKDTree(verbose).query(A); print(it,'desv línea',np.sqrt(np.mean(dn**2)).round(2),'vs eje TUM med/p90/max',np.percentile(dd,[50,90,100]).round(2),flush=True)
    return A
if __name__=='__main__':
    cid=sys.argv[1];P,tw,pr,info=axis.solve(CF[cid]); n=round(CF[cid]['L']/4.2)
    r=ref.Ref(cid,axis.CACHE,P); Ln=r.line(P,lam=3000.)
    A=from_line(Ln,float(sys.argv[2]),n,verbose=geom.resample_poly(P,.5))
