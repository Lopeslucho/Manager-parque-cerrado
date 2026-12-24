import json,os,statistics as st,datetime as dt
D='/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/of1/'
for y in (2024,2025,2026):
    for s in json.load(open(D+f'sessions_{y}.json')):
        if s['session_name']!='Race': continue
        f=D+f"weather_{s['session_key']}.json"
        if not os.path.exists(f): continue
        w=json.load(open(f))
        if not isinstance(w,list) or not w: continue
        print(y,s['circuit_short_name'],s['date_start'][5:16],'aire %.0f/%.0f pista max %.0f med %.0f lluvia %d hum %d viento %.1f'%(min(x['air_temperature'] for x in w),max(x['air_temperature'] for x in w),max(x['track_temperature'] for x in w),st.median(x['track_temperature'] for x in w),sum(1 for x in w if x['rainfall']),st.median(x['humidity'] for x in w),st.mean(x['wind_speed'] for x in w)*3.6))
