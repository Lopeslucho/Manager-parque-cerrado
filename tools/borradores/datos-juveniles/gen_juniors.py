import json,hashlib,re
R='/home/user/manager-parque-cerrado/src/core/data/json/'
W=dict(pace=.23,racePace=.21,tyreMgmt=.08,wet=.05,overtaking=.07,defending=.05,consistency=.10,starts=.03,energyMgmt=.05,feedback=.04,adaptability=.03,composure=.04,fitness=.02)
K=list(W)
def ov(a): return sum(W[k]*a[k] for k in K)
# perfil por experiencia: r=debutante, m=intermedio, v=veterano
PROF=dict(
 r=dict(pace=3,racePace=0,tyreMgmt=-4,wet=-1,overtaking=2,defending=-2,consistency=-5,starts=0,energyMgmt=-2,feedback=-7,adaptability=1,composure=-4,fitness=3),
 m=dict(pace=1,racePace=1,tyreMgmt=-1,wet=0,overtaking=1,defending=0,consistency=-1,starts=0,energyMgmt=0,feedback=-4,adaptability=0,composure=-1,fitness=4),
 v=dict(pace=-2,racePace=0,tyreMgmt=2,wet=1,overtaking=0,defending=1,consistency=2,starts=1,energyMgmt=1,feedback=3,adaptability=0,composure=2,fitness=5))
def attrs(i,tgt,prof,tw):
    a={}
    for n,k in enumerate(K):
        h=int(hashlib.sha256(f'{i}:{k}'.encode()).hexdigest()[:8],16)/0xffffffff
        a[k]=tgt+PROF[prof][k]+(h*5-2.5)+tw.get(k,0)
    for _ in range(40):
        d=tgt-ov({k:round(v) for k,v in a.items()})
        if abs(d)<.12: break
        for k in K: a[k]+=d
    return {k:int(min(97,max(30,round(v)))) for k,v in a.items()}
SL=json.load(open('../sl.json',encoding='utf8'))
# ajustes manuales por año: grillas con menos de 16 autos, victoria en Macao y FP1
ADJ={'Noel León':{2023:-6},'Yevan David':{2025:-4},'José Garfias':{2024:-1,2025:-3},'Michael Shin':{2024:-1,2025:-4},'Brad Benavides':{2024:-6},'Fernando Barrichello':{2023:-1,2024:-4,2025:-1},
 'Cian Shields':{2023:-5,2025:1},'Tymek Kucharczyk':{2025:-6},'Gino Trappa':{2024:-1},"Heitor Dall'Agnol":{2025:-1},'Kean Nakamura-Berta':{2023:-1},'Doriane Pin':{2023:-5},'Nicolás Varrone':{2024:-10},
 'Alex Dunne':{2025:2},'Dino Beganovic':{2025:2},'Ugo Ugochukwu':{2024:3},'Théophile Naël':{2025:3}}
TITLE={'Ernesto Rivera':'Ernesto Rivera (racing driver)','Freddie Slater':'Freddie Slater (racing driver)','James Wharton':'James Wharton (racing driver)','John Bennett':'John Bennett (racing driver)','Gabriel Gomez':'Gabriel Gomez (racing driver)'}
def sl(name):
    v=SL.get(TITLE.get(name,name)); by={}
    if v is None: raise SystemExit('sin SL '+name)
    for d in v[1:]:
        y=int(d[:4]); by[y]=by.get(y,0)+int(d.rsplit('=',1)[1])
    for y,x in ADJ.get(name,{}).items(): by[y]=max(0,by.get(y,0)+x)
    return [{'year':y,'points':p} for y,p in sorted(by.items()) if p]
def slug(n):
    import unicodedata
    n=n.replace('ø','o').replace('Ø','O').replace('ł','l').replace("'",'').replace('.','')
    n=''.join(c for c in unicodedata.normalize('NFD',n) if unicodedata.category(c)!='Mn')
    return re.sub(r'[^a-z0-9]+','-',n.lower()).strip('-')
exec(open('data_juniors.py',encoding='utf8').read())
out=[]; ent={'F2':[],'F3':[]}
for r in D:
    first,last,code,nat,birth,ser,team,num,t,pot,prof,ag,mk,tr,tw,ac,hel=r[:17]; x=r[17] if len(r)>17 else {}
    i=slug(first+' '+last); s=sl(first+' '+last)
    o=dict(id=i,first=first,last=last,code=code,nat=nat,birth=birth,attrs=attrs(i,t,prof,tw),potential=pot,aggression=ag,marketability=mk,traits=tr.split() if tr else [],series=ser,seriesTeam=team)
    if x.get('gender'): o['gender']=x['gender']
    if x.get('team'): o['team']=x['team']
    if ac: o['academy']=ac
    o['superLicencePoints']=sum(z['points'] for z in s)
    o['superLicenceByYear']=s
    if x.get('contract'): o['contract']=x['contract']
    elif ac: o['contract']=dict(until=2026,salaryM=0,role='academy',**({'notes':x['notes']} if x.get('notes') else {}))
    o['career']=dict(starts=0,wins=0,podiums=0,poles=0,fastestLaps=0,points=0,titles=0)
    o['helmet']=hel.split()
    out.append(o)
    if ser in ent: ent[ser].append(dict(driver=i,team=team,number=num))
def dump(L): return '[\n'+',\n'.join(json.dumps(o,ensure_ascii=False,separators=(',',':')) for o in L)+'\n]\n'
open(R+'juniors.json','w',encoding='utf8').write(dump(out))
CAL=[('albert-park','2026-03-06','2026-03-08'),('bahrain','2026-04-10','2026-04-12'),('jeddah','2026-04-17','2026-04-19'),('miami','2026-05-01','2026-05-03'),('montreal','2026-05-22','2026-05-24'),('monaco','2026-06-04','2026-06-07'),('barcelona','2026-06-12','2026-06-14'),('red-bull-ring','2026-06-26','2026-06-28'),('silverstone','2026-07-03','2026-07-05'),('spa','2026-07-17','2026-07-19'),('hungaroring','2026-07-24','2026-07-26'),('monza','2026-09-04','2026-09-06'),('madring','2026-09-11','2026-09-13'),('baku','2026-09-24','2026-09-26'),('lusail','2026-11-27','2026-11-29'),('yas-marina','2026-12-04','2026-12-06')]
def cal(skip,only=None):
    r=[]
    for c,a,b in CAL:
        if c in skip or (only and c not in only): continue
        y,m,d=b.split('-'); r.append(dict(round=len(r)+1,circuit=c,dates=[a,b],sprintDate=f'{y}-{m}-{int(d)-1:02d}',featureDate=b))
    return r
F3C=['albert-park','bahrain','monaco','barcelona','red-bull-ring','silverstone','spa','hungaroring','monza','madring']
FEAT=[25,18,15,12,10,8,6,4,2,1]
def S(name,cars,per,teams,k,spr,rev,c1,c2,extra): return dict(name=name,cars=cars,carsPerTeam=per,teams=[dict(zip(('id','name','nat','colors','level'),(a,b,n,[p,q],l))) for a,b,n,p,q,l in teams],entries=ent[k],calendar2026=c1,calendar2026Real=c2,points=dict(sprint=spr,feature=FEAT,pole=2,fastestLap=1,fastestLapMaxPos=10),reverseGrid=dict(race='sprint',positions=rev,**{'from':'qualifying'}),**extra)
js=dict(
 f2=S('Fórmula 2',22,2,T2,'F2',[10,8,6,5,4,3,2,1],10,cal({'miami','montreal'}),cal({'bahrain','jeddah'}),dict(format=dict(practiceMin=45,qualyMin=30,sprint=dict(km=120,maxMin=45),feature=dict(km=170,maxMin=60,mandatoryStop=True),drySets=dict(prime=3,option=2),wetSets=3),realStandings2026=RS2)),
 f3=S('Fórmula 3',30,3,T3,'F3',[10,9,8,7,6,5,4,3,2,1],12,cal(set(),F3C),cal({'bahrain'},F3C),dict(format=dict(practiceMin=45,qualyMin=30,sprint=dict(km=None,maxMin=40),feature=dict(km=None,maxMin=45,mandatoryStop=False),drySets=dict(prime=4,option=0),wetSets=2),realStandings2026=RS3)),
 superLicence=dict(minPoints=40,seasons=3,minAge=18,exceptionAge=17,fp1PointsMax=10,fp1MinKm=100,maxSeriesPerYear=2,minSeasonShare=0.8,minStarters=16,noPenaltyPointsBonus=2,table=SLT),
 costs=dict(f2SeatM=3.0,f3SeatM=1.6,f2RangeM=[2.3,4.7],f3RangeM=[1.2,2.3]))
for k in('f2','f3'):
    for z in('sprint','feature'):
        if js[k]['format'][z]['km'] is None: del js[k]['format'][z]['km']
s=json.dumps(js,ensure_ascii=False,indent=1)
s=re.sub(r'\[\s+([^\[\]{}]*?)\s+\]',lambda m:'['+re.sub(r'\s*\n\s*',' ',m.group(1))+']',s)
s=re.sub(r'\{\s*\n\s*([^{}]*?)\s*\n\s*\}',lambda m:'{'+re.sub(r'\s*\n\s*',' ',m.group(1))+'}',s)
json.loads(s); open(R+'juniorSeries.json','w',encoding='utf8').write(s+'\n')
import statistics as st
for q in('F2','F3','OTHER'):
    v=[ov(o['attrs']) for o in out if o['series']==q]; print(q,len(v),'media',round(st.mean(v),1),'min',round(min(v),1),'max',round(max(v),1))
