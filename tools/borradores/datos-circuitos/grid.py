import json,os,subprocess,time,datetime as dt
D='/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/of1/'
seen=set()
for y in (2026,2025,2024):
    for s in json.load(open(D+f'sessions_{y}.json')):
        c=s['circuit_short_name']
        if s['session_name']!='Race' or s['is_cancelled']: continue
        f=D+f"laps_{s['session_key']}.json"
        if not os.path.exists(f): continue
        L=[l for l in json.load(open(f)) if l['lap_number']==1 and l['date_start']]
        if not L: continue
        T=min(dt.datetime.fromisoformat(l['date_start']) for l in L); seen.add(c)
        g=D+f"grid_{s['session_key']}.json"
        if os.path.exists(g) and os.path.getsize(g)>500: continue
        a=(T-dt.timedelta(seconds=4)).strftime('%Y-%m-%dT%H:%M:%S'); b=(T+dt.timedelta(seconds=14)).strftime('%Y-%m-%dT%H:%M:%S')
        r=subprocess.run(['curl','-s','-m','60','-w','%{http_code}','-o',g,f"https://api.openf1.org/v1/location?session_key={s['session_key']}&date%3E={a}&date%3C={b}"],capture_output=True,text=True); time.sleep(2.5)
