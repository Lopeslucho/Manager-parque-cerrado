import json,os,time,urllib.request,collections
D='/tmp/claude-0/s/446207330628/scratchpad/motor/spr/'
def g(u):
    f=D+u.replace('/','_').replace('?','_').replace('&','_').replace('=','-')+'.json'
    if os.path.exists(f): return json.load(open(f))
    for k in range(5):
        try:
            d=json.load(urllib.request.urlopen('https://api.openf1.org/v1/'+u,timeout=30)); json.dump(d,open(f,'w')); time.sleep(.5); return d
        except Exception as e: time.sleep(3+3*k)
    return []
tot=collections.Counter()
for y in (2023,2024,2025,2026):
    for s in g(f'sessions?year={y}&session_name=Sprint'):
        st=g(f"stints?session_key={s['session_key']}"); c=collections.Counter(x['compound'] for x in st if x['stint_number']==1); n=collections.Counter(x['driver_number'] for x in st)
        print(y,s['circuit_short_name'],dict(c),'con parada',sum(v>1 for v in n.values()))
        if set(c)<= {'SOFT','MEDIUM','HARD',None,'UNKNOWN'}: tot[y]+=0; tot.update({(y,k):v for k,v in c.items()})
print(tot)
