import json
R='/home/user/manager-parque-cerrado/src/core/data/json/'
s=json.load(open(R+'strategyStats.json'))['circuits']; c=json.load(open(R+'calib2026.json')); o={}
for r in c['races']:
    h=s.get(r['circuit'],{}); n=h.get('nClean',0) or 0; a=(h.get('stops') or {}).get('avg'); 
    if a is None: n=0; a=0
    w=2 if r['race']=='dry' else 0
    n=min(n,6)
    o[r['circuit']]=round((n*a+w*r['stopsAvg'])/(n+w),2) if n+w else 1.6
json.dump(o,open('/tmp/claude-0/s/446207330628/scratchpad/motor/tgt.json','w')); print(o); print(sum(o.values())/len(o))
