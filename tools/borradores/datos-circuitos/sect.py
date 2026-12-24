import json,os,statistics as st
D='/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/of1/'; seen={}
for y in (2026,2025,2024):
    for s in json.load(open(D+f'sessions_{y}.json')):
        c=s['circuit_short_name']; f=D+f"laps_{s['session_key']}.json"
        if s['session_name']!='Race' or s['is_cancelled'] or c in seen or not os.path.exists(f): continue
        L=[l for l in json.load(open(f)) if l['lap_duration'] and l['duration_sector_1'] and l['duration_sector_2'] and l['duration_sector_3'] and not l['is_pit_out_lap']]
        if len(L)<50: continue
        L.sort(key=lambda l:l['lap_duration']); q=L[:max(30,len(L)//10)]
        a=[st.median(l[f'duration_sector_{i}']/l['lap_duration'] for l in q) for i in(1,2,3)]
        sp=[l['st_speed'] for l in L if l['st_speed']]; sp.sort()
        seen[c]=(y,a,sp[int(len(sp)*.5)] if sp else None,sp[int(len(sp)*.98)] if sp else None)
        print(c,y,'S %.1f/%.1f/%.1f%%'%tuple(100*x for x in a),'trampa med %s p98 %s'%seen[c][2:])
json.dump(seen,open(D+'sect.json','w'))
