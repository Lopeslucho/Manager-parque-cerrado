import pickle,collections,statistics as st
R=pickle.load(open('pr/real.pkl','rb')); print(len(R), R[0].keys(), next(iter(R[0]['D'].values())).keys())
yr=collections.Counter(r['y'] for r in R); print(yr)
n=lambda x: x if isinstance(x,(int,float)) and x==x else None
W=('INTERMEDIATE','WET'); wet=0
for r in R:
    D={k:v for k,v in r['D'].items() if v['time'] and v['compound']}
    L=collections.defaultdict(list); T={}
    for k,v in D.items():
        for l,c,s,x in zip(v['lap'],v['compound'],v['sesT'] or [None]*999,v['status'] or [None]*999):
            L[int(l)].append((c,str(x)))
            if n(s): T.setdefault(int(l),[]).append(s)
    if not L: continue
    N=max(L); sh={l:sum(c in W for c,_ in L[l])/len(L[l]) for l in L}; tot=sum(c in W for l in L for c,_ in L[l]); al=sum(len(L[l]) for l in L)
    if tot/al<0.02: continue
    wet+=1; t0=min(T.get(1,[0])); seg=[]; cur=None
    for l in range(1,N+1):
        k='A' if sh.get(l,0)>.6 else 's' if sh.get(l,0)<.25 else 'm'
        if k!=cur: seg.append([k,l,l]); cur=k
        seg[-1][2]=l
    f=lambda l: (min(T.get(l,[t0]))-t0)/60
    sc=''.join('R' if any('5' in s for _,s in L[l]) else 'S' if any('4' in s for _,s in L[l]) else '.' for l in range(1,N+1))
    print(r['y'],r['date'] if 'date' in r else '',r['gp'][:14],N,'agua %.0f%%'%(100*tot/al),' '.join(f"{k}{a}-{b}({f(a):.0f}-{f(b):.0f}')" for k,a,b in seg),sc[:70])
print('con agua',wet,'de',len(R))
