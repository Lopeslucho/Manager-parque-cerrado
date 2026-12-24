import sys; sys.path.insert(0,'/home/user/manager-parque-cerrado/tools/history')
from load import *
import collections
W='/tmp/claude-0/s/446207330628/scratchpad/historia'
db=load(W)
c=collections.Counter()
for r in db['races']:
    if r['year']<2019: continue
    for x in r['race-results']:
        if x['reasonRetired'] and x['position'].isdigit(): c[('num',x['reasonRetired'])]+=1; print(r['year'],r['grandPrixId'],x['driverId'],x['position'],x['laps'],r['laps'],x['reasonRetired'])
        if not x['position'].isdigit() and x['position']!='DNF': c[(x['position'],x['reasonRetired'])]+=1
print(c)
# pit stops vs TI stints
tot=collections.Counter()
for r in db['races']:
    if r['year']<2019: continue
    t=load_ti(W,r,'Race',db['drivers'])
    f=collections.defaultdict(list)
    for p in r['pit-stops']: f[p['driverId']].append((int(p['lap']),secs(p['time'])))
    miss=[];same=[];extra=[]
    for d,v in t.items():
        if 'stint' not in v: continue
        laps=v['lap']; ch=set()
        for i in range(1,len(laps)):
            if v['stint'][i]!=v['stint'][i-1]: ch.add(int(laps[i-1]))
        pl={l for l,_ in f.get(d,[])}
        for l in pl: 
            tot['pit']+=1
            if l in ch: tot['pit&stint']+=1
            else: same.append((d,l,[s for a,s in f[d] if a==l]))
        for l in ch-pl: extra.append((d,l)); tot['stint only']+=1
    if same or extra: print(r['year'],r['grandPrixId'],'pit sin cambio',same[:6],len(same),'| cambio sin pit',extra[:6],len(extra))
print(tot)
