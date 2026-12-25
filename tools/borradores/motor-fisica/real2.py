import pickle,statistics as st,collections
R=pickle.load(open('/tmp/claude-0/s/446207330628/scratchpad/motor/pr/real.pkl','rb'))
num=lambda x: x if isinstance(x,(int,float)) and x==x else None
NUM={'HAM':44,'VER':33,'LEC':16,'BOT':77,'NOR':4,'RUS':63,'PIA':81,'SAI':55,'PER':11,'GAS':10,'STR':18,'VET':5,'ALB':23,'HUL':27,'ANT':12,'OCO':31,'RIC':3,'MAG':20,'RAI':7}
for y in(2022,2023,2024,2025): NUM[(y,'VER')]=1
A=collections.defaultdict(list); V=[];S=[];wet=[];lead=collections.Counter()
import re
for r in R:
    D={k:v for k,v in r['D'].items() if v['time'] and v['status'] and v['pos']}; pole=None
    if r['cal']:
        p=[x for x in r['cal']['result'] if x[2]==1]; 
        last=p[0][0].split('-')[-1] if p else None
        r['polename']=p[0] if p else None
    for k,v in D.items():
        if r['pole'] and str((v['dNum'] or [NUM.get((r['y'],k)) or NUM.get(k)])[0])==r['pole']: pole=k
    if len(D)<8: continue
    L=collections.defaultdict(dict); T=collections.defaultdict(dict); ST=collections.defaultdict(list); PIN=collections.defaultdict(set); C={}
    for k,v in D.items():
        gl=[t for t,s in zip(v['time'],v['status']) if num(t) and str(s)=='1']; g=st.median(gl) if len(gl)>8 else None
        for t,l,p,s,pin,c in zip(v['time'],v['lap'],v['pos'],v['status'],v['pin'] or [None]*999,v['compound']):
            l=int(l); s=str(s)
            if num(p): L[l][int(p)]=k
            ST[l].append(s)
            if num(pin): PIN[l].add(k)
            C[(k,l)]=c
            if g and num(t) and not num(pin):
                if s=='6': V.append(t/g)
                if s=='4': S.append(t/g)
        ws=[(t,c) for t,c,s in zip(v['time'],v['compound'],v['status']) if num(t) and c in('INTERMEDIATE','WET') and s=='1']
        r.setdefault('wetl',[]).extend(ws); r.setdefault('nl',[]).append(len(v['time'])); r.setdefault('dryl',[]).extend(t for t,c,s in zip(v['time'],v['compound'],v['status']) if num(t) and c in('SOFT','MEDIUM','HARD') and s=='1')
    N=max(L) if L else 0; win=L[N].get(1)
    if r['cal'] and r['polename']:
        nm=r['polename'][0]; code={'george-russell':'RUS','andrea-kimi-antonelli':'ANT','kimi-antonelli':'ANT','charles-leclerc':'LEC','lewis-hamilton':'HAM','max-verstappen':'VER','lando-norris':'NOR','oscar-piastri':'PIA'}.get(nm); pole=code
        if not code: print('?',nm)
    st_any=lambda l:''.join(ST[l]); sc=any('4' in st_any(l) for l in L); red=any('5' in st_any(l) for l in L); y=r['y']; g='2026' if y==2026 else '2019-25'; rain=len(r['wetl'])>0.1*sum(r['nl'])
    if pole and win and not rain:
        A[g+' pole lidera v1'].append(L[1].get(1)==pole); A[g+' pole gana'].append(win==pole); A[g+(' pole gana con roja' if red else ' pole gana con SC' if sc else ' pole gana limpia')].append(win==pole); 
        if L[1].get(1)==pole: A[g+' lidera v1 y gana'].append(win==pole)
        else: A[g+' no lidera v1 y gana'].append(win==pole)
    if win and not rain:
        l=2
        while l<N:
            if '4' in st_any(l) and '4' not in st_any(l-1) and l>2:
                e=l
                while e<N and '4' in st_any(e): e+=1
                a=[L[l-1].get(i) for i in range(1,7)]; b=L[min(N,e)]; inv={v:k for k,v in b.items()}
                if a[0] and not any('5' in st_any(x) for x in range(l,e+1)):
                    pits=lambda k: any(k in PIN[x] for x in range(l,e+1)); A[g+' SC: líder para'].append(pits(a[0])); A[g+' SC: 2º-6º paran'].extend(pits(k) for k in a[1:] if k); A[g+' SC: líder sale 1º'].append(inv.get(a[0])==1); A[g+' SC: líder gana'].append(win==a[0]); A[g+' SC: vueltas'].append(e-l)
                l=e
            l+=1
    A[g+' roja'].append(red); A[g+(' roja seco' if not rain else ' roja lluvia')].append(red); A[g+' SC'].append(sc); A[g+' lluvia'].append(rain)
    if r['q'] and r['wetl']:
        i=[t for t,c in r['wetl'] if c=='INTERMEDIATE']; w=[t for t,c in r['wetl'] if c=='WET']; nd=len(r['dryl'])
        if i and len(i)>60: wet.append((y,r['gp'][:14],round(min(i)/r['q'],3),round(st.median(i)/r['q'],3),round(min(w)/r['q'],3) if len(w)>20 else None,len(i),nd))
for k in sorted(A): v=A[k]; print(k,round(sum(v)/len(v),3),'n',len(v))
q=lambda x,p: round(sorted(x)[int(p*(len(x)-1))],3)
print('VSC vuelta/verde p10,50,90',[q(V,p) for p in(.1,.5,.9)],len(V),'SC',[q(S,p) for p in(.1,.5,.9)],len(S))
print('mojadas: año, gp, mejor inter/pole seca del finde, mediana inter/pole, mejor lluvia, vueltas inter, vueltas seco'); [print(x) for x in wet]
