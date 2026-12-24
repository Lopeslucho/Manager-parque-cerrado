import sys; sys.path.insert(0,'/home/user/manager-parque-cerrado/tools/history')
from strategy_lib import *
W='/tmp/claude-0/s/446207330628/scratchpad/historia'
db=load(W)
r=next(r for r in db['races'] if r['year']==2025 and r['grandPrixId']=='miami')
t=load_ti(W,r,'Race',db['drivers'])
for d in ('oscar-piastri','max-verstappen'):
    T=t[d]; print(d,[(p['lap'],p['time']) for p in r['pit-stops'] if p['driverId']==d]); print([(l,(c or '-')[0],a) for l,c,a in zip(T['lap'],T['compound'],T['life'])][20:36:1])
