import json,glob,math,csv,statistics as st
from collections import defaultdict
D='/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/of1/'; F='/tmp/claude-0/s/446207330628/scratchpad/circuitos/f1db/'
S={}
for y in(2024,2025,2026):
    for s in json.load(open(D+f'sessions_{y}.json')): S[str(s['session_key'])]=(s['circuit_short_name'],y,s['date_start'][:10])
R={r['date']:r['id'] for r in csv.DictReader(open(F+'f1db-races.csv',encoding='utf-8'))}
G=defaultdict(dict)
for g in csv.DictReader(open(F+'f1db-races-starting-grid-positions.csv',encoding='utf-8')):
    if g['positionNumber'] and int(g['year'])>=2024: G[g['raceId']][int(g['driverNumber'])]=int(g['positionNumber'])
import datetime as dt
o=defaultdict(list)
for f in sorted(glob.glob(D+'grid_*.json')):
    k=f.split('_')[-1][:-5]; c,y,d=S[k]
    rid=R.get(d) or R.get((dt.date.fromisoformat(d)-dt.timedelta(days=1)).isoformat())
    if not rid: continue
    try: J=json.load(open(f))
    except: continue
    P=defaultdict(list)
    for r in J:
        if r['x'] or r['y']: P[r['driver_number']].append((r['date'],r['x']/10,r['y']/10))
    X=[]
    for n,v in P.items():
        v.sort(); g=G[rid].get(n)
        if g and len(v)>8: X.append((g,st.median(p[1] for p in v[:5]),st.median(p[2] for p in v[:5])))
    X.sort(); X=[x for x in X if x[0]<=14]
    if len(X)<8: continue
    mx=st.mean(x[1] for x in X); my=st.mean(x[2] for x in X)
    a=.5*math.atan2(2*sum((x[1]-mx)*(x[2]-my) for x in X),sum((x[1]-mx)**2-(x[2]-my)**2 for x in X)); u=(math.cos(a),math.sin(a))
    al=[(x[1]-mx)*u[0]+(x[2]-my)*u[1] for x in X]
    if al[0]<al[-1]: u=(-u[0],-u[1]); al=[-q for q in al]
    mono=sum(al[i]>al[i+1] for i in range(len(al)-1))/(len(al)-1)
    la=[-(x[1]-mx)*u[1]+(x[2]-my)*u[0] for x in X]
    df=[la[i]-(la[i-1]+la[i+1])/2 for i in range(1,len(X)-1)]
    s=[(d if X[i+1][0]%2 else -d) for i,d in enumerate(df)]; m=st.median(s)
    o[c].append((y,round(mono,2),round(m,1),sum((q>0)==(m>0) for q in s),len(s)))
for c,v in o.items():
    ok=[x for x in v if x[1]>.9 and abs(x[2])>1.5 and x[3]>=x[4]*.75]
    print(c,'=>',{('izq' if x[2]>0 else 'der') for x in ok} or '-',v)
