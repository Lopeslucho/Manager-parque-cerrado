import sys; sys.path.insert(0,'/home/user/manager-parque-cerrado/tools/history')
from load import *
W='/tmp/claude-0/s/446207330628/scratchpad/historia'
db=load(W)
print(len(db['races']))
rx=[r for r in db['races'] if r['year']>=2019]
import collections
print(sorted({r['grandPrixId'] for r in rx if r['grandPrixId'] not in GP_TI}), sorted({r['circuitId'] for r in rx if r['circuitId'] not in CIRCUIT_OF}))
for r in rx:
    q=load_ti(W,r,'Qualifying',db['drivers']); t=load_ti(W,r,'Race',db['drivers'])
    if t is None or q is None: print('MISSING',r['year'],r['grandPrixId']); continue
    bad=[k for k in t if k[0]=='?']+[k for k in q if k[0]=='?']
    def wet(t):
        n=w=u=0
        for d in t.values():
            for c in d.get('compound',[]): 
                n+=1; w+=c in('INTERMEDIATE','WET'); u+=c in (None,'UNKNOWN')
        return w/max(n,1),u/max(n,1),n
    a,b=wet(t),wet(q)
    red=max(sum('5' in str(s) for s in d.get('status',[])) for d in t.values())
    sc=max(sum('4' in str(s) for s in d.get('status',[])) for d in t.values())
    big=[secs(p['time']) for p in r['pit-stops'] if p['time'] and secs(p['time'])>60]
    print(r['year'],r['grandPrixId'],f"race wet {a[0]:.2f} unk {a[1]:.2f} n{a[2]} | q wet {b[0]:.2f} unk {b[1]:.2f} n{b[2]} | red {red} sc {sc} bigpit {len(big)}",bad or '', 'pits',len(r['pit-stops']), 'nostatus' if any('status' not in d for d in t.values()) else '')
