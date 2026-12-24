# cuadros climáticos de Wikipedia (normales de estación)
import subprocess,json,re,time,os,sys
from html.parser import HTMLParser
D='/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/wiki/'
A={'albert-park':'Melbourne','shanghai':'Shanghai','suzuka':'Tsu,_Mie','bahrain':'Manama|Geography_of_Bahrain','jeddah':'Jeddah','miami':'Miami','montreal':'Montreal','monaco':'Monaco','barcelona':'Granollers|Sabadell|Barcelona','red-bull-ring':'Zeltweg|Spielberg,_Styria|Knittelfeld','silverstone':'Silverstone|Northampton|Milton_Keynes','spa':'Spa,_Belgium|Malmedy|Stavelot|Liège','hungaroring':'Budapest','zandvoort':'Zandvoort|Haarlem|Amsterdam','monza':'Monza','x-milan':'Milan','x-bologna':'Bologna','x-joburg':'Johannesburg','x-lisbon':'Lisbon','x-melb':'Climate_of_Melbourne','madring':'Madrid','baku':'Baku','singapore':'Climate_of_Singapore|Geography_of_Singapore','cota':'Austin,_Texas','mexico':'Mexico_City','interlagos':'São_Paulo','las-vegas':'Las_Vegas','lusail':'Doha','yas-marina':'Abu_Dhabi','portimao':'Faro,_Portugal','istanbul':'Istanbul','imola':'Imola|Bologna','paul-ricard':'Le_Castellet,_Var|Toulon','hockenheim':'Hockenheim|Mannheim|Heidelberg','nurburgring':'Nürburg|Adenau','sepang':'Sepang|Kuala_Lumpur_International_Airport|Kuala_Lumpur','buenos-aires':'Buenos_Aires','kyalami':'Midrand|Johannesburg','estoril':'Cascais|Lisbon','mugello':'Scarperia_e_San_Piero|Florence','magny-cours':'Nevers|Magny-Cours|Bourges|Moulins,_Allier','indianapolis':'Indianapolis'}
class T(HTMLParser):
    def __init__(s): super().__init__(); s.rows=[]; s.c=None; s.sk=0
    def handle_starttag(s,t,a):
        if t=='tr': s.rows.append([])
        if t in('td','th') and s.rows: s.rows[-1].append(''); s.c=1
        if t in('style','sup','script'): s.sk+=1
        if t=='br' and s.c and s.rows and s.rows[-1]: s.rows[-1][-1]+=' '
    def handle_endtag(s,t):
        if t in('style','sup','script'): s.sk=max(0,s.sk-1)
    def handle_data(s,d):
        if s.c and not s.sk and s.rows and s.rows[-1]: s.rows[-1][-1]+=d
def num(x):
    x=x.replace('−','-').replace('\xa0',' ').strip(); return x
out={}
for c,al in A.items():
    for a in al.split('|'):
        f=D+'c_'+re.sub(r'\W','_',a)+'.html'
        if not os.path.exists(f):
            subprocess.run(['curl','-s','-L','-m','60','-o',f,'https://en.wikipedia.org/wiki/'+a]); time.sleep(1)
        h=open(f,encoding='utf-8',errors='replace').read()
        i=[m.start() for m in re.finditer(r'Climate data for',h)]
        if not i: continue
        s=h[i[0]-200:]; s=s[:s.find('</table>')+8]
        p=T(); p.feed(s); R={}
        title=' '.join(p.rows[0]) if p.rows else ''
        for r in p.rows:
            if len(r)>=13:
                k=r[0].strip().lower(); R[k]=[num(x) for x in r[1:13]]
        out[c]=dict(art=a,title=title.strip()[:110],rows=R); break
    else: out[c]=None
json.dump(out,open(D+'boxes.json','w'),ensure_ascii=False,indent=0)

import re as _r
def f1(x):
    m=_r.search(r'-?\d+(\.\d+)?',x.replace(',','')); return float(m.group()) if m else None
for c,v in out.items():
    if not v: print(c,'---'); continue
    R=v['rows']; g=lambda *ks: next((( [f1(x) for x in R[k]],k) for k in R if any(k.startswith(q) for q in ks)),(None,''))
    far='°f (' in ' '.join(R)
    mx,_=g('mean daily maximum'); mn,_=g('mean daily minimum'); rd,rk=next(((x,k) for q in ('average precipitation days','average rainy days','average rainfall days') for x,k in [g(q)] if x),(None,'')); h,_=g('average relative humidity','average afternoon relative'); mm,_=g('average precipitation mm','average rainfall mm')
    if far:
        mx=[round((x-32)/1.8,1) for x in mx]; mn=[round((x-32)/1.8,1) for x in mn]
    v['d']=dict(mx=mx,mn=mn,rd=rd,rk=rk,h=h,mm=mm)
    print(c,v['art'],'|',rk[-14:],'|mx',mx,'|mn',mn,'|rd',rd,'|h',h)
json.dump(out,open(D+'boxes.json','w'),ensure_ascii=False,indent=0)
