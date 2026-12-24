import sys,time,collections,json,math
sys.path.insert(0,'/home/user/manager-parque-cerrado/tools/geo')
import overture as ov, shapely
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
C='/tmp/claude-0/s/446207330628/scratchpad/circuitos/cache'
G={f['properties']['id']:f for f in json.load(open('dl/bacinger/f1-circuits.geojson'))['features']}
ids=sys.argv[1:]
fig,ax=plt.subplots(1,len(ids),figsize=(9*len(ids),9)); 
if len(ids)==1: ax=[ax]
for a,i in zip(ax,ids):
    c=G[i]['geometry']['coordinates']
    xs=[p[0] for p in c]; ys=[p[1] for p in c]; m=.002
    r=ov.query('theme=transportation/type=segment',(min(xs)-m,min(ys)-m,max(xs)+m,max(ys)+m),['id','subtype','class','subclass','names','geometry','width_rules','level_rules'],C)
    n=0
    for x in r:
        if x['subtype']!='road':continue
        g=shapely.from_wkb(x['geometry'])
        unk=x['class']=='unknown'
        a.plot(*g.xy,'-',c='r' if unk else '#bbb',lw=1.5 if unk else .6)
        if unk: n+=1; 
    print(i,len(r),n,collections.Counter((x['names'] or {}).get('primary') for x in r if x['class']=='unknown').most_common(20))
    a.plot(xs,ys,'b.-',ms=3,lw=.5); a.set_aspect(1/math.cos(math.radians(ys[0]))); a.set_xlim(min(xs)-m,max(xs)+m);a.set_ylim(min(ys)-m,max(ys)+m)
plt.tight_layout(); plt.savefig('img/t3.png',dpi=70)
