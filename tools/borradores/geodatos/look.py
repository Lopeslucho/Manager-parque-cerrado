import json,math
g=json.load(open('dl/bacinger/f1-circuits.geojson'))
for f in g['features']:
    p=f['properties'];c=f['geometry']['coordinates']
    L=0
    for a,b in zip(c,c[1:]):
        L+=math.hypot((a[0]-b[0])*111320*math.cos(math.radians(a[1])),(a[1]-b[1])*110900)
    A=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(c,c[1:]))
    print(p.get('id'),p.get('Name'),'len',p.get('length'),'calc',round(L),'n',len(c),'closed',c[0]==c[-1],'CCW' if A>0 else 'CW',c[0][:2],f['geometry']['type'])
print(g['features'][0]['properties'])
