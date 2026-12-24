import json,re
D='/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/'
O=json.load(open(D+'ti_circ.json')); NE=json.load(open(D+'neu.json'))
M={'austin':'cota','catalunya':'barcelona','hockenheimring':'hockenheim','marina-bay':'singapore','melbourne':'albert-park','mexico-city':'mexico','spa-francorchamps':'spa','spielberg':'red-bull-ring'}
FO={'albert-park':19.3,'shanghai':23.67,'suzuka':23.75,'bahrain':22.9,'jeddah':19.2,'miami':18.8,'montreal':18.25,'monaco':19.9,'barcelona':23.0,'red-bull-ring':20.02,'silverstone':20.0,'spa':18.5,'hungaroring':20.6,'zandvoort':18.09,'monza':24.1,'madring':None,'baku':19.3,'singapore':22.4,'cota':19.9,'mexico':21.78,'interlagos':21.83,'las-vegas':19.96,'lusail':26.17,'yas-marina':21.8,'imola':28.2}
PI={'albert-park':21,'suzuka':22,'miami':20.5,'monaco':21,'barcelona':22,'red-bull-ring':20,'silverstone':20,'lusail':26.5,'spa':19,'hungaroring':21,'monza':23,'madring':25,'baku':19.5,'singapore':22,'cota':21.5,'las-vegas':21,'yas-marina':23,'interlagos':22.5,'mexico':22}
SINCE={'zandvoort':2025,'singapore':2025,'silverstone':2023}
SKIP={('interlagos',2026),('montreal',2026),('spa',2025),('imola',2022)}
res={}
for c0,v in O.items():
    c=M.get(c0,c0); a=[(x['loss'],x['n']) for y,x in ((float(y),x) for y,x in v.items()) if y>=SINCE.get(c,2024) and x['loss'] and x['n']>=5 and (c,int(y)) not in SKIP]
    if a: res[c]=round(sum(l*min(n,25) for l,n in a)/sum(min(n,25) for l,n in a),1)
PIT={};PL={}
for c in list(FO)+['sepang']:
    ti=res.get(c); q=[]
    if c in FO and FO[c]: q.append((FO[c]-.2,1))
    if c in PI: q.append((PI[c]-.2,1))
    if ti: q.append((ti-.9,2 if c in('madring',) else 1))
    PIT[c]=round(sum(a*w for a,w in q)/sum(w for a,w in q),1); PL[c]=(FO.get(c),PI.get(c),ti)
json.dump(dict(PIT=PIT,PL=PL),open(D+'pitfin.json','w'))
p=D+'src/base.py'; s=open(p,encoding='utf-8').read()
old=eval(re.search(r'(?ms)^PIT=(\{.*?\})$',s)[1]); new=dict(old); new.update(PIT)
print({c:(old[c],new[c]) for c in new if abs(old[c]-new[c])>=.3})
s=re.sub(r'(?ms)^PIT=\{.*?\}$',lambda m:'PIT='+repr(new).replace(' ',''),s,count=1)
E19={'cota','barcelona','singapore','mexico','monaco'}  # ediciones 2019 sin datos en TI, sin bandera roja
SC={c:tuple(x['sc']) for c,x in NE.items()}; VS={c:tuple(x['vsc']) for c,x in NE.items()}; RF={c:(x['red'][0],x['red'][1]+(c in E19)) for c,x in NE.items()}
s=re.sub(r'(?ms)^# \(sc k,n\).*?^WALL=',lambda m:'# (ocurrencias, ediciones): SC y VSC de «Need to know» de F1.com + ediciones posteriores de TracingInsights (MIT/Apache); sin ficha, TracingInsights 2019-2026. Roja: TracingInsights 2019-2026\nSC='+repr(SC).replace(' ','')+'\nVS='+repr(VS).replace(' ','')+'\nRF='+repr(RF).replace(' ','')+'\nWALL=',s,count=1)
open(p,'w',encoding='utf-8').write(s)
q=D+'src/build.py'; b=open(q,encoding='utf-8').read()
b=b.replace('vscProb=post(V[c],.42,3)','vscProb=post(VS.get(c,(0,0)),.42,3)'); b=re.sub(r'(?ms)^def vsc\(\):.*?^V=vsc\(\)\n','',b); open(q,'w',encoding='utf-8').write(b)
print(PL)
