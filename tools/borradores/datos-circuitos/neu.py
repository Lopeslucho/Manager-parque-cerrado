import json,statistics as st
D='/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/'
O=json.load(open(D+'ti_circ.json'))
M={'austin':'cota','catalunya':'barcelona','hockenheimring':'hockenheim','marina-bay':'singapore','melbourne':'albert-park','mexico-city':'mexico','spa-francorchamps':'spa','spielberg':'red-bull-ring'}
N={'Las Vegas':'las-vegas','Lusail':'lusail'}
# F1.com «Need to know»: SC %, VSC %, ediciones, última edición incluida
F={'las-vegas':(33,67,3,2025),'lusail':(75,50,4,2025),'mexico':(60,60,5,2025),'interlagos':(86,57,7,2025),'zandvoort':(60,60,5,2025),'suzuka':(50,33,6,2025),'red-bull-ring':(50,40,10,2025),'spa':(50,0,8,2025),'shanghai':(50,50,4,2025),'yas-marina':(38,50,8,2024),'monaco':(43,29,7,2024),'cota':(29,29,7,2024),'miami':(67,67,3,2024),'silverstone':(88,13,8,2024),'barcelona':(38,25,8,2024),'albert-park':(50,67,6,2024),'imola':(75,25,4,2024),'singapore':(83,33,6,2024)}
out={}
for c0,v in sorted(O.items()):
    c=M.get(c0,c0); v={float(k):x for k,x in v.items()}
    if c in('bahrain-ext','sirius'): continue
    t=[sum(x[z]>0 for x in v.values()) for z in('sc','vsc','red')]+[len(v)]
    if c in F:
        a,b,n,l=F[c]; add=[x for y,x in v.items() if y>=l+1]
        k=[round(a*n/100)+sum(x['sc']>0 for x in add),round(b*n/100)+sum(x['vsc']>0 for x in add),n+len(add)]; src='F1.com'
    else: k=[t[0],t[1],t[3]]; src='TI'
    out[c]=dict(sc=(k[0],k[2]),vsc=(k[1],k[2]),red=(t[2],t[3]))
    print(f"{c:14s} TI {t[0]}/{t[3]} v{t[1]} r{t[2]} | {src} sc{out[c]['sc']} vsc{out[c]['vsc']}",'| 25-26:',{int(y):(x['sc'],x['vsc'],x['red']) for y,x in v.items() if y>=2025})
json.dump(out,open(D+'neu.json','w'))
