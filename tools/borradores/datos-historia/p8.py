import sys; sys.path.insert(0,'/home/user/manager-parque-cerrado/tools/history')
from load import *
db=load('/tmp/claude-0/s/446207330628/scratchpad/historia')
for r in db['races']:
    if r['year']>2025: break
    for x in r['race-results']:
        if x['driverId'] in('fernando-alonso','kimi-raikkonen','nico-hulkenberg','lance-stroll') and (not x['position'].isdigit() and x['position']!='DNF' or x['laps'] in ('0','')): print(r['year'],r['grandPrixId'],x['driverId'],x['position'],x['laps'],x['reasonRetired'],x['gridPosition'])
import collections
c=collections.Counter()
for r in db['races']:
    for x in r['race-results']:
        if x['constructorId']=='williams' and x['position'] in '123' and x['position']: c[r['year']]+=1
print(dict(c), sum(v for k,v in c.items() if k<2026))
for t in ('mercedes','alpine','audi','aston-martin'): print(t,[(k['constructorId'],k['yearFrom'],k['yearTo']) for k in db['constructors'][t]['chronology']])
print([r['race-results'][i]['position'] for r in db['races'] if r['year']==2005 and r['grandPrixId']=='united-states' for i in range(len(r['race-results']))])
