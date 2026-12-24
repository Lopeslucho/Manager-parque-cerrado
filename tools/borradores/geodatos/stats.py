import csv,statistics as st,collections,json
B='/tmp/claude-0/s/446207330628/scratchpad/circuitos/'
D=B+'f1db/'
def R(n): return list(csv.DictReader(open(D+'f1db-'+n+'.csv',encoding='utf-8')))
races={x['id']:x for x in R('races')}
gps={x['id']:x for x in R('grands-prix')}
def nm(r):
    return f"{r['year']} {gps[r['grandPrixId']]['fullName']}"
idx={}
for r in races.values(): idx[nm(r)]=r['id']
def load(f,k):
    d=collections.defaultdict(list); miss=set()
    for x in csv.DictReader(open(B+'ti/'+f,encoding='utf-8')):
        n=x['Race']
        rid=idx.get(n)
        if rid is None and n=='2026 Bahrain Grand Prix in Malaysia': rid=idx.get('2026 Bahrain Grand Prix')
        if rid is None: miss.add(n) if int(n[:4])>=2005 else 0
        else: d[rid].append(x)
    print(f,'sin match>=2005',sorted(miss)); return d
for r in races.values():
    if r['grandPrixId']=='mexico' and int(r['year'])>=2021: idx[f"{r['year']} Mexico City Grand Prix"]=r['id']
sc=load('safety_cars.csv',0); rf=load('red_flags.csv',0)
pit=collections.defaultdict(list)
stops=collections.defaultdict(lambda:collections.defaultdict(int))
for x in R('races-pit-stops'):
    if int(x['year'])>=2018 and x['timeMillis']:
        t=int(x['timeMillis'])/1000
        pit[x['raceId']].append(t); stops[x['raceId']][x['driverId']]+=1
res=collections.defaultdict(list)
for x in R('races-race-results'):
    if int(x['year'])>=2000: res[x['raceId']].append(x)
by=collections.defaultdict(list)
for r in races.values(): by[r['circuitId']].append(r)
ids='melbourne shanghai suzuka bahrain jeddah miami montreal monaco catalunya spielberg silverstone spa-francorchamps hungaroring zandvoort monza madring baku marina-bay austin mexico-city interlagos las-vegas lusail yas-marina portimao istanbul imola paul-ricard hockenheimring nurburgring sepang buenos-aires kyalami estoril mugello magny-cours indianapolis'.split()
out={}
for c in ids:
    L=sorted(by.get(c,[]),key=lambda r:r['date'])
    L=[r for r in L if r['date']<'2026-12-20']
    if not L: print(c,'NO'); continue
    rec=[r for r in L if int(r['year'])>=2010][-10:] or L[-8:]
    nsc=sum(1 for r in rec if sc.get(r['id'])); nrf=sum(1 for r in rec if rf.get(r['id']))
    rr=[r for r in L if int(r['year'])>=2022] or L[-2:]
    pm=[]
    for r in rr[-4:]:
        v=[t for t in pit[r['id']] if t<60]
        if v:
            v.sort(); q=v[:max(1,int(len(v)*.7))]
            fin=[x for x in res[r['id']] if x['positionNumber']]
            s=st.mean([stops[r['id']][x['driverId']] for x in fin]) if fin else 0
            dnf=sum(1 for x in res[r['id']] if not x['positionNumber'])
            pm.append((r['year'],round(st.median(q),2),round(s,2),dnf))
    print(f"{c:18} first={L[0]['year']} n={len(L)} last={L[-1]['year']} len={L[-1]['courseLength']} laps={L[-1]['laps']} t={L[-1]['turns']} | SC {nsc}/{len(rec)} RF {nrf}/{len(rec)} ({rec[0]['year']}-{rec[-1]['year']}) | pit {pm}")
