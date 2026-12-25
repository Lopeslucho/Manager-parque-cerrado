import json,glob,collections,statistics as st
def sec(t):
    if not t: return None
    a=t.split(':'); return float(a[0])*60+float(a[1]) if len(a)==2 else float(a[0])
def load(y):
    Q=collections.defaultdict(list)
    for f in sorted(glob.glob(f'/tmp/claude-0/s/446207330628/scratchpad/motor/jol/q_{y}_*.json')):
        for r in json.load(open(f))['MRData']['RaceTable']['Races']:
            for x in r['QualifyingResults']: Q[int(r['round']),r['Circuit']['circuitId']].append((int(x['position']),x['Driver'].get('code',x['Driver']['driverId']),x['Constructor']['constructorId'],sec(x.get('Q1')),sec(x.get('Q2')),sec(x.get('Q3'))))
    return Q
if __name__=='__main__':
  dry=json.load(open('/home/user/manager-parque-cerrado/src/core/data/json/calib2026.json')); drs={r['round'] for r in dry['races'] if r['quali']=='dry'}
  for y in (2026,2025):
    Q=load(y); ev12=[];ev23=[];gap=collections.defaultdict(list);mate=collections.defaultdict(list);tm=collections.defaultdict(list); best12=[];best23=[]
    for (r,c),L in sorted(Q.items()):
        if y==2026 and r not in drs: continue
        q=[min((x[3+k] for x in L if x[3+k]),default=None) for k in range(3)]
        if None in q or abs(q[2]/q[0]-1)>.03: continue
        L.sort(); pole=q[2]
        a=[(x[4]/x[3]-1)*100 for x in L if x[4] and x[3]]; b=[(x[5]/x[4]-1)*100 for x in L if x[5] and x[4]]; ev12.append(st.median(a)); ev23.append(st.median(b)); best12.append((q[1]/q[0]-1)*100); best23.append((q[2]/q[1]-1)*100)
        for i,x in enumerate(L): 
            t=x[5] or x[4] or x[3]
            if t: gap[i].append((t/pole-1)*100)
        T=collections.defaultdict(list)
        for x in L: T[x[2]].append(x)
        for k,v in T.items():
            if len(v)==2:
                seg=max(s for s in range(3) if v[0][3+s] and v[1][3+s]) if v[0][3] and v[1][3] else None
                if seg is not None: mate[k].append(abs(v[0][3+seg]/v[1][3+seg]-1)*100)
            m=[min((z[3+s] for z in v if z[3+s]),default=None) for s in range(3)]; s=max(i for i in range(3) if m[i]) if any(m) else 0
            if m[s]: tm[k].append((m[s]/q[s]-1)*100)
    n=len(ev12); print(y,'n',n,'Q1>Q2 %.2f Q2>Q3 %.2f (mediana por piloto)'%(st.mean(ev12),st.mean(ev23)),'mejor tiempo Q1>Q2 %.2f Q2>Q3 %.2f'%(st.mean(best12),st.mean(best23)))
    print(' curva',' '.join(f"P{i+1} {st.mean(gap[i]):.2f}/{st.median(gap[i]):.2f}" for i in (1,2,3,4,5,7,9,14,15,19,21) if gap[i]))
    print(' companero mediana', {k:(round(st.median(v),2),round(st.mean(v),2)) for k,v in mate.items()}); print(' equipo: media y desvio fecha a fecha',{k:(round(st.mean(v),2),round(st.pstdev(v),2)) for k,v in tm.items()})
