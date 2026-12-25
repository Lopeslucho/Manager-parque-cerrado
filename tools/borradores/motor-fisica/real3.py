import pickle,statistics as st,collections,json
R=pickle.load(open('/tmp/claude-0/s/446207330628/scratchpad/motor/pr/real.pkl','rb')); num=lambda x: x if isinstance(x,(int,float)) and x==x else None
O=collections.defaultdict(dict)
for r in R:
    cars=[]
    for k,v in r['D'].items():
        if not v['time'] or not v['sesT']: continue
        cum={};lt={};pit=set()
        for t,l,s,pi,po in zip(v['time'],v['lap'],v['sesT'],v['pin'] or [None]*999,v['pout'] or [None]*999):
            l=int(l)
            if num(s): cum[l]=s
            if num(t): lt[l]=t
            if num(pi) or num(po): pit.add(l)
        stn=v['stint'] or []; ls=[int(x) for x in v['lap']]
        for a,b,l in zip(stn,stn[1:],ls[1:]):
            if a!=b: pit.add(l); pit.add(l-1)
        cars.append((cum,lt,pit))
    if len(cars)<10: continue
    n=max(max(c[0],default=0) for c in cars); ms={l:st.median([c[1][l] for c in cars if l in c[1]] or [999]) for l in range(1,n+1)}; ref=st.median(ms.values())*1.07; ov=gr=0
    for l in range(2,n+1):
        if ms[l]>ref or ms[l-1]>ref: continue
        gr+=1; ok=[c for c in cars if l in c[0] and l-1 in c[0] and l not in c[2] and l in c[1] and c[1][l]<ms[l]*1.12]
        for i in range(len(ok)):
            for j in range(i+1,len(ok)):
                if (ok[i][0][l-1]-ok[j][0][l-1])*(ok[i][0][l]-ok[j][0][l])<0: ov+=1
    wet=sum(1 for v in r['D'].values() for c in (v['compound'] or []) if c in('INTERMEDIATE','WET'))/max(1,sum(len(v['compound'] or []) for v in r['D'].values()))
    O[r['date']][r['y']]=(round(ov*n/max(1,gr)),wet>.1)
tot=collections.defaultdict(list)
for g,d in sorted(O.items()):
    print(g,' '.join(f"{y}:{v[0]}{'*' if v[1] else ''}" for y,v in sorted(d.items())))
    for y,v in d.items():
        if not v[1]: tot[y].append(v[0])
print({y:round(st.mean(v)) for y,v in sorted(tot.items())}); json.dump(O,open('/tmp/claude-0/s/446207330628/scratchpad/motor/pr/realov.json','w'))
