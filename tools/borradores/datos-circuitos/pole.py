import json,glob,math,statistics as st
from collections import defaultdict
D='/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/of1/'
N={}
for y in(2024,2025,2026):
    for s in json.load(open(D+f'sessions_{y}.json')): N[str(s['session_key'])]=(s['circuit_short_name'],y)
out={}
for g in sorted(glob.glob(D+'grid_*.json')):
    k=g.split('_')[-1][:-5]; P=defaultdict(list)
    for r in json.load(open(g)):
        if r['x'] or r['y']: P[r['driver_number']].append((r['date'],r['x']/10,r['y']/10))
    for d in P: P[d].sort()
    S={d:(st.median(p[1] for p in v[:6]),st.median(p[2] for p in v[:6])) for d,v in P.items() if len(v)>25}
    # dirección: desplazamiento de autos en los primeros ~150 m
    dx=[];dy=[]
    for d,v in P.items():
        if d not in S: continue
        for p in v:
            q=(p[1]-S[d][0],p[2]-S[d][1]); m=math.hypot(*q)
            if 60<m<130: dx.append(q[0]/m); dy.append(q[1]/m); break
    if not dx: print(N[k],'sin datos'); continue
    ux,uy=st.median(dx),st.median(dy); n=math.hypot(ux,uy); ux/=n; uy/=n
    A=sorted(((x*ux+y*uy,-x*uy+y*ux,d) for d,(x,y) in S.items()),reverse=True)
    # lateral respecto de recta ajustada: comparar filas alternadas
    A=A[:12]; a0=A[0][0]; odd=st.mean(p[1] for p in A[0:6:2]); ev=st.mean(p[1] for p in A[1:6:2]); gap=st.median(A[i][0]-A[i+1][0] for i in range(len(A)-1))
    # giro en la primera curva: signo del cambio de rumbo de la primera curva >35°
    v=P[A[0][2]]; h0=math.atan2(uy,ux); turn=None; dist=0
    for i in range(1,len(v)):
        e=math.hypot(v[i][1]-v[i-1][1],v[i][2]-v[i-1][2]); dist+=e
        if e>3:
            h=(math.atan2(v[i][2]-v[i-1][2],v[i][1]-v[i-1][1])-h0+math.pi)%(2*math.pi)-math.pi
            if abs(h)>.45: turn=('izq' if h>0 else 'der',round(dist)); break
    print(N[k],'P1',A[0][2],'lado','IZQ' if odd>ev else 'DER','sep %.1f m'%abs(odd-ev),'fila %.1f'%gap,'primer giro',turn)
