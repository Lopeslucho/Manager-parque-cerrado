import re,sys,statistics as st,collections
G=collections.defaultdict(list)
for f in sys.argv[1:]:
    for l in open(f):
        m=re.match(r'^(\S+)\s+(prolijo|dejado|manirroto)\s+s(\d+) · ([\d-]+)',l)
        if m: G[m[1],m[2]].append([int(x) for x in m[4].split('-')])
for k,v in G.items():
    w=[st.mean(r[3:6]) for r in v if len(r)>=6]; n=len(v[0]); print(*k,'n',len(v),'por año',[round(st.mean(r[i] for r in v if len(r)>i),1) for i in range(n)],'| 2029-31: %.1f ±%.1f'%(st.mean(w),st.stdev(w)/len(w)**.5 if len(w)>1 else 0))
