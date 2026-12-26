import json
OUT='/home/user/manager-parque-cerrado/src/core/data/json/'
F='https://www.fia.com/system/files/documents/'
B26=F+'fia_2026_f1_regulations_-_section_b_sporting_-_iss_09_-_2026-10-01.pdf'
B26a=F+'fia_2026_f1_regulations_-_section_b_sporting_-_iss_05_-_2026-02-27.pdf'
C26=F+'fia_2026_f1_regulations_-_section_c_technical_-_iss_21_-_2026-10-19.pdf'
A27=F+'fia_2027_f1_regulations_-_section_a_general_provisions_-_iss_01_-_2026-12-10.pdf'
B27=F+'fia_2027_f1_regulations_-_section_b_sporting_-_iss_02_-_2026-12-10.pdf'
C27=F+'fia_2027_f1_regulations_-_section_c_technical_-_iss_05_-_2026-12-10.pdf'
D27=F+'fia_2027_f1_regulations_-_section_d_financial_-_f1_teams_-_iss_01_-_2026-12-10.pdf'
E27=F+'fia_2027_f1_regulations_-_section_e_financial_-_pu_manufacturers_-_iss_01_-_2026-12-10.pdf'
F27=F+'fia_2027_f1_regulations_-_section_f_operational_-_iss_02_-_2026-12-10.pdf'
WM='https://www.formula1.com/en/latest/article/fias-wmsc-ratifies-f1-regulatory-changes-for-2027-and-2028.ACyRcPvBKo8LRiOleCSJU'
RACER='https://racer.com/2026/06/10/phased-changes-to-f1-power-units-agreed-for-2027-and-28'
REF26='https://www.formula1.com/en/latest/article/refinements-to-2026-f1-regulations-agreed-by-all-stakeholders.1xA0TRau0DvyId6R7oZjFv'
CAL27='https://www.formula1.com/en/latest/article/formula-1-reveals-calendar-for-2027-season-with-10-sprint-events.5J8ePLyjRuMyWEIDNUKgY4'
FEE26='https://www.planetf1.com/news/mclaren-entry-fee-sky-rockets-for-f1-2026'
FEE27='https://www.planetf1.com/news/full-f1-2027-entry-fees-revealed'
C6='https://www.autosport.com/f1/news/pirelli-to-boost-f1-strategy-with-softest-c6-compound-for-2027/10880586/'
ATR=[70,75,80,85,90,95,100,105,110,115,115]
PTS=[25,18,15,12,10,8,6,4,2,1]; SPR=[8,7,6,5,4,3,2,1]
def season(y,cap,mguk,ice,harv,spr,reset,extra):
    return dict(year=y,costCapM=cap,minMassKg=768 if y<2030 else 688,mgukKW=mguk,iceKW=ice,harvestMJ=harv,atrTable=ATR,points=PTS,sprintPoints=SPR,sprints=spr,mandatoryRookieFP1=4,curfew=True,reset=reset,extra=extra)
seasons={
'2026':season(2026,215,350,400,8.5,6,{},dict(raceKm=305,mgukOvertakeKW=350,mgukHarvestKW=350,esMJ=4,fuelFlowMJh=3000,puSupplyMaxEurM=22,windTunnel='normal',softest='C5',puExtraElement=True)),
'2027':season(2027,223,300,420,8.5,10,dict(aeroMid=.985,aeroHigh=.98,tyreDeg=.96,tyreWarm=.97,reliability=.96),dict(raceKm=290,mgukOvertakeKW=350,mgukHarvestKW=375,esMJ=4.5,fuelFlowMJh=3150,puSupplyMaxEurM=20.75,windTunnel='normal',softest='C6',puExtraElement=False,costCapEstimated=True,sprintAllowanceM=1.2)),
'2028':season(2028,229.5,300,450,8.5,10,dict(aeroLow=.97,aeroMid=.97,aeroHigh=.97,reliability=.96),dict(raceKm=290,mgukOvertakeKW=350,mgukHarvestKW=400,esMJ=5,fuelFlowMJh=3400,puSupplyMaxEurM=20.75,windTunnel='limited',softest='C6',puExtraElement=False,costCapEstimated=True,sprintAllowanceM=1.2,aeroTestingNewArticleF4=True)),
'2029':season(2029,236.5,300,450,8.5,10,{},dict(raceKm=290,mgukOvertakeKW=350,mgukHarvestKW=400,esMJ=5,fuelFlowMJh=3400,puSupplyMaxEurM=20.75,windTunnel='limited',softest='C6',puExtraElement=False,costCapEstimated=True,sprintAllowanceM=1.2,projected=True)),
'2030':season(2030,243.5,100,600,4,10,dict(aeroLow=.72,aeroMid=.72,aeroHigh=.7,dragEff=.72,mech=.8,brakes=.85,tyreDeg=.85,tyreWarm=.88,cooling=.8,following=.85,reliability=.78),dict(raceKm=290,mgukOvertakeKW=200,mgukHarvestKW=200,esMJ=2,engine='V8 2.1 turbo',puMinKg=150,costCapEstimated=True,projected=True,sprintAllowanceM=1.2,note='Marco aprobado en diciembre de 2026: V8 2.1 turbo, motor de 150 kg como mínimo, unos 100 kW eléctricos más 100 kW del modo adelantamiento. Potencia térmica, masa del auto y energía son proyección del juego.')),
}
def sess(y,km,mk,ice,es,fuel,ov,taper,extra):
    return dict(points=PTS,sprintPoints=SPR,
     qualiSegments=[dict(name='Q1',durationS=1080,advance=16),dict(name='Q2',durationS=900,advance=10),dict(name='Q3',durationS=780,advance=0)],
     sprintQualiSegments=[dict(name='SQ1',durationS=720,advance=16,compound='M'),dict(name='SQ2',durationS=600,advance=10,compound='M'),dict(name='SQ3',durationS=480,advance=0,compound='S')],
     mandatoryCompounds=2,minStops=0,minMassKg=768 if y<2030 else 688,fuelMaxKg=fuel,mgukMaxKW=mk,iceKW=ice,esUsableMJ=es,harvestPerLapMJ=8.5 if y<2030 else 4,
     deployTaperStartKmh=taper,overtakeExtraMJ=.5,overtakeGapS=1,pitSpeedKmh=80,formationLaps=1,maxRaceS=7200,extra=extra)
base=dict(qualiMinMassKg=770,heatHazardMassKg=5,breakBetweenSegmentsS=420,pct107=True,raceKmMonaco=260,maxRaceTotalS=10800,sprintKm=100,sprintMaxS=3600,overtakeZeroKmh=355,normalZeroKmh=345,harvestQualiMJ=7,mgukTorqueNm=500,startMgukFromKmh=50)
sessionRules={
'2026':sess(2026,305,350,400,4,75,350,290,dict(base,raceKm=305,overtakeKW=350,harvestKW=350,sectorLimitKW=250,taperSlopeKWperKmh=5)),
'2027':sess(2027,290,300,420,4.5,75,350,300,dict(base,raceKm=290,overtakeKW=350,harvestKW=375,sectorLimitKW=250,taperSlopeKWperKmh=5,harvestBehindScMJ=10)),
'2028':sess(2028,290,300,450,5,81,350,300,dict(base,raceKm=290,overtakeKW=350,harvestKW=400,sectorLimitKW=250,taperSlopeKWperKmh=5,harvestBehindScMJ=10)),
'2029':sess(2029,290,300,450,5,81,350,300,dict(base,raceKm=290,overtakeKW=350,harvestKW=400,sectorLimitKW=250,taperSlopeKWperKmh=5,harvestBehindScMJ=10,projected=True)),
'2030':sess(2030,290,100,600,2,95,200,300,dict(base,raceKm=290,overtakeKW=200,harvestKW=200,projected=True)),
}
sporting=dict(source=B26,
 points=dict(source=B26,race=PTS,race50to75=[19,14,12,10,8,6,4,3,2,1],race25to50=[13,10,8,6,5,4,3,2,1],raceUnder25=[6,4,3,2,1],minLapsWithoutSC=2,sprint=SPR,sprintMinDistancePct=50,fastestLap=0),
 qualifying=dict(source=B26,cars=22,segments=[dict(name='Q1',minutes=18,runs=22,out=6),dict(name='Q2',minutes=15,runs=16,out=6),dict(name='Q3',minutes=13,runs=10,out=0)],breakMinutes=7,eliminatedByGridSize={'20':5,'22':6,'24':7},rule107=True),
 sprintQualifying=dict(source=B26,segments=[dict(name='SQ1',minutes=12,compound='M',newSet=True),dict(name='SQ2',minutes=10,compound='M',newSet=True),dict(name='SQ3',minutes=8,compound='S',newSet=False)],breakMinutes=7,setsPerSegment=1),
 weekend=dict(source=B26,standard=[['FP1',60],['FP2',60],['FP3',60],['Q',None],['RACE',None]],sprint=[['FP1',60],['SQ',None],['SPRINT',None],['Q',None],['RACE',None]],sprintKm=100,sprintMaxHours=1,parcFerme='Desde el inicio de la clasificación (o de la clasificación sprint) hasta la largada; se reabre entre el sprint y la clasificación.'),
 race=dict(source=B26,distanceKm={'2026':305,'2027':290},monacoKm=260,maxHours=2,maxHoursWithSuspension=3,source2027=B27),
 tyres=dict(source=B26,range2026=['C1','C2','C3','C4','C5'],range2027=['C1','C2','C3','C4','C5','C6'],sourceC6=C6,standard=dict(H=2,M=3,S=8,I=5,W=2),sprint=dict(H=2,M=4,S=6,I=5,W=2),monacoWet=3,returns=dict(standard=[['FP1',2],['FP2',2],['FP3',2]],sprint=[['FP1',1],['SPRINT',1],['Q',3]]),q3ReservedSoft=1,raceReservedSets=2,mandatoryDryCompounds=2,mandatoryWaivedIfWet=True,sanctionMissingCompound='Descalificación, o 30 s si la carrera se suspende y no se reanuda.',widthMm=dict(front=280,rear=375),rimInches=18),
 monaco=dict(source=B26,minStops=0,distanceKm=260,note='La obligación de dos paradas de 2025 se eliminó para 2026.'),
 safetyCar=dict(source=B26,maxGapCarLengths=10,overtakeAfter='Línea de control tras retirarse el auto de seguridad',vsc=dict(endWarningS=[10,15],pitOnlyForTyres=True),overtakeModeDisabled=True,standingRestartAfterRed=True,wetTyresMandatoryBehindScStart=True),
 penalties=dict(source=B26,time=[5,10],driveThrough=True,stopGoS=10,reprimandsForGrid=5,reprimandsDrivingNeeded=4,reprimandGridDrop=10,licencePointsBan=12,licencePointsWindowMonths=12,banRaces=1),
 licencePointsStart2026=dict(source='https://www.formula1.com/en/latest/article/every-drivers-penalty-points-and-bottas-grid-penalty-status-ahead-of-the.45RBCfWvh1TfPhGmWXp7fw',points={'oliver-bearman': 10, 'liam-lawson': 6, 'lance-stroll': 6, 'kimi-antonelli': 5, 'oscar-piastri': 4, 'carlos-sainz': 4, 'alexander-albon': 3, 'lewis-hamilton': 3, 'max-verstappen': 3, 'gabriel-bortoleto': 2, 'pierre-gasly': 2, 'charles-leclerc': 1, 'esteban-ocon': 1, 'franco-colapinto': 1},pendingGridDrops={'valtteri-bottas':5}),
 rookies=dict(source=B27,sessionsPerCar=2,sessionsPerTeam=4,maxCareerRaces=2,sessions={'2026':['FP1'],'2027':['FP1','FP2']},licence='Superlicencia de práctica libre'),
 superLicence=dict(source='https://www.the-race.com/formula-1/f1-indycar-superlicence-points-change-2026-fia/',pointsNeeded=40,windowYears=3,minAge=18,note='En drivers.json 40 significa «habilitado» para quien ya la tiene o puede renovarla; el resto es estimación por resultados 2023-25.'),
 curfew=dict(source=B26,periods=[dict(name='RP1',startsHoursBeforeFP1=42,exceptions={'2026':6,'2027':5,'2028':4}),dict(name='RP2',startsHoursBeforeFP1=18,exceptions={'2026':5,'2027':4,'2028':3}),dict(name='RP3',exceptions={'2026':4,'2027':3,'2028':2})],breach='Los dos autos largan desde la calle de boxes.',operationalStaff={'2026':60,'2027':59,'2028':58}),
 powerUnits=dict(source=B26,allocation={'2026':dict(ICE=4,TC=4,EXH=4,ES=3,CE=3,MGUK=3,ANC=6),'2027':dict(ICE=3,TC=3,EXH=3,ES=2,CE=2,MGUK=2,ANC=5)},newManufacturerFirstYearExtra=1,firstExtraGrid=10,nextExtraGrid=5,cumulative=True),
 testing=dict(source=B26,preseason2026=[dict(place='barcelona',days=5,daysPerTeam=3,private=True),dict(place='bahrain',days=3),dict(place='bahrain',days=3)],preseason2027Days=4,postSeasonDays=1,tpcDaysPerYear=20,tpcRaceDriverKm=1000,tpcRaceDriverDays=4,shutdown=dict(summerDays=14,winterDays=9,winterFrom='12-24')),
 calendar2027=dict(source=CAL27,rounds=24,sprints=['montreal','silverstone','monza','interlagos','lusail','bahrain','albert-park','suzuka','monaco','yas-marina']),
)
technical=dict(source=C26,
 mass=dict(source=C26,carKg=724,qualiCarKg=726,nominalTyresKg=44,tyresEstimated=True,heatHazardKg=5,driverMinKg=82,puMinKg={'2026':185,'2028':187}),
 powerUnit=dict(source=C26,iceKW={'2026':400,'2027':420,'2028':450},iceSource=RACER,fuelFlowMJh={'2026':3000,'2027':3150,'2028':3400},ersK=dict(maxKW={'2026':350,'2027':375,'2028':400},propulsionNormalKW={'2026':350,'2027':300,'2028':300},propulsionOvertakeKW=350,harvestKW={'2026':350,'2027':375,'2028':400},sectorLimitKW=250,torqueNm=500),energyStoreMJ={'2026':4,'2027':4.5,'2028':5},sharePct={'2026':[53,47],'2027':[58,42],'2028':[60,40]},source2027=C27),
 recharge=dict(source=C26,perLapMJ=8.5,lowHarvestCircuitsMJ=7,qualifyingMinMJ=4,overtakeExtraMJ=.5,behindScMJ={'2027':10},noLimitBehindScInWet=True),
 deployCurve=dict(source=C26,normal='P = 1800 − 5·v hasta 340 km/h; 6900 − 20·v entre 340 y 345; 0 desde 345',overtake='P = 7100 − 20·v hasta 355 km/h; 0 desde 355',limitedSectors='250 kW hasta 310 km/h y después la curva normal'),
 overtakeMode=dict(source=B26,detectionGapS=1,how='El piloto lo tiene disponible si cruza la línea de detección a menos de 1 s del auto de adelante. Le da potencia eléctrica plena hasta 337 km/h y 0,5 MJ extra de recarga.',enabledFrom='Cuando el líder cruza por primera vez la línea de detección tras la largada o reanudación',disabledWith=['SC','VSC','pista con poco agarre']),
 activeAero=dict(source=C26,modes=['recta','curva'],zones='Zonas marcadas por circuito, disponibles para todos en cada vuelta',lowGrip='Activación parcial: sólo el alerón delantero'),
 dimensions=dict(source=C26,wheelbaseMm=3400,widthMm=1900),
 fuel=dict(source=C26,type='100 % sostenible',typicalRaceKg=75,estimated=True),
 adjustments2026=dict(source=REF26,agreed='2026-04-20',effectiveRound='miami',changes=['Recarga máxima en clasificación: de 8 a 7 MJ','Recarga a fondo en recta: de 250 a 350 kW, para acortarla','Tope de 250 kW al impulso en sectores marcados de carrera y sprint','Límite reducido permitido en más circuitos','Prueba de un procedimiento de largada con ayuda eléctrica mínima']),
 changes2027=dict(source=WM,technical=C27,changes=['Motor térmico a unos 420 kW y flujo de energía de 3150 MJ/h','Impulso eléctrico normal de 300 kW; 350 kW con modo adelantamiento','Batería útil de 4,5 MJ','Recarga hasta 375 kW y 10 MJ por vuelta detrás del auto de seguridad','Carreras de 290 km en lugar de 305','Vuelve el compuesto C6','Diez sprints']),
 changes2030=dict(source='https://www.formula1.com/en/latest/article/v8-power-unit-framework-approved-by-fia-for-2030.5sLuRsAlpez9ili2KgTaQo',changes=['V8 de 2,1 litros turbo con combustible sostenible','Masa mínima del motor: 150 kg','Unos 100 kW eléctricos, más 100 kW con el modo adelantamiento','Entra General Motors como motorista']),
 changes2028=dict(source=C27,changes=['Motor térmico a unos 450 kW y flujo de 3400 MJ/h','Batería útil de hasta 5 MJ y recarga hasta 400 kW','Presión de admisión hasta 5,5 bar','Nuevo artículo F4: límites a todo el desarrollo aerodinámico, con cupo único que incluye simulación e inteligencia artificial'],source2=F27),
)
sh=[12.7-i*(12.7-5.5)/10 for i in range(11)]; k=100/sum(sh); sh=[round(x*k,2) for x in sh]
financial=dict(source=D27,
 costCap=dict(source=D27,baseM=215,racesIncluded=24,perExtraRaceM=1.8,sprintsIncluded=6,perExtraSprintM=.3,indexation='Se ajusta por inflación cada año; para 2027 el juego usa 223 M (inflación de noviembre de 2026, 3,6 a 3,7 %) y después 3 % anual (estimado).',carryOverMaxM={'2027':2},puIntegrationAllowanceM=[dict(years=[2026,2027],totalM=3),dict(years=[2027,2028],totalM=3)]),
 exclusions=dict(source=D27,items=['marketing','salarios y viajes de pilotos','otros pilotos y academia','los tres sueldos más altos','patrimonio histórico','costos financieros','impuesto a las ganancias','actividades ajenas a la F1','recursos humanos, finanzas y legales','alquileres e inmuebles','bonos (hasta 20 % del sueldo fijo)','tasas de la FIA y la FOM','multas','motor hasta el precio máximo','viajes y hoteles a las carreras','cargas sociales','diferencias de cambio','sustentabilidad'],bonusMaxM=12,bonusMaxChampionM=14.5),
 breaches=dict(source=D27,procedural='Multa y, si reincide, sanción deportiva menor.',minorPct=2,minor=['amonestación pública','quita de puntos','menos ensayos aerodinámicos','menos tope de gastos','suspensión de sesiones que no sean la carrera'],material=['quita obligatoria de puntos de constructores','multa','posible exclusión del campeonato']),
 puCostCap=dict(source=E27,capM={'2025':148.5,'2026':190},aduoReliefM=[dict(deficitPct=[2,4],m=3),dict(deficitPct=[4,6],m=4.65),dict(deficitPct=[6,8],m=6.35),dict(deficitPct=[8,10],m=8),dict(deficitPct=[10,100],m=11)]),
 puSupply=dict(source=A27,maxPriceEurM={'2026':22,'2027':20.75},eurUsd=1.15,maxPriceUsdM={'2026':25.3,'2027':23.9},eurUsdEstimated=True),
 entryFee=dict(source=FEE26,source2027=FEE27,byYear={'2026':dict(baseUsd=703330,perPointUsd=7030,championPerPointUsd=8438),'2027':dict(baseUsd=730060,perPointUsd=7300,championPerPointUsd=8760)}),
 antiDilution=dict(source='https://www.autosport.com/f1/news/the-cadillac-calculus-f1-has-made-that-weighs-up-450m-today-vs-billions-tomorrow/10795676/',feeM=450,estimated=True),
 prizes=dict(source='Reparto real confidencial: ajuste propio sobre los pagos 2025 difundidos a partir de los informes de Liberty Media',estimated=True,poolM={'2025':1400,'2026':1480},poolGrowthPct=6,positionSharePct=75,ferrariSharePct=5,historySharePct=20,byPositionPct=sh,byPositionPct10Teams=[round(14-i*8/9,2) for i in range(10)],historyWeights=[14,10,5],historyYears=10,history=json.load(open('hist.json')),newTeam='Un equipo nuevo cobra la columna por posición y no entra en la histórica.'),
)
aero=dict(source=F27,
 atr=dict(source=F27,pctByPosition={str(i+1):v for i,v in enumerate(ATR)},newTeamPct=115,base=dict(tunnelRuns=320,windOnHours=80,occupancyHours=400,cfdGeometries=2000,cfdMAUh=6),periodsPerYear=6,resetAfterPeriod=3,resetBasis='A partir del cuarto período vale la posición en el campeonato en curso',model=dict(maxScalePct=60,maxSpeedMs=50)),
 atr2028=dict(source=F27,tunnelRuns=320,windOnHours=80,occupancyHours=360,digitalGeometries=2000,note='Todo desarrollo aerodinámico (túnel, CFD, modelos con IA) entra en un mismo régimen.'),
 aduo=dict(source=B26a,metric='Índice de rendimiento del motor térmico contra el mejor motorista',periods=[[1,6],[7,12],[13,18]],bands=[dict(deficitPct=[0,2],upgradesThisYear=0,upgradesNextYear=0),dict(deficitPct=[2,4],upgradesThisYear=1,upgradesNextYear=1),dict(deficitPct=[4,100],upgradesThisYear=2,upgradesNextYear=2)],observed2026={'rbpt-ford':0,'mercedes':3,'ferrari':4.8,'audi':5.4,'honda':8.4},observedEstimated=True),
)
R=dict(seasons=seasons,sessionRules=sessionRules,sporting=sporting,technical=technical,financial=financial,aero=aero)
if __name__=='__main__':
    json.dump(R,open(OUT+'regs.json','w'),ensure_ascii=False,indent=1); print('ok',sh,sum(sh))
