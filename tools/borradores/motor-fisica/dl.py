import json,urllib.request,time,os,sys
B='https://api.openf1.org/v1/'
D='/tmp/claude-0/s/446207330628/scratchpad/motor/of1/'
def get(path,out):
    if os.path.exists(D+out) and os.path.getsize(D+out)>2: return json.load(open(D+out))
    for k in range(8):
        try:
            r=urllib.request.urlopen(urllib.request.Request(B+path,headers={'User-Agent':'research-script'}),timeout=120)
            b=r.read(); open(D+out,'wb').write(b); time.sleep(0.45); return json.loads(b)
        except Exception as e:
            c=getattr(e,'code',None)
            if c==404: open(D+out,'w').write('[]'); return []
            time.sleep(2+3*k)
    print('FAIL',path); return []
S=[s for s in json.load(open(D+'sessions26.json')) if s['session_type'] in('Race','Qualifying') and not s.get('is_cancelled')]
for s in S:
    k=s['session_key']
    eps=['laps','drivers','race_control','weather']
    if s['session_type']=='Race': eps+=['stints','pit','overtakes','position','intervals']
    else: eps+=['stints']
    for e in eps: get(f'{e}?session_key={k}',f'{k}_{e}.json')
    print(k,s['circuit_short_name'],s['session_name'],flush=True)
# telemetría de la vuelta de pole
for s in S:
    if s['session_name']!='Qualifying' : continue
    k=s['session_key']
    L=[l for l in json.load(open(D+f'{k}_laps.json')) if l.get('lap_duration')]
    if not L: continue
    L.sort(key=lambda l:l['lap_duration'])
    seen=[]
    for l in L:
        if l['driver_number'] in seen: continue
        seen.append(l['driver_number'])
        from datetime import datetime,timedelta
        t0=datetime.fromisoformat(l['date_start']); t1=t0+timedelta(seconds=l['lap_duration']+0.6); t0-=timedelta(seconds=0.6)
        f=lambda t:t.strftime('%Y-%m-%dT%H:%M:%S.%f')[:-3]
        for e in('car_data','location'):
            get(f"{e}?session_key={k}&driver_number={l['driver_number']}&date%3E{f(t0)}&date%3C{f(t1)}",f"{k}_{e}_{len(seen)}.json")
        json.dump(l,open(D+f'{k}_lap_{len(seen)}.json','w'))
        if len(seen)>=3: break
    print('tel',k,flush=True)
print('DONE')
