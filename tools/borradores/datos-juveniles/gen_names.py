import json,re,sys,unicodedata
R='/home/user/manager-parque-cerrado/src/core/data/json/'
def norm(s): return ''.join(c for c in unicodedata.normalize('NFD',s.lower().replace('ø','o').replace('ł','l').replace('đ','dj').replace('ı','i')) if unicodedata.category(c)!='Mn')
PREF=re.compile(r"^(Di|De|Du|Da|Van|Al|Bin|Ben|Bar|Le|Den|El)_|^García_Pintos$")
FOK={'Juan_Cruz','Juan_Martín','Juan_José','Juan_Pablo','Ana_Paula','Ana_María','María_José','María_Fernanda','Ana_Karina','Liam_James','Wei_Jie','Jun_Wei','Zhi_Hao','Kah_Seng','Chee_Meng','Jia_Hao','Kok_Leong','Yong_Sheng','Boon_Keat','Nur_Aisyah','Siti_Hajar','Hui_Min','Mei_Ling','Xin_Yi','Jia_Yi','Li_Wen','Wan_Nadia','Pei_Shan','Wei_Ming','Jun_Hao','Zhi_Wei','Kai_Wen','Yi_Xuan','Jia_Jun','Hui_Ling','Xin_Hui','Jia_En','Nur_Aini'}-{'Liam_James'}
EXTRA=json.load(open('extra.json',encoding='utf8'))
CEL=set()
def add(n): CEL.add(norm(n))
h=json.load(open(R+'history.json'))
def walk(o):
    if isinstance(o,dict):
        if 'first' in o and 'last' in o: add(f"{o['first']} {o['last']}")
        if isinstance(o.get('name'),str): add(o['name'])
        for v in o.values(): walk(v)
    elif isinstance(o,list):
        for v in o: walk(v)
walk(h); walk(json.load(open(R+'drivers.json')))
for f in ('drv.txt','drv2.txt','drv3.txt'):
    for l in open(f,encoding='utf8'): add(re.sub(r' \(.*','',l.strip()))
for l in open('celebs.txt',encoding='utf8'):
    for n in l.split(','): 
        if n.strip(): add(n.strip())
banks=[]; cur=None
for f in ('names1.txt','names2.txt'):
    for l in open(f,encoding='utf8'):
        l=l.strip()
        m=re.match(r'^([A-Z]{2})\|([\d.]+)$',l)
        if m: cur={'nat':m[1],'weight':float(m[2]),'firstM':[],'firstF':[],'last':[]}; banks.append(cur); continue
        k={'M':'firstM','F':'firstF','L':'last'}[l[0]]
        cur[k]+=l[2:].split()
drop=[]
for b in banks:
    e=EXTRA.get(b['nat'],{})
    for k in ('firstM','firstF','last'):
        out=[]
        for n in b[k]+e.get(k,[]):
            if '_' in n and not ((k=='last' and PREF.search(n) and n.count('_')<=(2 if n.startswith(('Van_d','De_l')) else 1)) or n in FOK or n in ('García_Pintos',)): continue
            n=n.replace('_',' ')
            if n not in out: out.append(n)
        b[k]=out
    bad=set()
    for l in b['last']:
        for f in b['firstM']+b['firstF']:
            if norm(f+' '+l) in CEL or (b['nat'] in('CN','KR','JP','SG','HU') and norm(l+' '+f) in CEL): bad.add(l); drop.append((b['nat'],f,l))
    b['last']=[l for l in b['last'] if l not in bad]
    if b['weight']==int(b['weight']): b['weight']=int(b['weight'])
print('descartados',len(drop),drop[:60])
ok=True
for b in banks:
    c=(len(b['firstM']),len(b['firstF']),len(b['last']))
    if c[0]<40 or c[1]<20 or c[2]<50: ok=False; print('CORTO',b['nat'],c)
print(len(banks),'bancos',ok, sum(len(b['firstM'])+len(b['firstF'])+len(b['last']) for b in banks),'nombres')
if ok or '-f' in sys.argv:
    s='[\n'+',\n'.join(json.dumps(b,ensure_ascii=False,separators=(',',':')) for b in banks)+'\n]\n'
    open(R+'names.json','w',encoding='utf8').write(s); print('escrito',len(s))
