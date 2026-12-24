from env import *
from scipy.interpolate import UnivariateSpline
from scipy.ndimage import gaussian_filter1d
R=[];A=[]
for f in sorted(glob.glob(D+'*_lap_[123].json')):
    k=int(f.split('/')[-1].split('_')[0]); i=int(f[-6]); d=load(k,i)
    if len(d['tp'])<100: continue
    # suaviza v a 20 Hz
    t=np.arange(0,d['T'],.05); v=gaussian_filter1d(np.interp(t,d['tc'],d['v']),3)
    x=UnivariateSpline(d['tp'],d['x'],s=len(d['tp'])*0.35**2,k=5); y=UnivariateSpline(d['tp'],d['y'],s=len(d['tp'])*.35**2,k=5)
    vx,vy,ax,ay=x(t,1),y(t,1),x(t,2),y(t,2)
    sp=np.hypot(vx,vy); al=(vx*ay-vy*ax)/np.maximum(sp,1)
    k_=al/np.maximum(sp,5)**2; al=np.abs(k_)*v**2
    along=np.gradient(v,t)
    thr=np.interp(t,d['tc'],d['thr']); br=np.interp(t,d['tc'],d['br'])
    m=slice(20,-20)
    R.append(np.c_[v[m],al[m],along[m],thr[m],br[m],np.full(len(t),k)[m]])
R=np.vstack(R)
np.save('env.npy',R)
v,al,ax,thr,br,k=R.T
print('ay por velocidad: p90 p97')
for a in range(50,330,20):
    q=(v*3.6>=a)&(v*3.6<a+20)
    if q.sum()>30: print(a, q.sum(), 'ay p90 %.2f p97 %.2f g'%tuple(np.percentile(al[q],[90,97])/9.81), 'freno p5 %.2f p1 %.2f g'%tuple(np.percentile(ax[q],[5,1])/9.81), 'acel full p50 %.2f p90 %.2f g'%tuple(np.percentile(ax[q&(thr>97)&(al<8)] if (q&(thr>97)&(al<8)).sum()>5 else [0],[50,90])/9.81), 'n',(q&(thr>97)&(al<8)).sum())
