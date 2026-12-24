import sys; sys.path.insert(0,'/home/user/manager-parque-cerrado/tools/history')
from strategy_lib import *
W='/tmp/claude-0/s/446207330628/scratchpad/historia'
db=load(W)
for (y,g) in [(2021,'portugal'),(2021,'sao-paulo'),(2022,'netherlands'),(2024,'qatar'),(2020,'austria'),(2023,'austria'),(2025,'spain'),(2023,'sao-paulo'),(2020,'italy'),(2021,'azerbaijan'),(2026,'monaco'),(2026,'bahrain')]:
    r=next(r for r in db['races'] if r['year']==y and r['grandPrixId']==g)
    t=load_ti(W,r,'Race',db['drivers'])
    by=collections.defaultdict(list)
    for p in r['pit-stops']: by[int(p['lap'])].append((p['driverId'],secs(p['time'])))
    print(y,g,{l:len(v) for l,v in sorted(by.items())})
    l=max(by,key=lambda k:len(by[k])); 
    for d,s in by[l][:4]:
        T=t.get(d); 
        if T: 
            i=[k for k,x in enumerate(T['lap']) if x==l][0]
            print('  ',l,d,s,'comp',T['compound'][i-1:i+3],'life',T['life'][i-1:i+3],'stint',T['stint'][i-1:i+3],'st',T['status'][i-1:i+3],'fresh',T['fresh'][i-1:i+3])
r=next(r for r in db['races'] if r['year']==2026 and r['grandPrixId']=='italy')
for x in r['race-results'][:6]: print(x['position'],x['driverId'],x['gridPosition'],x['time'],x['gap'])
for x in r['qualifying-results'][-6:]: print(x['position'],x['driverId'],x['q1'])
