import sys; sys.path.insert(0,'/home/user/manager-parque-cerrado/tools/history')
from load import *
import collections
db=load('/tmp/claude-0/s/446207330628/scratchpad/historia')
g=collections.Counter(); q=collections.Counter(); m=collections.Counter(); d=[]
for r in db['races']:
    if r['year']>2025: continue
    G=next((x['driverId'] for x in r['starting-grid-positions'] if x['position']=='1'),None)
    Q=next((x['driverId'] for x in r['qualifying-results'] if x['position']=='1'),None)
    RG=next((x['driverId'] for x in r['race-results'] if x['gridPosition']=='1'),None)
    g[G]+=1;q[Q]+=1
    M=Q if (r['year']==2022 and r['sprint-race-results']) else G
    m[M]+=1
    if G!=Q and r['year']>1990 or (G!=RG): d.append((r['year'],r['grandPrixId'],G,Q,RG))
print(d)
exp={'lewis-hamilton':104,'michael-schumacher':68,'ayrton-senna':65,'sebastian-vettel':57,'max-verstappen':48,'jim-clark':33,'alain-prost':33,'nigel-mansell':32,'nico-rosberg':30,'juan-manuel-fangio':29,'mika-hakkinen':26,'charles-leclerc':27,'niki-lauda':24,'nelson-piquet':24,'fernando-alonso':22,'damon-hill':20,'valtteri-bottas':20,'kimi-raikkonen':18,'mario-andretti':18,'rene-arnoux':18,'jackie-stewart':17,'stirling-moss':16,'felipe-massa':16,'lando-norris':16,'mark-webber':13,'george-russell':7,'carlos-sainz-jr':6,'oscar-piastri':6}
for k,v in exp.items(): print(k,v,g[k],q[k],m[k],'' if m[k]==v else '<<<')
print(sorted({r['grandPrixId'] for r in db['races']}))
print([ (r['year'],r['grandPrixId']) for r in db['races'] if not r['fastest-laps'] or not any(x['position']=='1' for x in r['fastest-laps'])])
print(db['seasons'][1997]['driver-standings'][:3], db['seasons'][1965]['constructor-standings'][:6])
print(collections.Counter(k for r in db['races'] for x in r['race-results'] for k in x if x.get('gap') and not re.match(r'^\+[\d:.]+$',x['gap'])), collections.Counter(re.sub(r'\d+','N',x['gap']) for r in db['races'] for x in r['race-results'] if x['gap']).most_common(8))
