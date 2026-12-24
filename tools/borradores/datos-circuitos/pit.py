import json,os,statistics as st,re
from collections import defaultdict
D='/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/of1/'
def L(n,k):
    f=D+f'{n}_{k}.json'
    if not os.path.exists(f): return []
    x=json.load(open(f)); return x if isinstance(x,list) else []
out=defaultdict(dict)
for y in (2024,2025,2026):
    for s in json.load(open(D+f'sessions_{y}.json')):
        if s['session_name']!='Race' or s['is_cancelled']: continue
        k=s['session_key']; laps=L('laps',k); pits=L('pit',k); rc=L('race_control',k)
        if not laps or not pits: continue
        # vueltas neutralizadas: por mensajes, en minutos
        ev=[(m['date'],m.get('message','').upper(),m.get('category'),m.get('flag')) for m in rc]
        sc=sum('SAFETY CAR DEPLOYED' in m[1] and 'VIRTUAL' not in m[1] for m in ev); vsc=sum('VIRTUAL SAFETY CAR DEPLOYED' in m[1] or 'VSC DEPLOYED' in m[1] for m in ev); red=sum(m[3]=='RED' for m in ev)
        T=defaultdict(dict)
        for l in laps:
            if l['lap_duration']: T[l['driver_number']][l['lap_number']]=l['lap_duration']
        med={}
        for n in range(1,90):
            v=[T[d][n] for d in T if n in T[d]]
            if len(v)>=5: med[n]=st.median(v)
        base=st.median(sorted(med.values())[:max(5,len(med)//2)])
        loss=[];lane=[];stop=[]
        for p in pits:
            d,n=p['driver_number'],p['lap_number']; dur=p.get('lane_duration') or p.get('pit_duration'); sd=p.get('stop_duration')
            if dur and dur<45: lane.append(dur)
            if sd and sd<6: stop.append(sd)
            if not dur or dur>40 or not sd or sd>5: continue
            if any(med.get(m,999)>base*1.045 for m in range(n-3,n+5) if m in med): continue
            t=T[d]
            pre=[t[m] for m in (n-3,n-2,n-1) if m in t]; post=[t[m] for m in (n+2,n+3,n+4) if m in t]
            if len(pre)<2 or len(post)<2 or n not in t or n+1 not in t: continue
            if max(pre+post)>base*1.05: continue
            loss.append(t[n]+t[n+1]-st.mean(pre)-st.mean(post)-sd+2.3)
        q=lambda v:(round(st.median(v),1),len(v)) if v else None
        out[s['circuit_short_name']][y]=dict(loss=q(loss),lane=q(lane),stop=q(stop),sc=sc,vsc=vsc,red=red)
for c,v in out.items(): print(c,' '.join(f"{y}:{x['loss']} lane{x['lane'] and x['lane'][0]} st{x['stop'] and x['stop'][0]} S{x['sc']}V{x['vsc']}R{x['red']}" for y,x in v.items()))
