# salt.py archivos: lista de saltos de 5+ y puestos por año de cada equipo
import re,sys
runs=[];cur=None
for f in sys.argv[1:]:
    for l in open(f):
        m=re.match(r'^(\d{4}) · ',l)
        if m:
            if m[1]=='2026': cur=[];runs.append(cur)
        if l.startswith('  equipos'): cur.append({x.split()[0]:(i+1,int(x.split()[1])) for i,x in enumerate(l[9:].strip().split(' · '))})
up=dn=0
for k,r in enumerate(runs):
    for i in range(len(r)-1):
        for t in r[i]:
            if t in r[i+1]:
                d=r[i+1][t][0]-r[i][t][0]
                if abs(d)>=5: print(f'corrida {k} {2026+i}-{2027+i} {t} {r[i][t]} → {r[i+1][t]}'); up+=d<0; dn+=d>0
    last=[t for t in r[0]]; print('  ',k,' '.join(f"{t[:6]}:"+'/'.join(str(y[t][0]) if t in y else '-' for y in r) for t in last))
print('suben',up,'bajan',dn)
