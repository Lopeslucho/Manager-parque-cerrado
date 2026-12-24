from env import *
import os
from scipy.interpolate import make_smoothing_spline
from scipy.ndimage import gaussian_filter1d
ID={'Melbourne':'albert-park','Shanghai':'shanghai','Suzuka':'suzuka','Miami':'miami','Montreal':'montreal','Monte Carlo':'monaco','Catalunya':'barcelona','Spielberg':'red-bull-ring','Silverstone':'silverstone','Spa-Francorchamps':'spa','Hungaroring':'hungaroring','Zandvoort':'zandvoort','Monza':'monza','Madring':'madring','Baku':'baku','Kuala Lumpur':'sepang','Singapore':'singapore','Austin':'cota','Mexico City':'mexico','Interlagos':'interlagos','Las Vegas':'las-vegas','Lusail':'lusail','Yas Marina Circuit':'yas-marina'}
C={r['circuit']:r for r in json.load(open('/home/user/manager-parque-cerrado/src/core/data/json/calib2026.json'))['races']}
os.makedirs('tracks',exist_ok=True)
for f in sorted(glob.glob(D+'*_lap_1.json')):
    k=int(f.split('/')[-1].split('_')[0]); cid=ID[S[k]['circuit_short_name']]
    d=load(k,1); L=C[cid]['lengthKm']*1000
    m=(d['tp']>-0.3)&(d['tp']<d['T']+.3); x,y,z=d['x'][m],d['y'][m],d['z'][m]
    keep=np.r_[True,np.hypot(np.diff(x),np.diff(y))>1.5]; x,y,z=x[keep],y[keep],z[keep]
    u=np.r_[0,np.cumsum(np.hypot(np.diff(x),np.diff(y)))]
    # cierra con periodicidad: repite
    per=u[-1]-0; 
    # punto donde vuelve a pasar cerca del inicio
    j=np.argmin(np.hypot(x-x[3],y-y[3])+1e9*(u<L*.8)); per=u[j]-u[3]
    q=(u>=u[3])&(u<u[j]-3)
    U,X,Y,Z=u[q],x[q],y[q],z[q]
    U3=np.r_[U-per,U,U+per]; 
    sx=make_smoothing_spline(U3,np.tile(X,3),lam=4000.); sy=make_smoothing_spline(U3,np.tile(Y,3),lam=4000.); sz=make_smoothing_spline(U3,np.tile(Z,3),lam=2e5)
    n=int(L/2); s0=np.arange(n)*per/n+U[0]
    x1,y1,x2,y2=sx.derivative(1)(s0),sy.derivative(1)(s0),sx.derivative(2)(s0),sy.derivative(2)(s0)
    kk=(x1*y2-y1*x2)/np.hypot(x1,y1)**3*(per/L)
    ks=gaussian_filter1d(kk,3,mode='wrap')
    # velocidad en función de s
    t,v,s=dist(d); vs=np.interp(np.arange(n)*L/n,s*L/s[-1],v)
    # curvas
    cor=[]; i=0; on=np.abs(ks)>1/350
    i=0
    while i<n:
        if on[i]:
            j=i
            while j<n and on[j] and np.sign(ks[j])==np.sign(ks[i]): j+=1
            if (j-i)*L/n>18:
                a=i+int(np.argmax(np.abs(ks[i:j]))); cor.append(dict(n=len(cor)+1,s=a*L/n,s0=i*L/n,s1=j*L/n,dir='L' if ks[a]>0 else 'R',radius=1/abs(ks[a])))
            i=j
        else: i+=1
    # rectas: |k|<1/500 y v>180
    op=(np.abs(gaussian_filter1d(ks,8,mode='wrap'))<1/600)&(vs*3.6>190); z_=[]; i=0
    while i<n:
        if op[i]:
            j=i
            while j<n and op[j]: j+=1
            if (j-i)*L/n>260: z_.append(dict(s0=i*L/n+30,s1=j*L/n-20))
            i=j
        else: i+=1
    lp=d['lap']; se=np.cumsum([lp['duration_sector_1'],lp['duration_sector_2']]); ss=np.interp(se,t,s*L/s[-1])
    r=lambda a,q=5:[round(float(v_),q) for v_ in a]
    pl=700.; px=np.arange(0,pl+1,5)
    g=dict(id=cid,version=0,lengthM=L,ds=L/n,n=n,closed=True,x=r(sx(s0),2),y=r((sz(s0))-float(np.min(sz(s0))),2),z=r(-sy(s0),2),wl=[6.5]*n,wr=[6.5]*n,bank=[0]*n,k=r(ks),rl=[0]*n,rk=r(ks),
      sectors=[float(ss[0]),float(ss[1])],speedTrap=float(np.argmax(vs)*L/n),corners=cor,straightZones=z_,overtakeDetect=L-200,overtakeActivate=50,
      grid=dict(poleSide='L',slot0=-12,spacing=8),pit=dict(side='R',entryS=L-350,exitS=350,x=[0]*len(px),y=[0]*len(px),z=[0]*len(px),lengthM=pl,limitS0=60,limitS1=pl-80,boxS=[120+i*45 for i in range(11)],garageSide='R'),
      runoff=dict(l=[dict(s0=0,s1=L,type='gravel',dist=25)],r=[dict(s0=0,s1=L,type='asphalt',dist=30)]),kerbs=[],start=dict(heading=0),bbox=[0,0,0,0],minY=0,maxY=0)
    json.dump(g,open(f'tracks/{cid}.json','w'))
    json.dump(dict(ds=L/n,v=r(vs,2),T=d['T'],vmax=float(d['v'].max()*3.6)),open(f'tracks/{cid}.tel.json','w'))
    print(cid,'per',round(per),'L',L,'corners',len(cor),'open',len(z_),'vmin',round(vs.min()*3.6))
