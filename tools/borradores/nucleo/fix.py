import json,random,copy
from datetime import date,timedelta
random.seed(5)
out='/home/user/manager-parque-cerrado/tests/fixtures/data/'
def w(n,o): json.dump(o,open(out+n+'.json','w'),ensure_ascii=False)
T=[('mercedes','Mercedes','MER','DE','mercedes',74,1,90,450),('ferrari','Ferrari','FER','IT','ferrari',71,2,95,470),('mclaren','McLaren','MCL','GB','mercedes',71,1,88,430),('redbull','Red Bull','RBR','AT','rbpt-ford',70,3,90,440),
('racingbulls','Racing Bulls','VCA','IT','rbpt-ford',61,7,60,290),('alpine','Alpine','ALP','FR','mercedes',62,8,58,280),('haas','Haas','HAA','US','ferrari',60,8,50,240),('audi','Audi','AUD','DE','audi',61,8,62,330),
('williams','Williams','WIL','GB','mercedes',58,5,62,300),('astonmartin','Aston Martin','AMR','GB','honda',51,7,66,380),('cadillac','Cadillac','CAD','US','ferrari',50,11,52,340)]
areas=['aeroLow','aeroMid','aeroHigh','dragEff','mech','brakes','tyreDeg','tyreWarm','cooling','following']
teams=[]
for i,(id,n,c,nat,pu,car,exp,rep,bud) in enumerate(T):
    r={a:round(car+random.gauss(0,3),1) for a in areas}; r['reliability']=round(60+car/4+random.gauss(0,3),1); r['weightOver']=round(max(0,(75-car)*.4),1)
    f=max(3,min(10,round(bud/48)))
    teams.append(dict(id=id,name=n,fullName=n+' F1 Team',shortCode=c,nat=nat,base=dict(city='Base',country='X',lat=52,lon=-1),chassis=c+'26',pu=pu,colors=dict(primary='#888888',secondary='#222222',accent='#ffffff',text='#000000'),principal='Jefe '+n,owner=n,founded=1980,pace2026=dict(startGapPct=round((74-car)*.12,2),endGapPct=round((74-car)*.1,2),notes=''),car=r,reputation=rep,budgetM=bud,cashM=bud*.25,boardExpectation=exp,facilities={k:f for k in ['windTunnel','cfd','simulator','factory','designOffice','pitTraining','academy','hq']},pitStopAvg=2.4,results2025=dict(position=i+1,points=max(0,600-60*i)),results2026=dict(position=i+1,points=0),titles=dict(constructors=0,drivers=0),sponsorsAppeal=rep,fanbase=rep))
w('teams',teams)
D=[('mercedes','George','Russell','RUS',63,'GB','1998-02-15',89),('mercedes','Kimi','Antonelli','ANT',12,'IT','2006-08-25',85),('ferrari','Charles','Leclerc','LEC',16,'MC','1997-10-16',90),('ferrari','Lewis','Hamilton','HAM',44,'GB','1985-01-07',86),('mclaren','Lando','Norris','NOR',1,'GB','1999-11-13',90),('mclaren','Oscar','Piastri','PIA',81,'AU','2001-04-06',89),('redbull','Max','Verstappen','VER',3,'NL','1997-09-30',96),('redbull','Isack','Hadjar','HAD',6,'FR','2004-09-28',82),('racingbulls','Liam','Lawson','LAW',30,'NZ','2002-02-11',79),('racingbulls','Arvid','Lindblad','LIN',41,'GB','2007-08-08',75),('alpine','Pierre','Gasly','GAS',10,'FR','1996-02-07',82),('alpine','Franco','Colapinto','COL',43,'AR','2003-05-27',76),('haas','Esteban','Ocon','OCO',31,'FR','1996-09-17',79),('haas','Oliver','Bearman','BEA',87,'GB','2005-05-08',80),('audi','Nico','Hulkenberg','HUL',27,'DE','1987-08-19',80),('audi','Gabriel','Bortoleto','BOR',5,'BR','2004-10-14',79),('williams','Carlos','Sainz','SAI',55,'ES','1994-09-01',85),('williams','Alexander','Albon','ALB',23,'TH','1996-03-23',83),('astonmartin','Fernando','Alonso','ALO',14,'ES','1981-07-29',86),('astonmartin','Lance','Stroll','STR',18,'CA','1998-10-29',74),('cadillac','Sergio','Perez','PER',11,'MX','1990-01-26',79),('cadillac','Valtteri','Bottas','BOT',77,'FI','1989-08-28',79)]
R=[('mercedes','Reserva','Uno'),('ferrari','Reserva','Dos'),('mclaren','Reserva','Tres'),('redbull','Reserva','Cuatro'),('alpine','Reserva','Cinco'),('williams','Reserva','Seis')]
A=['pace','racePace','tyreMgmt','wet','overtaking','defending','consistency','starts','energyMgmt','feedback','adaptability','composure','fitness']
def drv(id,f,l,code,num,nat,birth,o,**k):
    d=dict(id=id,first=f,last=l,code=code,nat=nat,birth=birth,attrs={a:max(30,min(99,round(random.gauss(o,3)))) for a in A},potential=min(98,o+random.randint(0,8)),aggression=random.randint(30,80),marketability=o-10,traits=[],career=dict(starts=50,wins=0,podiums=1,poles=0,fastestLaps=0,points=100,titles=0),helmet=['#ff0000','#ffffff','#0000ff'])
    if num: d['number']=num
    d.update(k); return d
ds=[]
for t,f,l,c,num,nat,b,o in D:
    ds.append(drv((f+'-'+l).lower(),f,l,c,num,nat,b,o,team=t,series='F1',contract=dict(until=random.choice([2026,2026,2027,2027,2028]),salaryM=max(1,round((o-70)*1.8)),role='equal')))
for i,(t,f,l) in enumerate(R):
    ds.append(drv(f'reserva-{i+1}',f,l,'RS%d'%i,None,'GB','2003-01-01',70,team=t,series='F1',contract=dict(until=2026,salaryM=.5,role='reserve')))
w('drivers',ds)
roles=['teamPrincipal','technicalDirector','headAero','chiefDesigner','headPerformance','headStrategy','sportingDirector','raceEngineer','raceEngineer','pitCrewChief','commercialDirector']
SA=['aero','mech','innovation','leadership','strategy','communication','negotiation','scouting','reliability']
st=[]
for t in teams:
    dd=[d['id'] for d in ds if d.get('team')==t['id'] and d['contract']['role']!='reserve']; e=0
    for i,r in enumerate(roles):
        x=dict(id=f"{t['id']}-{r}-{i}",name=f"{r} {t['name']} {i}",nat='GB',birth='1975-05-05',role=r,team=t['id'],attrs={a:max(30,min(98,round(random.gauss(55+t['reputation']*.3,8)))) for a in SA},salaryM=1.0,until=random.choice([2026,2027,2028]))
        if r=='raceEngineer': x['engineerOf']=dd[e]; e+=1
        st.append(x)
w('staff',st)
P=[('mercedes','Mercedes-AMG HPP',80,['mercedes','mclaren','williams','alpine'],'mercedes'),('ferrari','Ferrari',77,['ferrari','haas','cadillac'],'ferrari'),('rbpt-ford','Red Bull Ford',77,['redbull','racingbulls'],'redbull'),('honda','Honda',66,['astonmartin'],'astonmartin'),('audi','Audi',70,['audi'],'audi')]
w('pu',[dict(id=i,name=n,maker=n,nat='DE',ratings=dict(icePower=r,ersDeploy=r,ersHarvest=r,reliability=r,driveability=r,fuelEff=r,weight=r),customers=c,worksTeam=wk,costM=18,entryYear=2014) for i,n,r,c,wk in P])
SR=dict(points=[25,18,15,12,10,8,6,4,2,1],sprintPoints=[8,7,6,5,4,3,2,1],qualiSegments=[dict(name='Q1',durationS=1080,advance=16),dict(name='Q2',durationS=900,advance=10),dict(name='Q3',durationS=780,advance=0)],sprintQualiSegments=[dict(name='SQ1',durationS=720,advance=16,compound='M'),dict(name='SQ2',durationS=600,advance=10,compound='M'),dict(name='SQ3',durationS=480,advance=0,compound='S')],mandatoryCompounds=2,minStops=1,minMassKg=768,fuelMaxKg=70,mgukMaxKW=350,iceKW=400,esUsableMJ=4,harvestPerLapMJ=8.5,deployTaperStartKmh=290,overtakeExtraMJ=.5,overtakeGapS=1,pitSpeedKmh=80,formationLaps=1,maxRaceS=7200)
def reg(y): return dict(year=y,costCapM=215+4*(y-2026),minMassKg=768,mgukKW=350,iceKW=400,harvestMJ=8.5,atrTable=[70,75,80,85,90,95,100,105,110,115,115,115],points=SR['points'],sprintPoints=SR['sprintPoints'],sprints=6,mandatoryRookieFP1=2,curfew=True,reset={},extra={})
w('regs',dict(seasons={str(y):reg(y) for y in range(2026,2031)},sessionRules={str(y):SR for y in range(2026,2031)}))
w('sponsors',[dict(id=f's{i}',name=f'Marca {i}',sector=random.choice(['tech','bank','crypto','oil','wear']),nat='US',tier=random.choice(['title','major','minor','supplier']),valueM=[2+i%7,6+i%20],minReputation=20+i,prestige=40,prefers=['media','finishAbove'],style=[],region='global',risk=.1,colors=['#111111','#eeeeee']) for i in range(40)])
C=[('albert-park','Australia','AU','2026-03-06',0,58,5278,78.5),('shanghai','China','CN','2026-03-13',1,56,5451,92),('suzuka','Japón','JP','2026-03-27',0,53,5807,88.8),('bahrain','Baréin','BH','2026-04-10',0,57,5412,91),('jeddah','Arabia Saudita','SA','2026-04-17',0,50,6174,88),('miami','Miami','US','2026-05-01',1,57,5412,87),('montreal','Canadá','CA','2026-05-22',1,70,4361,72),('monaco','Mónaco','MC','2026-06-05',0,78,3337,72),('barcelona','Barcelona','ES','2026-06-12',0,66,4657,74),('red-bull-ring','Austria','AT','2026-06-26',0,71,4326,66),('silverstone','Gran Bretaña','GB','2026-07-03',1,52,5891,88),('spa','Bélgica','BE','2026-07-17',0,44,7004,105),('hungaroring','Hungría','HU','2026-07-24',0,70,4381,77),('zandvoort','Países Bajos','NL','2026-08-21',1,72,4259,71),('monza','Italia','IT','2026-09-04',0,53,5793,80),('madring','España','ES','2026-09-11',0,57,5416,92),('baku','Azerbaiyán','AZ','2026-09-24',0,51,6003,101),('singapore','Singapur','SG','2026-10-09',1,62,4940,91),('cota','Estados Unidos','US','2026-10-23',0,56,5513,94),('mexico','México','MX','2026-10-30',0,71,4304,77),('interlagos','San Pablo','BR','2026-11-06',0,71,4309,70),('las-vegas','Las Vegas','US','2026-11-19',0,50,6201,94),('lusail','Catar','QA','2026-11-27',0,57,5419,82),('yas-marina','Abu Dabi','AE','2026-12-04',0,58,5281,84)]
cal=[];cir=[]
for i,(id,n,nat,d,sp,laps,L,rp) in enumerate(C):
    a=date.fromisoformat(d)
    cal.append(dict(round=i+1,circuit=id,gpName='Gran Premio de '+n,country=n,nat=nat,dates=[d,(a+timedelta(2)).isoformat()],sprint=bool(sp),compounds=['C2','C3','C4'],raceStartLocal='15:00'))
for (id,n,nat,laps,L,rp) in [(c[0],c[1],c[2],c[5],c[6],c[7]) for c in C]+[('buenos-aires','Argentina','AR',72,4259,77),('istanbul','Turquía','TR',58,5338,85),('portimao','Portugal','PT',66,4653,79),('imola','Imola','IT',63,4909,76)]:
    cir.append(dict(id=id,name=id,shortName=id,city=n,country=n,nat=nat,lat=0,lon=0,altitude=20,tz='UTC',lengthM=L,laps=laps,corners=15,clockwise=True,street=id in('monaco','baku','jeddah','miami','singapore','las-vegas','madring'),night='day',firstGp=1980,refPole=rp,refPoleSource='est',pitLossGreen=21,pitSpeedLimit=80,scProb=.5,vscProb=.4,redFlagProb=.12,overtaking=10 if id=='monaco' else 55,tyreWear=50,tyreThermal=50,brakeWear=50,powerSens=50,downforce=50,gripEvolution=50,typicalStops=1.5,overtakeSpots=[],cornerNames={},climate=[dict(month=m,airMin=15,airMax=27,trackMax=42,rainProb=.18,humidity=55,wind=12) for m in range(1,13)],history=''))
w('calendar2026',cal); w('circuits',cir)
c27=copy.deepcopy(cal)
for r in c27: r['dates']=[(date.fromisoformat(x)+timedelta(364)).isoformat() for x in r['dates']]
w('calendar2027',c27)
J=[]
for i in range(44):
    J.append(drv(f'junior-{i+1}','Junior',f'N{i+1}','J%02d'%i,None,random.choice(['GB','AR','BR','IT','FR']),f'{random.randint(2004,2009)}-0{random.randint(1,9)}-15',random.randint(48,66),series='F2' if i<22 else 'F3',seriesTeam=f'eq{i%11}'))
w('juniors',J); w('juniorSeries',{}); w('names',{})
S=[dict(session='FP1',day=0,start='12:30',minutes=60),dict(session='FP2',day=0,start='16:00',minutes=60),dict(session='FP3',day=1,start='12:30',minutes=60),dict(session='Q',day=1,start='16:00',minutes=60),dict(session='RACE',day=2,start='15:00',minutes=95)]
SP=[dict(session='FP1',day=0,start='12:30',minutes=60),dict(session='SQ',day=0,start='16:30',minutes=44),dict(session='SPRINT',day=1,start='12:00',minutes=30),dict(session='Q',day=1,start='16:00',minutes=60),dict(session='RACE',day=2,start='15:00',minutes=95)]
w('sessionTimes',dict(normal=S,sprint=SP,byCircuit={'2026':{},'2027':{}},qualifying=[],sprintQualifying=[],raceMaxMinutes=120,raceMaxWithStopsMinutes=180,sprintMaxMinutes=60))
