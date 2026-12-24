import numpy as np,json,math
from scipy.spatial import cKDTree
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
G={f['properties']['id']:f for f in json.load(open('dl/bacinger/f1-circuits.geojson'))['features']}
M={'Austin':'us-2012','Budapest':'hu-1986','Catalunya':'es-1991','Hockenheim':'de-1932','Melbourne':'au-1953','MexicoCity':'mx-1962','Montreal':'ca-1978','Monza':'it-1922','Nuerburgring':'de-1927','Sakhir':'bh-2002','SaoPaulo':'br-1940','Sepang':'my-1999','Shanghai':'cn-2004','Silverstone':'gb-1948','Spa':'be-1925','Spielberg':'at-1969','Suzuka':'jp-1962','YasMarina':'ae-2009','Zandvoort':'nl-1948'}
def dens(P,ds=3):
    P=np.vstack([P,P[:1]]);d=np.hypot(*np.diff(P,axis=0).T);s=np.r_[0,np.cumsum(d)];t=np.arange(0,s[-1],ds)
    return np.c_[np.interp(t,s,P[:,0]),np.interp(t,s,P[:,1])]
fig,ax=plt.subplots(4,5,figsize=(40,32));ax=ax.ravel()
for a,(k,i) in zip(ax,M.items()):
    c=np.array(G[i]['geometry']['coordinates'])[:-1,:2]; la=c[:,1].mean(); 
    B=np.c_[(c[:,0]-c[:,0].mean())*111320*math.cos(math.radians(la)),(c[:,1]-la)*111132]
    Bd=dens(B);
    T=np.loadtxt(f'dl/tumftm/racetrack-database-master/tracks/{k}.csv',delimiter=',')
    P=T[:,:2]
    LT=np.hypot(*np.diff(np.vstack([P,P[:1]]),axis=0).T).sum()
    sgn=lambda P:np.sum(P[:,0]*np.roll(P[:,1],-1)-np.roll(P[:,0],-1)*P[:,1])
    tr=cKDTree(Bd)
    Q=P-(P.min(0)+P.max(0))/2+(Bd.min(0)+Bd.max(0))/2; Rt=np.eye(2);
    for it in range(80):
        d,j=tr.query(Q); w=1/(1+(d/8)**2)
        X=Q;Y=Bd[j]; mx=(w[:,None]*X).sum(0)/w.sum();my=(w[:,None]*Y).sum(0)/w.sum()
        H=((X-mx)*w[:,None]).T@(Y-my); U,S,V=np.linalg.svd(H); R=V.T@np.diag([1,np.sign(np.linalg.det(V.T@U.T))])@U.T
        s=1
        Q=(X-mx)@R.T*s+my; Rt=R@Rt
    d,j=tr.query(Q)
    ang=math.degrees(math.atan2(Rt[1,0],Rt[0,0]))
    print(f'{k:12s} L {LT:.0f} off {G[i]["properties"]["length"]} rot {ang:.2f} dev med {np.median(d):.1f} p90 {np.percentile(d,90):.1f} max {d.max():.1f} dir T {"CCW" if sgn(P)>0 else "CW"} B {"CCW" if sgn(B)>0 else "CW"} start dist {np.hypot(*(Q[0]-B[0])):.0f} w {T[:,2:].sum(1).min():.1f}-{np.median(T[:,2:].sum(1)):.1f}-{T[:,2:].sum(1).max():.1f}')
    a.plot(*B.T,'b.-',ms=5,lw=.6);a.plot(*Q.T,'r-',lw=.8);a.plot(*Q[0],'ro');a.plot(*B[0],'bs');a.plot(*Q[20],'r^');a.set_aspect(1);a.set_title(k)
plt.tight_layout();plt.savefig('img/t4.png',dpi=48)
