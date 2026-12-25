import pickle,collections,statistics as st
R=pickle.load(open('/tmp/claude-0/s/446207330628/scratchpad/motor/pr/real.pkl','rb')); A=collections.defaultdict(list)
for r in R:
    c=collections.Counter(x for v in r['D'].values() for x in (v['compound'] or [])); w=c['WET']+c['INTERMEDIATE']; t=sum(c.values()); N=max(max(map(int,v['lap'])) for v in r['D'].values() if v['lap'])
    S=lambda ch: any(ch in str(s) for v in r['D'].values() for s in (v['status'] or []))
    act=[max(map(int,v['lap'])) if v['lap'] else 0 for v in r['D'].values()]; dn=sum(1 for x in act if x<N-3 and x<N*.97 ); k='agua' if w/max(1,t)>=.02 else 'seco'
    if k=='agua' and w/t<.2: k='agua<20%'
    for q in (k,): A[q].append((dn,S('4'),S('6'),S('5'),len(r['D'])))
for k,v in A.items(): print(k,len(v),'aband %.2f'%st.mean(x[0] for x in v),'SC %.2f VSC %.2f roja %.2f autos %.1f'%tuple(st.mean(x[i] for x in v) for i in(1,2,3,4)))
