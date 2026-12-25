import pickle,collections,statistics as st,sys
R=pickle.load(open('/tmp/claude-0/s/446207330628/scratchpad/motor/pr/real.pkl','rb'))
def ana(D,k):
    # D: drv -> {lap:(sesT,time,pit,green)}
    N=max(max(d) for d in D.values()); sw=0; yo=0; pairs=collections.Counter(); conv=collections.Counter(); last={}; first=0; dv=[]; fast=[0,0]
    for n in range(1,N):
        S=sorted((D[i][n][0],i) for i in D if n in D[i] and n+1 in D[i]); med=st.median([D[i][n+1][1] for _,i in S]) if len(S)>5 else None
        if not med: continue
        for x in range(len(S)):
            for y in range(x+1,min(len(S),x+6)):
                (ta,a),(tc,c)=S[x],S[y]; A,C=D[a][n+1],D[c][n+1]
                if D[a][n][2] or D[c][n][2] or A[2] or C[2] or not(A[3] and C[3]) : continue
                if A[1]>med+4*k or C[1]>med+4*k: continue
                g=tc-ta; p=C[0]<A[0]; 
                if y==x+1 and n>=2 and n+1<N:
                    b=0 if g<.5 else 1 if g<1 else 2 if g<1.5 else 3 if g<2.5 else 9; 
                    if b<9: pairs[b]+=1; conv[b]+=p
                if p:
                    if n<3: first+=1; continue
                    sw+=1; key=tuple(sorted((a,c))); 
                    if n-last.get(key,-9)<=4: yo+=1
                    last[key]=n
    return dict(sw=sw,yo=yo,first=first,pairs=[pairs[b] for b in range(4)],conv=[conv[b] for b in range(4)])
def real(r):
    D={}
    for k,v in r['D'].items():
        if not v['time']: continue
        d={}
        for i,l in enumerate(v['lap']):
            t=v['time'][i]; s=v['sesT'][i]
            if not isinstance(t,(int,float)) or t!=t or not isinstance(s,(int,float)) or s!=s: continue
            g=v['status'][i] in('1','2',1,2,'12','21'); pit=v['pin'][i] not in(None,'None') or v['pout'][i] not in(None,'None'); d[int(l)]=(s,t,pit,g)
        if d: D[k]=d
    return ana(D,(r['q'] or 85)/85)
if __name__=='__main__':
    T=collections.defaultdict(list)
    for r in R:
        try: a=real(r)
        except Exception as e: continue
        T['2026' if r['y']==2026 else '22-25' if r['y']>2021 else '19-21'].append(a)
        if r['gp'].split()[0] in('Las','Italian','Azerbaijan','Belgian','Mexico','Chinese','Barcelona','Hungarian') and r['y']>=2023: print(r['y'],r['gp'][:14],a)
    for k,l in T.items(): 
        P=[sum(x['pairs'][b] for x in l) for b in range(4)]; C=[sum(x['conv'][b] for x in l) for b in range(4)]
        print(k,len(l),'sw/carrera',round(sum(x['sw'] for x in l)/len(l),1),'vuelta y vuelta %',round(100*sum(x['yo'] for x in l)/sum(x['sw'] for x in l)),'pares/carr',[round(p/len(l)) for p in P],'conv %',[round(100*c/p,1) for c,p in zip(C,P)])
