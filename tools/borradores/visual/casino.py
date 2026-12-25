import sys, json, numpy as np, shapely
sys.path.insert(0,'/home/user/manager-parque-cerrado/tools/geo')
import scene_src as S
from shapely import wkb
from shapely.geometry import Point
J,pr=S.load('monaco'); o=S.overture('monaco',pr,S.boxes(J))
i=int((930)/J['ds']); x,z=J['x'][i],J['z'][i]; tx=J['x'][i+1]-x; tz=J['z'][i+1]-z; l=np.hypot(tx,tz); lx,lz=tz/l,-tx/l
def P(g):
    def f(c): e,nn=pr.fwd(c[:,0],c[:,1]); return np.stack([np.asarray(e),-np.asarray(nn)],1)
    return shapely.transform(g,f)
for d in (-40,40):
    q=Point(x+lx*d,z+lz*d); print('d',d,q)
    r=[]
    for b in o['building']:
        g=P(wkb.loads(b['geometry']))
        if g.distance(q)<45: r.append((round(g.distance(q)),round(g.area),b['height'],b['num_floors'],b['class'],b['names'],b.get('is_underground')))
    for a in sorted(r,key=lambda a:a[0])[:8]: print('  ',a)
