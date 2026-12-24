import json,os,subprocess,time,sys
D='/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/of1/'
S=[]
for y in (2026,2025,2024):
    S+=[s for s in json.load(open(D+f'sessions_{y}.json')) if s['session_name']=='Race' and not s['is_cancelled']]
n=0
for s in S:
    for ep in ('pit','race_control','weather','laps'):
        f=D+f"{ep}_{s['session_key']}.json"
        if os.path.exists(f) and os.path.getsize(f)>2: continue
        for k in range(4):
            r=subprocess.run(['curl','-s','-m','60','-w','%{http_code}','-o',f,f"https://api.openf1.org/v1/{ep}?session_key={s['session_key']}"],capture_output=True,text=True)
            time.sleep(2.1)
            if r.stdout=='200': break
            os.path.exists(f) and os.remove(f); time.sleep(8*(k+1))
        else: print('FALLA',ep,s['session_key'],r.stdout)
        n+=1
print('listo',n)
