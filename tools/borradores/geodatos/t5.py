import sys,json,math,numpy as np
sys.path.insert(0,'/home/user/manager-parque-cerrado/tools/geo')
import dem
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
C='/tmp/claude-0/s/446207330628/scratchpad/circuitos/cache'
G={f['properties']['id']:f for f in json.load(open('dl/bacinger/f1-circuits.geojson'))['features']}
ids=['be-1925','br-1940','us-2012','mc-1929','jp-1962','it-1922','at-1969','az-2016']
fig,ax=plt.subplots(4,2,figsize=(22,18));ax=ax.ravel()
for a,i in zip(ax,ids):
    c=np.array(G[i]['geometry']['coordinates'])[:,:2]
    kx=111320*math.cos(math.radians(c[0,1]));d=np.hypot(np.diff(c[:,0])*kx,np.diff(c[:,1])*111132);s=np.r_[0,np.cumsum(d)]
    t=np.arange(0,s[-1],5);lo=np.interp(t,s,c[:,0]);la=np.interp(t,s,c[:,1])
    for z,col in ((13,'c'),(15,'b')):
        h=dem.terrarium(lo,la,C,z); a.plot(t,h,c=col,lw=1,label=f'ter{z} {np.ptp(h):.1f}')
    try:
        h=dem.copernicus(lo,la,C); a.plot(t,h,c='r',lw=1,label=f'cop {np.ptp(h):.1f}')
    except Exception as e: print(i,e)
    a.set_title(i);a.legend();a.grid()
plt.tight_layout();plt.savefig('img/t5.png',dpi=55)
