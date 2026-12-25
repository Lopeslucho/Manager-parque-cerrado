import json
OUT='/home/user/manager-parque-cerrado/src/core/data/json/'
# ---------- motores ----------
PU=[
 dict(id='mercedes',name='Mercedes-AMG M17 E Performance',maker='Mercedes-AMG High Performance Powertrains',nat='GB',
  ratings=dict(icePower=80,ersDeploy=90,ersHarvest=88,reliability=83,driveability=84,fuelEff=86,weight=82),
  customers=['mclaren','williams','alpine'],worksTeam='mercedes',costM=25,entryYear=2014),
 dict(id='ferrari',name='Ferrari 067/6',maker='Ferrari Gestione Sportiva',nat='IT',
  ratings=dict(icePower=74,ersDeploy=78,ersHarvest=81,reliability=84,driveability=86,fuelEff=78,weight=86),
  customers=['haas','cadillac'],worksTeam='ferrari',costM=24,entryYear=1950),
 dict(id='rbpt-ford',name='Red Bull Ford DM01',maker='Red Bull Ford Powertrains',nat='GB',
  ratings=dict(icePower=90,ersDeploy=82,ersHarvest=79,reliability=80,driveability=77,fuelEff=80,weight=79),
  customers=['racingbulls'],worksTeam='redbull',costM=24,entryYear=2026),
 dict(id='honda',name='Honda RA626H',maker='Honda Racing Corporation',nat='JP',
  ratings=dict(icePower=62,ersDeploy=63,ersHarvest=66,reliability=38,driveability=54,fuelEff=62,weight=62),
  customers=[],worksTeam='astonmartin',costM=21,entryYear=2026),
 dict(id='audi',name='Audi AFR 26 Hybrid',maker='Audi Formula Racing',nat='DE',
  ratings=dict(icePower=72,ersDeploy=76,ersHarvest=77,reliability=69,driveability=69,fuelEff=75,weight=74),
  customers=[],worksTeam='audi',costM=22,entryYear=2026),
 dict(id='gm',name='GM Performance Power Units',maker='General Motors / TWG Motorsports',nat='US',
  ratings=dict(icePower=63,ersDeploy=60,ersHarvest=60,reliability=55,driveability=60,fuelEff=62,weight=62),
  customers=[],worksTeam='cadillac',costM=21,entryYear=2029),
]
PUR={p['id']:p['ratings'] for p in PU}
# ---------- autos: perfil relativo; el nivel sale de la calibración ----------
# sensibilidad de src/core/mgmt/tech/lapgain.ts (s/vuelta por punto, medida en sesión con tools/balance/sens-report.ts)
WC=dict(aeroLow=.021,aeroMid=.027,aeroHigh=.019,dragEff=.017,mech=.021,brakes=.005,tyreWarm=.003,cooling=.001)
WP=dict(icePower=.014,ersDeploy=.007,ersHarvest=.003,driveability=.004,weight=.0015)
KG=.024; LAP=85
SHIFT=['aeroLow','aeroMid','aeroHigh','dragEff','mech','brakes']
def score(c,p): return sum(WC[k]*c[k] for k in WC)+sum(WP[k]*p[k] for k in WP)-KG*c['weightOver']
# aeroLow aeroMid aeroHigh dragEff mech brakes | tyreDeg tyreWarm cooling following reliability weightOver
P={
'mercedes':   (  3,  4,  3, -5,  0, -1,  74,72,72,70,82, 1),
'ferrari':    (  6,  1, -2, -7,  6,  7,  73,71,74,68,83, 0),
'mclaren':    ( -2,  1,  2, -4,  3, -5,  79,60,73,71,78, 2),
'redbull':    ( -4,  0, -4, 10,  0,  2,  64,70,68,64,76, 7),
'racingbulls':( -3, -1, -4, 12, -6,  1,  69,68,68,63,76, 4),
'alpine':     (  5,  2, -9,  1,  5,  1,  65,67,69,62,74, 5),
'haas':       (  1, -1,  3, -5,  3,  2,  68,64,66,62,70, 3),
'audi':       (  1,  3,  2, -5,  1, -4,  70,63,63,63,62, 3),
'williams':   ( -7, -2,  1, 11, -2,  0,  66,61,67,60,66,22),
'astonmartin':( -3,  3,  9, -7, -3, -3,  61,58,52,61,48, 9),
'cadillac':   (  0,  0, -4,  5,  2,-10,  57,55,54,53,42, 6),
}
# Qué momento del año representan los valores: el auto de las PRIMERAS FECHAS (1 a 6). La partida arranca en enero y cada uno desarrolla desde ahí.
# GAP: déficit real de clasificación (auto + piloto) contra el mejor de su tanda, inicio y fin de 2026.
GAP={'mercedes':(0.0,0.03),'mclaren':(0.50,0.40),'ferrari':(0.50,0.60),'redbull':(0.76,0.27),'alpine':(1.32,1.30),'audi':(1.42,1.15),
 'racingbulls':(1.55,1.02),'haas':(1.65,1.70),'williams':(1.75,1.85),'astonmartin':(2.75,2.45),'cadillac':(2.85,2.80)}
# AUTO: déficit del auto solo, sin el piloto. Se ajusta hasta que la clasificación del motor da GAP (tools/balance/level-report.ts, 22 pistas x 6).
AUTO=dict(mclaren=0.39,mercedes=0.0,redbull=0.49,ferrari=0.4,williams=1.34,racingbulls=0.88,astonmartin=2.44,haas=1.15,audi=1.0,alpine=0.71,cadillac=2.41)
PUOF={'mercedes':'mercedes','mclaren':'mercedes','williams':'mercedes','alpine':'mercedes','ferrari':'ferrari','haas':'ferrari','cadillac':'ferrari','redbull':'rbpt-ford','racingbulls':'rbpt-ford','astonmartin':'honda','audi':'audi'}
BEST=73
KEYS=['aeroLow','aeroMid','aeroHigh','dragEff','mech','brakes','tyreDeg','tyreWarm','cooling','following','reliability','weightOver']
def build():
    cars={}
    ref=None
    for t in P:
        off=P[t]; base=BEST; lo=20.;hi=90.
        def mk(b): return {k:(b+v if i<6 else v) for i,(k,v) in enumerate(zip(KEYS,off))}
        if t=='mercedes':
            cars[t]=mk(BEST); ref=score(cars[t],PUR['mercedes']); continue
        target=ref-AUTO[t]/100*LAP
        for _ in range(60):
            m=(lo+hi)/2
            if score(mk(m),PUR[PUOF[t]])<target: lo=m
            else: hi=m
        c={k:round(v) for k,v in mk(lo).items()}
        # afinar con enteros
        best=None
        import itertools
        for d in itertools.product((-1,0,1),repeat=3):
            cc=dict(c); cc['aeroMid']+=d[0]; cc['dragEff']+=d[1]; cc['brakes']+=d[2]
            e=abs(score(cc,PUR[PUOF[t]])-target)+.0008*sum(map(abs,d))
            if best is None or e<best[0]: best=(e,cc)
        cars[t]=best[1]
    return cars,ref
CARS,REF=build()
CARS={t:{k:int(v) for k,v in c.items()} for t,c in CARS.items()}
def fac(*a): return dict(zip(['windTunnel','cfd','simulator','factory','designOffice','pitTraining','academy','hq'],a))
def T(id,name,full,short,nat,city,country,lat,lon,ch,col,princ,owner,f,notes,rep,bud,cash,exp,facs,pit,r25,r26,ti,sp,fan):
    return dict(id=id,name=name,fullName=full,shortCode=short,nat=nat,base=dict(city=city,country=country,lat=lat,lon=lon),chassis=ch,pu=PUOF[id],
     colors=dict(primary=col[0],secondary=col[1],accent=col[2],text=col[3],timing=col[4]),principal=princ,owner=owner,founded=f,
     pace2026=dict(startGapPct=GAP[id][0],endGapPct=GAP[id][1],notes=notes),car=CARS[id],reputation=rep,budgetM=bud,cashM=cash,boardExpectation=exp,
     facilities=fac(*facs),pitStopAvg=pit,results2025=dict(position=r25[0],points=r25[1]),results2026=dict(position=r26[0],points=r26[1]),
     titles=dict(constructors=ti[0],drivers=ti[1]),sponsorsAppeal=sp,fanbase=fan)
TEAMS=[
T('mclaren','McLaren','McLaren Mastercard F1 Team','MCL','GB','Woking','Reino Unido',51.3458,-0.5481,'MCL40',('#FF8000','#1E1E1E','#00B4F0','#FFFFFF','#F47600'),'Andrea Stella','McLaren Racing (Mumtalakat y CYVN)',1963,
 'Arrancó falto de carga y de entendimiento del motor Mercedes; desarrolló fuerte desde mitad de año. Cuida muy bien los neumáticos. Tardó en encontrar los frenos en chicanas lentas.',95,410,85,1,(9,9,8,8,9,8,7,9),2.91,(1,833),(4,484),(10,13),94,88),
T('mercedes','Mercedes','Mercedes-AMG PETRONAS Formula One Team','MER','DE','Brackley','Reino Unido',52.0265,-1.1445,'W17',('#C3C9CC','#0B0D0E','#00D7B6','#FFFFFF','#00D7B6'),'Toto Wolff','Mercedes-Benz, INEOS, Toto Wolff y George Kurtz',1954,
 'Mejor conjunto del año: carga en todo tipo de curva y la gestión de energía más eficiente de la grilla. Punto flojo: las largadas.',94,430,120,2,(9,9,9,10,9,8,9,9),2.80,(2,469),(1,736),(8,9),95,84),
T('redbull','Red Bull','Oracle Red Bull Racing','RBR','AT','Milton Keynes','Reino Unido',52.0089,-0.6930,'RB22',('#121F45','#CC1E4A','#FFC906','#FFFFFF','#4781D7'),'Laurent Mekies','Red Bull GmbH',2005,
 'Mejor motor térmico y mucha velocidad en recta, pero entró pasado de peso, inestable en el ingreso y con subviraje a mitad de curva. Cerró el año casi a la par de Mercedes.',93,420,90,3,(6,9,9,9,9,9,8,9),2.78,(3,451),(3,485),(6,8),92,87),
T('ferrari','Ferrari','Scuderia Ferrari HP','FER','IT','Maranello','Italia',44.5325,10.8640,'SF-26',('#E8002D','#FFFFFF','#0B0B0B','#FFFFFF','#ED1131'),'Frédéric Vasseur','Ferrari N.V.',1929,
 'Muy buen chasis mecánico, tracción y frenada; le faltó potencia térmica y despliegue en las pistas que exigen energía. Largadas buenas por el turbo chico.',95,440,120,2,(9,9,9,10,9,9,9,10),2.73,(4,398),(2,545),(16,15),97,100),
T('williams','Williams','Atlassian Williams F1 Team','WIL','GB','Grove','Reino Unido',51.6150,-1.4205,'FW48',('#1868DB','#0A1430','#FFFFFF','#FFFFFF','#1868DB'),'James Vowles','Dorilton Capital',1977,
 'Buen motor y poca resistencia, pero llegó con más de 20 kg de sobrepeso y no los sacó en todo el año. Muchos choques y abandonos.',76,290,55,5,(7,7,6,6,7,6,7,6),3.02,(5,137),(9,16),(9,7),76,72),
T('racingbulls','Racing Bulls','Visa Cash App Racing Bulls Formula One Team','RBU','IT','Faenza','Italia',44.2960,11.8760,'VCARB 03',('#F4F6F8','#1B3FD6','#E3122D','#0D1B4C','#6C98FF'),'Alan Permane','Red Bull GmbH',2006,
 'Motor Red Bull Ford y gran velocidad punta; flojo de tracción y de carga rápida al principio. Fue el mejor del resto al final.',66,270,42,7,(6,7,7,7,6,8,8,6),2.83,(6,92),(5,116),(0,0),70,62),
T('astonmartin','Aston Martin','Aston Martin Aramco Formula One Team','AMR','GB','Silverstone','Reino Unido',52.0769,-1.0247,'AMR26',('#006F62','#0A2B27','#CEDC00','#FFFFFF','#229971'),'Adrian Newey','Lawrence Stroll (AMR GP) y socios',2018,
 'Chasis con ideas y buena carga rápida, hundido por el Honda: vibraciones, baterías rotas y sin régimen máximo. Peor confiabilidad del año. Mejoró desde Hungría y con el motor nuevo en Zandvoort.',78,360,90,5,(10,9,8,10,8,7,6,10),2.93,(7,89),(10,7),(0,0),84,68),
T('haas','Haas','TGR Haas F1 Team','HAA','US','Kannapolis','Estados Unidos',35.4874,-80.6217,'VF-26',('#F2F3F4','#17181A','#E6002B','#0B0B0B','#9C9FA2'),'Ayao Komatsu','Gene Haas',2014,
 'Tecnología Ferrari y ritmo de carrera correcto; muy limitado para sostener el desarrollo. Boxes lentos.',58,225,25,8,(6,6,5,4,5,4,3,4),3.36,(8,79),(7,32),(0,0),58,48),
T('audi','Audi','Audi Revolut F1 Team','AUD','DE','Hinwil','Suiza',47.2985,8.8440,'R26',('#D5D8DA','#16181A','#F50537','#0B0B0B','#F50537'),'Jonathan Wheatley','Audi AG y Qatar Investment Authority',1993,
 'Chasis decente, motor térmico nuevo a más de 4 % del mejor. Pésimas largadas y varios abandonos por hidráulica y caja.',68,350,110,8,(8,7,6,7,7,7,4,7),2.81,(9,70),(8,29),(0,0),80,60),
T('alpine','Alpine','BWT Alpine Formula One Team','ALP','FR','Enstone','Reino Unido',51.9190,-1.3790,'A526',('#0077D6','#FF87BC','#0B1B33','#FFFFFF','#00A1E8'),'Flavio Briatore','Renault Group y Otro Capital',1981,
 'El cambio a motor Mercedes lo rescató del fondo. Buena tracción y curva lenta; tren delantero débil y subviraje en curva rápida.',64,285,45,7,(7,7,7,7,6,6,7,6),2.98,(10,22),(6,89),(2,2),66,58),
T('cadillac','Cadillac','Cadillac Formula 1 Team','CAD','US','Fishers','Estados Unidos',39.9568,-85.9680,'MAC-26',('#111214','#E9EAEB','#8C9196','#FFFFFF','#909090'),'Graeme Lowdon','TWG Motorsports y General Motors',2025,
 'Equipo nuevo: el más lento en clasificación, con problemas de frenos, suspensión y refrigeración, y los boxes más lentos. Fue bajando la diferencia.',55,340,120,10,(5,6,6,5,5,3,2,6),3.45,(11,0),(11,0),(0,0),78,55),
]
if __name__=='__main__':
    json.dump(PU,open(OUT+'pu.json','w'),ensure_ascii=False,indent=1)
    json.dump(TEAMS,open(OUT+'teams.json','w'),ensure_ascii=False,indent=1)
    for t in sorted(TEAMS,key=lambda t:t['pace2026']['startGapPct']):
        g=(REF-score(t['car'],PUR[t['pu']]))/LAP*100
        c=t['car']; print(f"{t['id']:12s} obj {AUTO[t['id']]:.2f} calc {g:.2f} fin {t['pace2026']['endGapPct']:.2f}", [c[k] for k in KEYS])
