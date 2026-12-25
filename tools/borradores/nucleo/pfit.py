# pfit.py tanda1,tanda2 [exp] [--w]: objetivo de pases por pista (2026 real y 2019-25 llevado a 2026, mitad y mitad en logaritmo) y nuevo PASS_FIT
import json,sys,re,math,statistics as st
R='/home/user/manager-parque-cerrado/'; M='/tmp/claude-0/s/446207330628/scratchpad/motor/'
O=json.load(open(M+'pr/realov.json')); A={'albert-park':['australia'],'shanghai':['china'],'suzuka':['japan'],'miami':['miami'],'montreal':['canada'],'monaco':['monaco'],'barcelona':['barcelona-catalunya',('spain',2025)],'red-bull-ring':['austria','styria'],'silverstone':['great-britain','70th-anniversary'],'spa':['belgium'],'hungaroring':['hungary'],'zandvoort':['netherlands'],'monza':['italy'],'madring':[('spain',-2026)],'baku':['azerbaijan'],'bahrain':['bahrain'],'singapore':['singapore'],'cota':['united-states'],'mexico':['mexico'],'interlagos':['sao-paulo','brazil'],'las-vegas':['las-vegas'],'lusail':['qatar'],'yas-marina':['abu-dhabi'],'jeddah':['saudi-arabia'],'imola':['emilia-romagna']}
yr={2019:41,2020:34,2021:29,2022:46,2023:40,2024:34,2025:34,2026:46}; T={}
for i,gs in A.items():
    a=[];b=[]
    for g in gs:
        lim=None
        if isinstance(g,tuple): g,lim=g
        for y,v in O.get(g,{}).items():
            y=int(y)
            if v[1] or (lim and lim>0 and y>lim) or (lim and lim<0 and y!=-lim): continue
            (a if y==2026 else b).append(max(2,v[0])*46/yr[y])
    la=st.mean(map(math.log,a)) if a else None; lb=math.log(st.mean(b)) if b else None
    T[i]=math.exp((la+lb)/2 if a and b else (la if a else lb))
if '--sinpen' in sys.argv: T={i:v*0.88 for i,v in T.items()} # la tanda no tiene sanciones de grilla: 1,4 autos por carrera largan 4-15 puestos atrás y suman pases
sim={}
for t in sys.argv[1].split(','):
  for x in 'ab':
    for l in open(f'/tmp/claude-0/s/446207330628/scratchpad/nucleo/{t}.{x}.jsonl'): d=json.loads(l); sim.setdefault(d['id'],[]).append(d['ov'])
k=float(sys.argv[2]) if len(sys.argv)>2 and sys.argv[2][0]!='-' else 1.5; f=R+'src/core/engine/tune.ts'; s=open(f).read(); m=re.search(r"PASS_FIT: Record<string, number> = \{(.*?)\};",s,re.S); old={a:float(v) for a,v in re.findall(r"'?([a-z-]+)'?: ([\d.]+)",m.group(1))}
base=old if '--acum' in sys.argv else {}
new={i:round(min(3,max(.3,base.get(i,1)*(T[i]/max(2,st.mean(sim[i])))**k)),2) for i in sim}
print('pista: objetivo / simulado (factor actual → nuevo)'); print(' · '.join(f"{i} {T[i]:.0f}/{st.mean(sim[i]):.0f} ({old.get(i,1)} → {new[i]})" for i in sim)); print('media objetivo',round(sum(T[i] for i in sim)/len(sim),1),'sim',round(sum(st.mean(v) for v in sim.values())/len(sim),1))
if '--w' in sys.argv: open(f,'w').write(s[:m.start()]+'PASS_FIT: Record<string, number> = {\n  '+', '.join((f"'{i}'" if '-' in i else i)+f': {v}' for i,v in new.items())+',\n};'+s[m.end():])
