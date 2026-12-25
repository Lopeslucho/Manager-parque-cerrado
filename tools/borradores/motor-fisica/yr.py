import json,glob,collections,statistics as st
A={'sauber':'S','alfa':'S','audi':'S','renault':'R','alpine':'R','toro_rosso':'T','alphatauri':'T','rb':'T','force_india':'F','racing_point':'F','aston_martin':'F'}
Y=collections.defaultdict(lambda: collections.defaultdict(list)); seen=set()
def sec(x): m,s=x.split(':') if ':' in x else (0,x); return int(m)*60+float(s)
R=collections.defaultdict(list)
for f in glob.glob('jol/q_*.json'):
    try: d=json.load(open(f))
    except Exception: print('mal',f); continue
    for r in d['MRData']['RaceTable']['Races']:
        for x in r['QualifyingResults']: R[(int(r['season']),int(r['round']))].append(x)
for (y,_),L in R.items():
    T={}
    for x in L:
        t=[sec(x[k]) for k in('Q1','Q2','Q3') if x.get(k)]
        if t: c=A.get(x['Constructor']['constructorId'],x['Constructor']['constructorId']); T[c]=min(T.get(c,9e9),min(t))
    if len(T)<9: continue
    b=min(T.values()); m=st.median(T.values())
    if b<50: continue
    for c,v in T.items():
        if v<b*1.07: Y[y][c].append((v/b-1)*100)
P={y:{c:st.median(v) for c,v in T.items()} for y,T in Y.items()}
for y in sorted(P):
    a=sorted(P[y].values()); print(y,[round(a[i]-a[0],2) for i in (1,3,4,5,6,8,min(10,len(a)-1))],end=' ')
    if y+1 in P: d=[(P[y+1][t]-st.median(P[y+1].values()))-(P[y][t]-st.median(P[y].values())) for t in P[y] if t in P[y+1]]; print('sd cambio %.2f'%st.pstdev(d))
    else: print()
print('correlación de año a año y dispersión (sin el último):')
def corr(a,b):
    ma,mb=st.mean(a),st.mean(b); return sum((x-ma)*(y-mb) for x,y in zip(a,b))/ (sum((x-ma)**2 for x in a)*sum((y-mb)**2 for y in b))**.5
c=[]
for y in sorted(P):
    if y+1 in P:
        k=[t for t in P[y] if t in P[y+1]]; r=corr([P[y][t] for t in k],[P[y+1][t] for t in k]); c.append(r); print(y,round(r,2),'sd',round(st.pstdev(P[y].values()),2),end=' · ')
print('media',round(st.mean(c),2))
