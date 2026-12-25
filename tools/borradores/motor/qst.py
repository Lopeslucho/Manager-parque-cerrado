import json,sys,collections,statistics as st
S=[json.loads(l) for f in sys.argv[1:] for l in open(f)]; gap=collections.defaultdict(list); mate=collections.defaultdict(list); tm=collections.defaultdict(list); e1=[];e2=[];b1=[];b2=[]; pol=collections.Counter(); ref=[]
for s in S:
    L=s['L']; q=[min((x[3+k] for x in L if x[3+k]),default=None) for k in range(3)]
    if None in q: continue
    p=L[0][5]; pol[L[0][2]]+=1; ref.append((p/s['ref']-1)*100)
    a=[(x[4]/x[3]-1)*100 for x in L if x[4] and x[3]]; b=[(x[5]/x[4]-1)*100 for x in L if x[5] and x[4]]; e1.append(st.median(a)); e2.append(st.median(b)); b1.append((q[1]/q[0]-1)*100); b2.append((q[2]/q[1]-1)*100)
    for i,x in enumerate(L):
        t=x[5] or x[4] or x[3]
        if t: gap[i].append((t/p-1)*100)
    T=collections.defaultdict(list)
    for x in L: T[x[2]].append(x)
    for k,v in T.items():
        c=[z for z in range(3) if v[0][3+z] and v[-1][3+z]]
        if len(v)==2 and c: mate[k].append(abs(v[0][3+c[-1]]/v[1][3+c[-1]]-1)*100)
        m=[min((z[3+w] for z in v if z[3+w]),default=None) for w in range(3)]; w=max([i for i in range(3) if m[i]],default=None)
        if w is not None: tm[k].append((m[w]/q[w]-1)*100)
big=('mercedes','ferrari','mclaren','redbull'); print(len(S),'Q1>Q2 %.2f(-0.60) Q2>Q3 %.2f(-0.36) mejor %.2f(-0.74) %.2f(-0.49)'%(st.mean(e1),st.mean(e2),st.mean(b1),st.mean(b2)),'pole/ref %.2f'%st.mean(ref),dict(pol))
R={1:.20,2:.37,3:.43,4:.54,5:.63,7:1.05,9:1.58,14:2.49,15:2.85,19:4.04,21:5.72}
print(' curva',' '.join(f"P{i+1} {st.mean(gap[i]):.2f}({R[i]:.2f})" for i in R if gap[i]))
print(' compañero mediana grandes %.2f(0.23) resto %.2f(0.40)'%(st.median([x for k in big for x in mate[k]]),st.median([x for k in mate if k not in big for x in mate[k]])),'| desvío equipo fecha a fecha grandes %.2f(0.29-0.37) resto %.2f(0.40-0.6)'%(st.mean(st.pstdev(tm[k]) for k in big if k!='mercedes'),st.mean(st.pstdev(tm[k]) for k in tm if k not in big)))
print(' equipos',{k:round(st.mean(v),2) for k,v in sorted(tm.items(),key=lambda z:st.mean(z[1]))})
