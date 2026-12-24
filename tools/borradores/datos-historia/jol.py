import json,time,urllib.request,subprocess
def g(p):
    o=subprocess.run(['curl','-sS','-m','40',f'https://api.jolpi.ca/ergast/f1/{p}'],capture_output=True,text=True).stdout; time.sleep(.6); return json.loads(o)['MRData']
C=json.load(open('/home/user/manager-parque-cerrado/src/core/data/json/calib2026.json')); H=json.load(open('/home/user/manager-parque-cerrado/src/core/data/json/history.json'))
R=g('2026/results/1.json?limit=100')['RaceTable']['Races']
for a,b in zip(C['races'],R):
    w=b['Results'][0]; fl=None
    print(a['round'],a['circuit'],b['Circuit']['circuitId'],b['date']==a['date'],a['winner'],w['Driver']['driverId'],w['grid'],w['Time']['time'], [x[2] for x in a['result'] if x[3]==1])
print(len(R)); 
for k in ('driver','constructor'):
    s=g(f'2026/{k}standings.json')['StandingsTable']['StandingsLists'][0][k.title()+'Standings'][:6]; print([(x[k.title()] if k=='driver' else x['Constructor'])[k+'Id']+':'+x['points'] for x in s])
S=g('2025/driverstandings.json')['StandingsTable']['StandingsLists'][0]['DriverStandings'][:10]
print([x['Driver']['familyName']+':'+x['points']+'/'+x['wins'] for x in S]); print([x['name']+f":{x['points']}/{x['wins']}" for x in H['seasons'][-1]['driversTop10']])
