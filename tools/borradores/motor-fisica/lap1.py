import json,os
from datetime import datetime
from statistics import mean,median
d='/tmp/claude-0/s/446207330628/scratchpad/motor/of1/'
ss=json.load(open(d+'sessions26.json')); P=lambda x: datetime.fromisoformat(x)
A=[];B=[];W=[];led=[];res=[]
for s in ss:
    if s.get('session_name')!='Race': continue
    k=s['session_key']; f=d+f'{k}_position.json'
    if not os.path.exists(f): continue
    pos=json.load(open(f)); laps=json.load(open(d+f'{k}_laps.json')); 
    rc=json.load(open(d+f'{k}_race_control.json'))
    l2=[l for l in laps if l['lap_number']==2 and l.get('date_start')]
    if not l2: continue
    t0=min(P(l['date_start']) for l in l2); t1=max(P(l['date_start']) for l in l2)
    first={};at={};
    for p in sorted(pos,key=lambda x:x['date']):
        n=p['driver_number']; first.setdefault(n,p['position'])
        if P(p['date'])<=t1: at[n]=p['position']
    ok=[n for n in first if n in at and any(l['driver_number']==n for l in l2)]
    dv=[abs(first[n]-at[n]) for n in ok]; pole=[n for n in first if first[n]==1]
    A.append(mean(dv)); B.append(median(dv)); led.append(1 if pole and at.get(pole[0])==1 else 0)
    res.append((s.get('circuit_short_name'),round(mean(dv),2),at.get(pole[0]) if pole else None))
print(len(A),'media |Δ| vuelta 1',round(mean(A),2),'pole lidera tras vuelta 1',round(mean(led),2)); print(res)
