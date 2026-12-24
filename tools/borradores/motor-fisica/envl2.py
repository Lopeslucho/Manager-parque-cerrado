from env import *
from scipy.interpolate import UnivariateSpline, make_smoothing_spline
from scipy.ndimage import gaussian_filter1d
def path(d,lam=None):
    x,y=d['x'],d['y']; keep=np.r_[True,np.hypot(np.diff(x),np.diff(y))>1.0]; x,y,tp=x[keep],y[keep],d['tp'][keep]
    u=np.r_[0,np.cumsum(np.hypot(np.diff(x),np.diff(y)))]
    sx=make_smoothing_spline(u,x,lam=lam); sy=make_smoothing_spline(u,y,lam=lam)
    return u,tp,sx,sy
if __name__=='__main__':
    lam=float(sys.argv[1]) if len(sys.argv)>1 else 3000.
    R=[]
    for f in sorted(glob.glob(D+'*_lap_[123].json')):
        k=int(f.split('/')[-1].split('_')[0]); i=int(f[-6]); d=load(k,i)
        if len(d['tp'])<100: continue
        u,tp,sx,sy=path(d,lam)
        s=np.arange(20,u[-1]-20,2.)
        x1,y1,x2,y2=sx.derivative(1)(s),sy.derivative(1)(s),sx.derivative(2)(s),sy.derivative(2)(s)
        kk=(x1*y2-y1*x2)/np.hypot(x1,y1)**3
        # v en función de la distancia: integra v(t) y normaliza la distancia
        t=np.arange(-.5,d['T']+.5,.02); v=gaussian_filter1d(np.interp(t,d['tc'],d['v']),6); st=np.r_[0,np.cumsum(v[1:]*.02)]
        # alinea distancia->u por tiempo suavizado (posiciones llegan con jitter)
        ut=np.interp(t,tp,u); a=np.polyfit(st,ut,1); 
        # corrección local suave
        corr=gaussian_filter1d(ut-np.polyval(a,st),60); us=np.polyval(a,st)+corr
        us=np.maximum.accumulate(us+np.arange(len(us))*1e-9)
        vv=np.interp(s,us,v); tt=np.interp(s,us,t)
        thr=np.interp(tt,d['tc'],d['thr']); br=np.interp(tt,d['tc'],d['br']); ax=np.gradient(vv,tt)
        res=np.sqrt(np.mean((sx(u)-np.interp(u,u,sx(u)))**2))
        R.append(np.c_[vv,np.abs(kk)*vv**2,ax,thr,br,np.full(len(s),k),s,kk])
    R=np.vstack(R); np.save('env2.npy',R)
    v,al,ax,thr,br,k,_,_=R.T
    for a in range(50,310,20):
        q=(v*3.6>=a)&(v*3.6<a+20)
        if q.sum()>30: print(a,q.sum(),'ay p80 %.2f p90 %.2f p97 %.2f g'%tuple(np.percentile(al[q],[80,90,97])/9.81))
