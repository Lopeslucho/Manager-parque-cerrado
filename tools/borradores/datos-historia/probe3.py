import sys; sys.path.insert(0,'/home/user/manager-parque-cerrado/tools/history')
from strategy_lib import *
W='/tmp/claude-0/s/446207330628/scratchpad/historia'
db=load(W)
for r in db['races']:
    if r['year']<2019: continue
    t=load_ti(W,r,'Race',db['drivers']); q=quali(r,load_ti(W,r,'Qualifying',db['drivers']))
    a=analyse(r,t)
    f=lambda v,n=1: '-' if v is None else round(v,n)
    s=sorted(a['stops'].values())
    g=sorted((x for x in q['rows'] if x['p'] and x['gap'] is not None),key=lambda x:x['p'])
    print(r['year'],r['grandPrixId'][:14],a['cond'],'RED' if a['red'] else '','dnf',len(a['out']),'stops',f(mean(s),2),'pit',f(med(a['pitT'])),'loss',f(med(a.get('pitLoss',[]))),len(a.get('pitLoss',[])),'1st',f(med([x[0] for x in a['firstStop']])),'ov',a.get('overtakes'),'gl',a.get('greenLaps'),'chg',f(a['absChange']),f(a['absChangeNet']),'wg',a['winGrid'],'sc',a.get('sc'),a.get('scN'),'vsc',a.get('vsc'),'lead',a.get('leadChanges'),'| Q',q['cond'],f(q['pole'],3),*[f(g[i]['gap'],2) for i in (4,9,14,len(g)-1)], 'evo',f(q['evo'],2), {k:f(med(v)) for k,v in a.get('stintsC',{}).items()})
