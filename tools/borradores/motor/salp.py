# salp.py nombre...: saltos de 5+ sin contar al equipo que maneja el bot del jugador (no invierte en el auto siguiente)
import re,sys,statistics as st
M='/tmp/claude-0/s/446207330628/scratchpad/motor/out/'
for n in sys.argv[1:]:
    runs=[]
    for f in (n+'.y1.txt',n+'.y2.txt'):
        for l in open(M+f):
            m=re.match(r'^(\d{4}) · ',l)
            if m: y=int(m[1]); (runs.append({}) if y==2026 else None)
            if l.startswith('  equipos'): runs[-1][y]=[{x.split()[0]:i+1 for i,x in enumerate(l[9:].strip().split(' · '))},None]
            if l.startswith('  jefe en'): runs[-1][y][1]=l.split()[2]
    tot=big=0; d=[]; t4=[]; mio=[0,0]
    for r in runs:
        for y in r:
            if y+1 not in r: continue
            a,b=r[y],r[y+1]; bot={a[1],b[1],r[y-1][1] if y-1 in r else None}; t4.append(sum(1 for t in a[0] if a[0][t]<=4 and b[0].get(t,99)<=4))
            for t in a[0]:
                if t not in b[0]: continue
                j=abs(a[0][t]-b[0][t])
                if t in bot: mio[0]+=1; mio[1]+=j>=5; continue
                tot+=1; big+=j>=5; d.append(j)
    print(n,'sin el equipo del bot: salto medio %.2f, de 5+ %.1f %% (%d de %d) · el del bot %d de %d · siguen entre los 4 %.2f'%(st.mean(d),100*big/tot,big,tot,mio[1],mio[0],st.mean(t4)))
