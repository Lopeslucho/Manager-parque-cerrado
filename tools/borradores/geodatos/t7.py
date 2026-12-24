import sys,json,numpy as np,of1,axis,geom,osm
from circuits import C as CF
from scipy.spatial import cKDTree
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
fig,ax=plt.subplots(2,3,figsize=(33,20))
for a,cid in zip(ax.T,['monza','monaco','spa']):
    P,tw,pr,info=axis.solve(CF[cid]); 
    o=of1.fetch(cid,axis.CACHE)
    pts=[]
    for q in o['q']:
        for l in q['laps']:
            m=(q['loc'][:,0]>=l[0])&(q['loc'][:,0]<=l[0]+l[1]); pts.append(q['loc'][m])
    A=np.vstack(pts); print(cid,q['year'],len(A),A[:,1:].min(0),A[:,1:].max(0))
    # una vuelta ordenada para ICP
    Bd=geom.resample_poly(P,1); one=pts[0][:,1:3]
    best=None
    for r0 in range(0,360,30):
        c,s=np.cos(np.radians(r0)),np.sin(np.radians(r0)); Q=one@np.array([[c,-s],[s,c]]).T
        R=geom.register(Q,Bd,40); d,_=cKDTree(Bd).query(R); 
        if best is None or np.median(d)<best[0]: best=(np.median(d),r0,np.percentile(d,95))
    print(cid,best,{k:round(v,3) for k,v in info.items()})
    c,s=np.cos(np.radians(best[1])),np.sin(np.radians(best[1])); Q=A[:,1:3]@np.array([[c,-s],[s,c]]).T
    R=geom.register(Q,Bd,60)
    a[0].scatter(R[:,0],R[:,1],s=1,c='r'); a[0].plot(*Bd.T,'b-',lw=.6)
    for e in osm.raceway(cid,None,axis.CACHE) if False else json.load(open(f'cache/osm/{cid}-race.json'))['elements'] if __import__('os').path.exists(f'cache/osm/{cid}-race.json') else []:
        if e.get('geometry'):
            g=np.array([(p['lon'],p['lat']) for p in e['geometry']]); a[0].plot(*pr.fwd(g[:,0],g[:,1]),'g-',lw=.6)
    a[0].set_aspect(1); a[0].set_title(cid)
    d,j=cKDTree(Bd).query(R); a[1].plot(j,A[:,3],'r.',ms=1); a[1].set_title(np.ptp(A[:,3]))
plt.tight_layout();plt.savefig('img/t7.png',dpi=50)
