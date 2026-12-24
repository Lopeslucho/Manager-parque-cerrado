import json,os,csv,glob,statistics as st
from collections import defaultdict
T='/tmp/claude-0/s/446207330628/scratchpad/historia/ti/'; F='/tmp/claude-0/s/446207330628/scratchpad/circuitos/f1db/'
import datetime as dt
R={r['date']:r for r in csv.DictReader(open(F+'f1db-races.csv',encoding='utf-8'))}
fl=lambda x: x if isinstance(x,(int,float)) else None
O=defaultdict(dict)
for y in range(2019,2027):
    for gp in sorted(os.listdir(T+str(y))):
        fs=glob.glob(glob.escape(T+f'{y}/{gp}/Race')+'/*/laptimes.json')
        if not fs: continue
        D={}
        for f in fs:
            j=json.load(open(f))
            if all(z in j for z in('lSD','lap','status','time','pin','pout','s1','vst','wTT','wAT','compound')) and j['lap']: D[f.split('/')[-2]]=j
        if not D: print('vacío',y,gp); continue
        d=min(x for v in D.values() for x in v['lSD'] if x and x!='None')[:10]
        r=R.get(d) or R.get((dt.date.fromisoformat(d)+dt.timedelta(days=1)).isoformat()) or R.get((dt.date.fromisoformat(d)-dt.timedelta(days=1)).isoformat())
        if not r: print('sin carrera',y,gp,d); continue
        cid=r['circuitId']+('-ext' if r['grandPrixId']=='sakhir' else '')
        key=f"{y}{'b' if y in O[cid] else ''}"; key=y+(.5 if y in O[cid] else 0)
        # estados por vuelta (unión de pilotos); eventos por tramo contiguo
        S=defaultdict(set)
        for v in D.values():
            for n,s in zip(v['lap'],v['status']): S[int(n)]|=set(str(s))
        def runs(ch):
            on=[n for n in sorted(S) if S[n]&ch]; return sum(1 for n in on if n-1 not in on)
        sc=runs({'4'}); vs=runs({'6'}); rd=runs({'5'})
        L={k:{int(n):fl(t) for n,t in zip(v['lap'],v['time']) if fl(t)} for k,v in D.items()}
        med={n:st.median(q) for n in S for q in [[L[k][n] for k in L if n in L[k]]] if len(q)>=5}
        ok=[med[n] for n in med if not S[n]&set('4567')]
        base=st.median(sorted(ok)[:max(5,len(ok)//2)]) if ok else 0
        loss=[];lane=[]
        for k,v in D.items():
            t=L[k]
            po={int(n):fl(x) for n,x in zip(v['lap'],v['pout'])}; pi={int(n):fl(x) for n,x in zip(v['lap'],v['pin'])}
            wet={int(n):c for n,c in zip(v['lap'],v['compound'])}
            for n in pi:
                if pi[n] is None or po.get(n+1) is None: continue
                ln=po[n+1]-pi[n]
                if ln>45 or ln<10: continue
                if any((S.get(m,set())&set('4567')) or med.get(m,999)>base*1.045 for m in range(n-3,n+5)): continue
                if wet.get(n) in('WET','INTERMEDIATE') or wet.get(n+1) in('WET','INTERMEDIATE'): continue
                pre=[t[m] for m in(n-3,n-2,n-1) if m in t]; post=[t[m] for m in(n+2,n+3,n+4) if m in t]
                if len(pre)<2 or len(post)<2 or n not in t or n+1 not in t or max(pre+post)>base*1.05: continue
                lane.append(ln); loss.append(t[n]+t[n+1]-st.mean(pre)-st.mean(post))
        # parada limpia: percentil 40 descarta las lentas (≈2,5 s detenido)
        q=sorted(loss); l40=q[int(len(q)*.4)] if len(q)>=5 else None
        lq=sorted(lane); ln40=lq[int(len(lq)*.4)] if len(lq)>=5 else None
        sec=[];tr=[]
        for k,v in D.items():
            for i,n in enumerate(v['lap']):
                a,b,c,tt=(fl(v[z][i]) for z in('s1','s2','s3','time'))
                if a and b and c and tt and not fl(v['pout'][i]) and not fl(v['pin'][i]): sec.append((tt,a/tt,b/tt,c/tt))
                if fl(v['vst'][i]): tr.append(v['vst'][i])
        sec.sort(); sec=sec[:max(30,len(sec)//10)]; tr.sort()
        wt=[fl(x) for v in D.values() for x in v['wTT']]; wa=[fl(x) for v in D.values() for x in v['wAT']]
        wt=[x for x in wt if x is not None]; wa=[x for x in wa if x is not None]
        O[cid][key]=dict(gp=gp,sc=sc,vsc=vs,red=rd,loss=l40,n=len(q),lane=ln40,sec=[round(st.median(s[i] for s in sec),3) for i in(1,2,3)] if sec else None,trap=tr[int(len(tr)*.98)] if tr else None,air=max(wa) if wa else None,trk=max(wt) if wt else None,laps=max(S))
json.dump(O,open('/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/ti_circ.json','w'))
for c,v in sorted(O.items()):
    n=len(v); print(f"{c:15s} n{n} SC{sum(x['sc']>0 for x in v.values())} V{sum(x['vsc']>0 for x in v.values())} R{sum(x['red']>0 for x in v.values())} |",' '.join(f"{y-2000:g}:{x['loss'] and round(x['loss'],1)}({x['n']})/{x['lane'] and round(x['lane'],1)}" for y,x in sorted(v.items()) if y>=2022))
