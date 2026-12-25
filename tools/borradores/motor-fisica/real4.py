import pickle,collections
R=pickle.load(open('pr/real.pkl','rb')); A=collections.defaultdict(list); num=lambda x: x if isinstance(x,(int,float)) and x==x else None; out=[]
for r in R:
    D={k:v for k,v in r['D'].items() if v['time'] and v['status'] and v['pos']}
    if len(D)<8: continue
    L=collections.defaultdict(dict); ST=collections.defaultdict(list); C={}
    for k,v in D.items():
        for l,p,s,c in zip(v['lap'],v['pos'],v['status'],v['compound']):
            l=int(l); ST[l].append(str(s)); C[(k,l)]=c
            if num(p): L[l][int(p)]=k
    N=max(L); any5=lambda l: any('5' in s for s in ST[l]); l=1
    while l<N:
        if any5(l) and l>=1:
            e=l
            while e<N and any5(e+1): e+=1
            a=L[max(1,l-1)] if l>1 else L[1]; 
            # orden al relanzar: el de la última vuelta con roja
            b=L[e]; lead=b.get(1); wet=any(C.get((k,e+1)) in('INTERMEDIATE','WET') for k in D)
            if e+2<=N and lead:
                g='lluvia' if wet else 'seco'; f1=L[e+1].get(1)==lead; f3=L[min(N,e+3)].get(1)==lead; w=L[N].get(1)==lead
                A[g+' lider +1'].append(f1); A[g+' lider +3'].append(f3); A[g+' gana'].append(w)
                inv={v:k for k,v in L[e+1].items()}; mv=[abs(inv[x]-p) for p,x in b.items() if x in inv]; A[g+' mov medio vuelta'].append(sum(mv)/max(1,len(mv)))
                sc=any('4' in s for s in ST[e+1]); A[g+' SC al relanzar'].append(sc); out.append((r['y'],r['gp'][:16],l,e,N,g,lead,L[e+1].get(1),L[N].get(1),'SC' if sc else '',C.get((lead,e)),C.get((lead,e+1))))
            l=e
        l+=1
for k in sorted(A): v=A[k]; print(k,round(sum(v)/len(v),2),'n',len(v))
for o in out: print(*o)
