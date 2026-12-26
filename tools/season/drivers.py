import json,yaml,os
OUT='/home/user/manager-parque-cerrado/src/core/data/json/'
D='/tmp/claude-0/s/446207330628/scratchpad/historia/f1db/src/data'
C=json.load(open('../career.json'))
AK=['pace','racePace','tyreMgmt','wet','overtaking','defending','consistency','starts','energyMgmt','feedback','adaptability','composure','fitness']
MAP={'carlos-sainz':'carlos-sainz-jr','zhou-guanyu':'guanyu-zhou','pato-oward':'patricio-oward'}
def car(id):
    k=MAP.get(id,id); c=C.get(k)
    if not c or not c['starts']: return dict(starts=0,wins=0,podiums=0,poles=0,fastestLaps=0,points=0,titles=0)
    # poles con criterio oficial: quien larga 1.o; en San Pablo 2022 la pole fue de Magnussen (la largada la fijó el sprint)
    poles=c.get('gridP1',0)-(1 if id=='george-russell' else 0)+(1 if id=='kevin-magnussen' else 0)
    pts=c['points']; pts=int(pts) if pts==int(pts) else pts
    return dict(starts=c['starts'],wins=c['wins'],podiums=c['podiums'],poles=poles,fastestLaps=c['fastestLaps'],points=pts,titles=c['titles'],bestFinish=c['bestFinish'])
def bio(id):
    p=f'{D}/drivers/{MAP.get(id,id)}.yml'
    return yaml.safe_load(open(p)) if os.path.exists(p) else None
L=[]
def dr(id,first,last,code,num,nat,birth,a,pot,agg,mkt,traits,helmet,series='F1',team=None,seriesTeam=None,academy=None,sl=None,con=None):
    a=dict(zip(AK,a)); assert len(a)==13,id
    b=bio(id)
    if b:
        bb=str(b['dateOfBirth'])
        if birth and birth!=bb: print('nacimiento distinto',id,birth,bb)
        birth=bb
    assert birth,id
    d=dict(id=id,first=first,last=last,code=code)
    if num: d['number']=num
    d.update(nat=nat,birth=birth,attrs=a,potential=pot,aggression=agg,marketability=mkt,traits=traits)
    if team: d['team']=team
    d['series']=series
    if seriesTeam: d['seriesTeam']=seriesTeam
    if academy: d['academy']=academy
    if sl is not None: d['superLicencePoints']=sl
    if con: d['contract']=con
    d['career']=car(id); d['helmet']=helmet
    L.append(d)
def c(u,s,r,n=None):
    x=dict(until=u,salaryM=s,role=r)
    if n: x['notes']=n
    return x
# ---------------- 22 titulares ----------------
dr('lando-norris','Lando','Norris','NOR',1,'GB',None,(93,93,91,88,86,84,88,80,89,90,87,83,91),94,60,90,['qualyBeast','tyreWhisperer','fanFavourite'],['#D7FF1E','#1B1B1B','#FF8000'],team='mclaren',sl=40,con=c(2027,30,'equal','Plurianual con cláusulas de rendimiento; el equipo no informó la duración. Usa el 1 como campeón vigente; su número es el 4.'))
dr('oscar-piastri','Oscar','Piastri','PIA',81,'AU',None,(91,90,85,80,87,88,87,87,86,84,86,90,90),94,66,80,['iceCold','consistentPoints'],['#FF8000','#14264D','#7FD1F2'],team='mclaren',sl=40,con=c(2028,13,'equal','Extensión plurianual firmada en marzo de 2025.'))
dr('george-russell','George','Russell','RUS',63,'GB',None,(93,92,88,90,87,87,90,84,91,90,89,88,92),93,68,82,['qualyBeast','politician','workaholic'],['#0A2C6B','#E11B22','#C9D2D8'],team='mercedes',sl=40,con=c(2026,34,'equal','Un año, con opción para 2027 atada a rendimiento.'))
dr('kimi-antonelli','Kimi','Antonelli','ANT',12,'IT',None,(91,92,87,91,90,84,82,78,92,82,90,87,89),97,72,84,['rainMaster','lateBraker','fanFavourite'],['#19B5D8','#F2F2F2','#E4002B'],team='mercedes',academy='mercedes',sl=40,con=c(2026,2,'equal','Un año, con opción del equipo. Contrato de formación: primas altas por resultado.'))
dr('max-verstappen','Max','Verstappen','VER',3,'NL',None,(97,98,93,98,97,95,95,90,94,95,96,95,95),97,88,97,['rainMaster','lateBraker','iceCold','workaholic'],['#F2F2F2','#E4002B','#F7C600'],team='redbull',sl=40,con=c(2028,70,'first','Cláusula de salida atada a su posición en el campeonato a mitad de año.'))
dr('isack-hadjar','Isack','Hadjar','HAD',6,'FR',None,(87,86,81,84,83,80,82,84,83,80,85,82,86),91,70,66,['qualyBeast','hothead'],['#7A2BF0','#F4F4F4','#1A1A1A'],team='redbull',academy='redbull',sl=40,con=c(2026,5,'second','Un año, ascendido desde Racing Bulls.'))
dr('charles-leclerc','Charles','Leclerc','LEC',16,'MC',None,(95,91,88,84,88,87,87,88,87,88,88,86,91),95,70,93,['qualyBeast','lateBraker','loyal','fanFavourite'],['#E8002D','#FFFFFF','#0B0B0B'],team='ferrari',sl=40,con=c(2027,34,'equal','Extensión de 2024: al menos hasta fines de 2027, con opciones (Formula1.com, junio de 2026). Crash la daba hasta 2029.'))
dr('lewis-hamilton','Lewis','Hamilton','HAM',44,'GB',None,(90,92,92,93,90,91,89,88,88,90,84,92,87),93,64,99,['rainMaster','tyreWhisperer','iceCold','fanFavourite'],['#F5E000','#E8002D','#111111'],team='ferrari',sl=40,con=c(2027,60,'equal','Plurianual; el final nunca se informó oficialmente.'))
dr('alexander-albon','Alexander','Albon','ALB',23,'TH',None,(84,85,87,82,84,88,81,83,82,84,83,84,87),86,58,72,['tyreWhisperer','teamPlayer'],['#E4002B','#0A2C6B','#F4D35E'],team='williams',sl=40,con=c(2026,12,'equal','Vencía a fines de 2026; recién renovó por 2027 en agosto de 2026.'))
dr('carlos-sainz','Carlos','Sainz','SAI',55,'ES',None,(88,88,90,83,84,89,86,82,86,91,84,88,89),89,66,82,['techSavvy','tyreWhisperer','politician'],['#1868DB','#F2C200','#E4002B'],team='williams',sl=40,con=c(2026,13,'equal','Dos años (2025-26) con opciones de extensión.'))
dr('fernando-alonso','Fernando','Alonso','ALO',14,'ES',None,(88,91,90,91,90,95,92,94,90,92,90,94,85),93,78,92,['rocketStart','politician','techSavvy','sundaySpecialist'],['#1FA2E0','#F6D300','#E4002B'],team='astonmartin',sl=40,con=c(2026,20,'first','Al terminar pasa a un rol de embajador si él quiere.'))
dr('lance-stroll','Lance','Stroll','STR',18,'CA',None,(76,79,82,87,79,80,73,87,76,70,76,76,83),80,68,56,['rocketStart','rainMaster','mediaShy'],['#CEDC00','#006F62','#FFFFFF'],team='astonmartin',sl=40,con=c(2026,12,'second','Hijo del dueño: su contrato se renueva solo mientras Lawrence Stroll controle el equipo. Hasta 2026 como mínimo; el equipo no dio el año.'))
dr('liam-lawson','Liam','Lawson','LAW',30,'NZ',None,(83,85,82,82,83,87,81,83,83,78,83,84,86),86,80,58,['comebackKid','consistentPoints'],['#F2F2F2','#E4002B','#111111'],team='racingbulls',academy='redbull',sl=40,con=c(2026,1,'equal','Un año.'))
dr('arvid-lindblad','Arvid','Lindblad','LIN',41,'GB',None,(82,81,78,79,82,76,76,80,81,73,83,78,83),91,74,56,['lateBraker'],['#E4002B','#0A2C6B','#F7C600'],team='racingbulls',academy='redbull',sl=40,con=c(2026,0.8,'equal','Un año, debutante.'))
dr('pierre-gasly','Pierre','Gasly','GAS',10,'FR',None,(87,87,85,88,82,84,85,81,85,86,85,83,87),88,62,68,['rainMaster','comebackKid'],['#F4F4F4','#0077D6','#E4002B'],team='alpine',sl=40,con=c(2028,12,'first','Extensión firmada en 2025.'))
dr('franco-colapinto','Franco','Colapinto','COL',43,'AR',None,(81,81,79,80,83,82,76,86,80,77,83,78,85),86,76,86,['fanFavourite','rocketStart','streetFighter'],['#74ACDF','#FFFFFF','#F6B40E'],team='alpine',academy='alpine',sl=40,con=c(2026,1,'second','Un año, con opción del equipo.'))
dr('esteban-ocon','Esteban','Ocon','OCO',31,'FR',None,(82,83,84,86,80,89,82,80,80,81,78,80,87),84,82,60,['tyreWhisperer','egoist'],['#0055A4','#FFFFFF','#EF4135'],team='haas',sl=40,con=c(2026,7,'equal','Dos años (2025-26).'))
dr('oliver-bearman','Oliver','Bearman','BEA',87,'GB',None,(86,85,80,84,87,82,78,83,83,78,86,82,85),92,80,66,['lateBraker','comebackKid'],['#E4002B','#F7C600','#0A2C6B'],team='haas',academy='ferrari',sl=40,con=c(2026,1,'equal','Dos años (2025-26). Sigue en la academia de Ferrari, que tiene prioridad sobre él.'))
dr('nico-hulkenberg','Nico','Hülkenberg','HUL',27,'DE',None,(86,86,87,88,82,84,87,83,84,89,86,86,84),87,52,62,['qualyBeast','rainMaster','techSavvy','mentor'],['#F5E000','#111111','#E4002B'],team='audi',sl=40,con=c(2027,7,'equal','Plurianual firmado en 2024; duración no publicada.'))
dr('gabriel-bortoleto','Gabriel','Bortoleto','BOR',5,'BR',None,(84,84,82,83,82,81,81,82,83,80,85,83,86),90,62,68,['consistentPoints','workaholic'],['#009C3B','#FFDF00','#002776'],team='audi',sl=40,con=c(2027,2,'equal','Plurianual firmado en 2024; duración no publicada.'))
dr('sergio-perez','Sergio','Pérez','PER',11,'MX',None,(80,84,90,80,84,88,81,80,81,81,76,80,84),85,58,84,['tyreWhisperer','streetFighter','fanFavourite'],['#006847','#FFFFFF','#CE1126'],team='cadillac',sl=40,con=c(2027,8,'equal','Plurianual firmado en agosto de 2025.'))
dr('valtteri-bottas','Valtteri','Bottas','BOT',77,'FI',None,(82,83,82,81,73,78,88,74,81,87,81,84,86),84,36,70,['teamPlayer','techSavvy','mentor'],['#0B3B8C','#FFFFFF','#E88FB4'],team='cadillac',sl=40,con=c(2027,5,'equal','Plurianual, con opción del equipo para 2027. Arrastra 5 lugares de sanción en la primera carrera que corra.'))
# ---------------- reservas y de pruebas ----------------
dr('yuki-tsunoda','Yuki','Tsunoda','TSU',22,'JP',None,(82,80,76,80,81,79,75,85,80,74,78,74,84),84,82,72,['hothead','rocketStart','fanFavourite'],['#E4002B','#F4F4F4','#0A2C6B'],team='redbull',academy='redbull',sl=40,con=c(2026,1.5,'reserve','Piloto de reserva y pruebas de Red Bull y Racing Bulls.'))
dr('ayumu-iwasa','Ayumu','Iwasa','IWA',None,'JP',None,(79,79,78,78,77,77,78,77,78,77,80,79,84),84,60,44,['workaholic'],['#E4002B','#F4F4F4','#1B1B1B'],series='OTHER',team='racingbulls',seriesTeam='Super Formula – Team Mugen',academy='redbull',sl=60,con=c(2026,0.4,'reserve','Reserva de Racing Bulls; campeón 2025 de la Super Formula.'))
dr('frederik-vesti','Frederik','Vesti','VES',None,'DK',None,(75,76,76,74,72,73,78,73,74,78,76,78,82),79,48,36,['teamPlayer','techSavvy'],['#C60C30','#FFFFFF','#00D7B6'],series='OTHER',team='mercedes',seriesTeam='IMSA – Cadillac Whelen',academy='mercedes',sl=40,con=c(2026,0.5,'reserve','Único reserva de Mercedes.'))
dr('antonio-giovinazzi','Antonio','Giovinazzi','GIO',99,'IT',None,(74,74,76,72,72,74,74,73,73,78,76,75,82),76,56,44,['teamPlayer'],['#009246','#F1F2F1','#CE2B37'],series='OTHER',team='ferrari',seriesTeam='WEC – Ferrari AF Corse',sl=40,con=c(2026,0.8,'reserve','Combina la reserva con el Hypercar en el Mundial de Resistencia.'))
dr('antonio-fuoco','Antonio','Fuoco','FUO',None,'IT',None,(76,79,81,78,77,78,80,74,78,80,76,79,83),79,62,38,['techSavvy','loyal'],['#E8002D','#F5E000','#1B1B1B'],series='OTHER',team='ferrari',seriesTeam='WEC – Ferrari AF Corse',sl=20,con=c(2026,0.6,'reserve','Piloto de desarrollo en el simulador.'))
dr('arthur-leclerc','Arthur','Leclerc','LEL',None,'MC',None,(70,72,72,70,70,70,72,71,70,74,72,72,80),75,50,52,['teamPlayer'],['#E8002D','#FFFFFF','#0055A4'],series='OTHER',team='ferrari',seriesTeam='GT – Ferrari',sl=5,con=c(2026,0.3,'reserve','Piloto de desarrollo en el simulador.'))
dr('leonardo-fornaroli','Leonardo','Fornaroli','FOR',None,'IT',None,(78,80,82,77,73,78,87,76,78,77,80,84,81),87,48,48,['iceCold','consistentPoints'],['#FF8000','#19B5D8','#111111'],team='mclaren',academy='mclaren',sl=70,con=c(2026,0.4,'reserve','Campeón de F3 2024 y F2 2025. Reserva y pruebas.'))
dr('pato-oward','Pato',"O'Ward",'OWA',None,'MX',None,(80,81,77,76,84,80,78,80,79,76,79,79,86),85,80,82,['fanFavourite','lateBraker'],['#FF8000','#006847','#111111'],series='OTHER',team='mclaren',seriesTeam='IndyCar – Arrow McLaren',sl=48,con=c(2027,3,'reserve','Prioriza la IndyCar; reserva cuando el calendario lo deja.'))
dr('paul-aron','Paul','Aron','ARO',None,'EE',None,(78,77,76,76,76,76,77,77,76,77,81,77,81),84,60,38,['workaholic'],['#0072CE','#111111','#FFFFFF'],team='alpine',academy='alpine',sl=55,con=c(2026,0.3,'reserve','Reserva y pruebas.'))
dr('luke-browning','Luke','Browning','BRO',None,'GB',None,(78,79,78,77,78,78,80,77,77,78,79,80,82),85,60,42,['consistentPoints'],['#1868DB','#F2F2F2','#E4002B'],series='OTHER',team='williams',seriesTeam='Super Formula – Kondo Racing',academy='williams',sl=50,con=c(2026,0.3,'reserve','Cuarto en la F2 2025; reserva de Williams.'))
dr('jak-crawford','Jak','Crawford','CRA',34,'US',None,(77,77,76,76,77,75,76,77,76,77,79,77,81),84,58,50,['workaholic'],['#0A3161','#B31942','#FFFFFF'],team='astonmartin',academy='astonmartin',sl=60,con=c(2026,0.4,'reserve','Tercer piloto. Subcampeón de la F2 2025.'))
dr('stoffel-vandoorne','Stoffel','Vandoorne','VAN',None,'BE',None,(76,77,80,77,73,78,81,74,82,84,78,79,80),78,40,44,['techSavvy','teamPlayer'],['#111111','#F5E000','#E4002B'],team='astonmartin',sl=40,con=c(2026,0.8,'reserve','Segundo reserva, con mucho peso en el simulador.'))
dr('zhou-guanyu','Zhou','Guanyu','ZHO',24,'CN',None,(76,76,78,73,73,73,80,80,74,76,76,78,84),78,42,78,['teamPlayer','rocketStart'],['#DE2910','#FFDE00','#111111'],team='cadillac',sl=40,con=c(2026,1,'reserve','Llega desde el banco de Ferrari.'))
dr('ryo-hirakawa','Ryo','Hirakawa','HIR',None,'JP',None,(75,78,80,76,74,77,81,73,79,80,74,80,82),77,50,34,['consistentPoints','teamPlayer'],['#E4002B','#FFFFFF','#111111'],series='OTHER',team='haas',seriesTeam='WEC – Toyota Racing',sl=40,con=c(2026,0.5,'reserve','Vínculo a través de Toyota.'))
# ---------------- agentes libres y otras categorías ----------------
dr('jack-doohan','Jack','Doohan','DOO',7,'AU',None,(77,76,75,75,75,74,72,75,75,75,77,73,83),82,72,58,['crasher'],['#FFCD00','#00843D','#0A2C6B'],series='FREE',sl=40)
dr('victor-martins','Victor','Martins','VMA',None,'FR',None,(80,77,73,77,78,74,71,74,75,76,78,72,81),83,72,38,['qualyBeast','crasher'],['#0055A4','#FFFFFF','#F7C600'],series='OTHER',seriesTeam='WEC – Alpine Endurance Team',sl=30)
dr('richard-verschoor','Richard','Verschoor','VSC',None,'NL','2000-12-16',(77,78,78,78,78,77,77,76,76,77,76,78,82),80,60,34,['comebackKid'],['#FF6A00','#FFFFFF','#111111'],series='OTHER',seriesTeam='ELMS – Duqueine (LMP2)',sl=42)
dr('felipe-drugovich','Felipe','Drugovich','DRU',None,'BR',None,(78,79,79,81,75,76,81,76,78,81,77,79,83),83,50,46,['rainMaster','techSavvy'],['#009C3B','#FFDF00','#111111'],series='OTHER',seriesTeam='Fórmula E – Andretti',sl=40)
dr('theo-pourchaire','Théo','Pourchaire','POU',None,'FR',None,(78,77,75,77,76,76,75,76,78,78,78,76,82),84,62,40,['adaptable'][:0],['#0055A4','#FFFFFF','#E4002B'],series='OTHER',seriesTeam='WEC – Peugeot',sl=40)
dr('mick-schumacher','Mick','Schumacher','MSC',47,'DE',None,(75,76,77,79,75,74,74,74,75,78,73,73,83),79,58,86,['fanFavourite','rainMaster'],['#E4002B','#FFFFFF','#111111'],series='OTHER',seriesTeam='IndyCar – Rahal Letterman Lanigan',sl=40)
dr('kevin-magnussen','Kevin','Magnussen','MAG',20,'DK',None,(77,78,73,78,80,90,74,87,76,76,77,78,83),79,94,58,['rocketStart','teamPlayer'],['#C60C30','#FFFFFF','#111111'],series='OTHER',seriesTeam='WEC – BMW M Team WRT',sl=40)
dr('logan-sargeant','Logan','Sargeant','SAR',2,'US',None,(73,73,72,70,73,71,68,72,71,70,71,69,83),77,60,48,['crasher'],['#0A3161','#B31942','#FFFFFF'],series='OTHER',seriesTeam='WEC – Proton (LMGT3)',sl=40)
dr('nyck-de-vries','Nyck','de Vries','DEV',21,'NL',None,(78,77,77,80,75,76,77,74,84,85,76,75,80),80,56,44,['techSavvy'],['#FF6A00','#0A2C6B','#FFFFFF'],series='OTHER',seriesTeam='Fórmula E – Mahindra',sl=40)
dr('robert-kubica','Robert','Kubica','KUB',88,'PL',None,(74,78,79,80,76,82,80,78,76,86,74,84,78),78,60,80,['techSavvy','comebackKid','fanFavourite'],['#FFFFFF','#DC143C','#111111'],series='OTHER',seriesTeam='WEC – Ferrari AF Corse #83',sl=40)
dr('romain-grosjean','Romain','Grosjean','GRO',8,'FR',None,(78,77,74,78,79,79,70,77,74,79,76,72,80),80,76,74,['comebackKid','hothead'],['#0055A4','#FFFFFF','#EF4135'],series='OTHER',seriesTeam='IndyCar – Dale Coyne Racing',sl=35)
dr('marcus-ericsson','Marcus','Ericsson','ERI',9,'SE',None,(75,78,79,72,76,78,79,76,75,78,74,79,82),78,50,46,['tyreWhisperer'],['#006AA7','#FECC02','#111111'],series='OTHER',seriesTeam='IndyCar – Andretti Global',sl=20)
dr('alex-palou','Álex','Palou','PAL',None,'ES',None,(85,89,90,80,83,84,92,80,85,87,84,93,87),90,52,64,['iceCold','tyreWhisperer','consistentPoints'],['#F6D300','#0A2C6B','#E4002B'],series='OTHER',seriesTeam='IndyCar – Chip Ganassi Racing',sl=120,con=c(2027,4,'first','Contrato con Chip Ganassi: sacarlo cuesta una rescisión.'))
dr('kyle-kirkwood','Kyle','Kirkwood','KIR',None,'US','1998-10-19',(82,82,78,73,82,79,79,79,77,78,78,80,85),85,66,44,['streetFighter'],['#0A3161','#F7C600','#FFFFFF'],series='OTHER',seriesTeam='IndyCar – Andretti Global',sl=14)
dr('christian-lundgaard','Christian','Lundgaard','LUN',None,'DK','2001-07-23',(81,83,81,78,81,79,82,78,79,80,79,81,85),86,58,42,['consistentPoints'],['#C60C30','#FFFFFF','#FF8000'],series='OTHER',seriesTeam='IndyCar – Arrow McLaren',sl=11)
dr('josef-newgarden','Josef','Newgarden','NEW',None,'US','1990-12-22',(82,83,80,72,87,82,77,80,76,81,73,80,89),84,78,70,['lateBraker','fanFavourite'],['#F7C600','#0A3161','#B31942'],series='OTHER',seriesTeam='IndyCar – Team Penske',sl=11)
dr('scott-mclaughlin','Scott','McLaughlin','MCL',None,'NZ','1993-06-10',(83,81,78,76,80,80,79,79,77,80,83,79,87),85,64,60,['qualyBeast','fanFavourite'],['#F7C600','#111111','#FFFFFF'],series='OTHER',seriesTeam='IndyCar – Team Penske',sl=41)
dr('david-malukas','David','Malukas','MAL',None,'US','2001-09-27',(78,78,76,72,79,77,76,77,75,74,76,77,83),82,66,42,[],['#FDB913','#006A44','#C1272D'],series='OTHER',seriesTeam='IndyCar – Team Penske',sl=3)
dr('dennis-hauger','Dennis','Hauger','HAU',None,'NO','2003-03-17',(78,77,76,75,76,75,78,76,75,76,78,77,83),83,58,36,[],['#BA0C2F','#FFFFFF','#00205B'],series='OTHER',seriesTeam='IndyCar – Dale Coyne Racing',sl=25)
dr('pascal-wehrlein','Pascal','Wehrlein','WEH',94,'DE',None,(82,82,84,78,80,84,84,79,91,84,79,83,82),84,60,48,['techSavvy','iceCold'],['#111111','#E4002B','#F7C600'],series='OTHER',seriesTeam='Fórmula E – Porsche',sl=50)
dr('jake-dennis','Jake','Dennis','DEN',None,'GB','1995-06-16',(79,81,82,76,80,82,83,77,89,85,76,82,82),82,58,38,['techSavvy','consistentPoints'],['#E4002B','#0A2C6B','#FFFFFF'],series='OTHER',seriesTeam='Fórmula E – Andretti',sl=45)
dr('nick-cassidy','Nick','Cassidy','CAS',None,'NZ','1994-08-19',(80,84,85,78,88,82,82,78,92,82,80,82,81),84,62,40,['sundaySpecialist'],['#111111','#FFFFFF','#E4002B'],series='OTHER',seriesTeam='Fórmula E – Citroën Racing',sl=70)
dr('oliver-rowland','Oliver','Rowland','ROW',None,'GB','1992-08-10',(80,82,82,78,87,85,79,79,90,81,78,80,79),82,72,42,['sundaySpecialist'],['#C3002F','#FFFFFF','#111111'],series='OTHER',seriesTeam='Fórmula E – Nissan',sl=40)
dr('mitch-evans','Mitch','Evans','EVA',None,'NZ','1994-06-24',(82,83,82,82,84,82,79,78,90,82,78,78,81),84,64,42,['comebackKid'],['#111111','#FFFFFF','#C9A227'],series='OTHER',seriesTeam='Fórmula E – Jaguar TCS Racing',sl=53)
dr('antonio-felix-da-costa','António','Félix da Costa','DAC',None,'PT','1991-08-31',(80,83,83,80,81,83,82,78,90,84,78,82,81),82,62,46,['fanFavourite'],['#046A38','#DA291C','#FFE900'],series='OTHER',seriesTeam='Fórmula E – Jaguar TCS Racing',sl=30)
dr('taylor-barnard','Taylor','Barnard','BAR',None,'GB','2004-06-01',(78,77,75,76,77,75,77,77,82,73,80,79,81),85,60,34,[],['#C9A227','#111111','#FFFFFF'],series='OTHER',seriesTeam='Fórmula E – DS Penske',sl=12)
dr('dan-ticktum','Dan','Ticktum','TIC',None,'GB','1999-06-08',(81,78,73,77,81,76,70,74,82,77,76,64,80),82,90,40,['hothead','qualyBeast'],['#E4002B','#111111','#FFFFFF'],series='OTHER',seriesTeam='Fórmula E – Cupra Kiro',sl=6)
dr('zane-maloney','Zane','Maloney','MLN',None,'BB','2003-10-02',(78,76,74,76,78,74,74,79,77,74,76,74,81),81,72,40,['rocketStart'],['#00267F','#FFC726','#111111'],series='OTHER',seriesTeam='Fórmula E – Lola Yamaha ABT',sl=20)
dr('kakunoshin-ohta','Kakunoshin','Ohta','OTA',None,'JP','1999-06-22',(80,80,78,77,79,77,77,77,78,77,75,79,82),83,70,34,['lateBraker'],['#E4002B','#FFFFFF','#0A2C6B'],series='OTHER',seriesTeam='Super Formula – Dandelion Racing',sl=30)
dr('sho-tsuboi','Sho','Tsuboi','TSB',None,'JP','1995-05-21',(80,82,84,80,79,80,84,77,79,81,73,83,82),82,48,32,['tyreWhisperer','consistentPoints'],['#111111','#E4002B','#FFFFFF'],series='OTHER',seriesTeam="Super Formula – TOM'S",sl=55)
dr('tadasuke-makino','Tadasuke','Makino','MAK',None,'JP','1997-06-28',(78,79,78,77,77,77,78,76,77,78,73,78,82),80,58,30,[],['#0A2C6B','#F7C600','#FFFFFF'],series='OTHER',seriesTeam='Super Formula – Dandelion Racing',sl=30)
dr('igor-fraga','Igor','Fraga','FRA',None,'BR','1998-09-26',(78,79,78,76,79,77,77,76,78,77,77,77,81),83,60,36,['comebackKid'],['#009C3B','#E4002B','#FFFFFF'],series='OTHER',seriesTeam='Super Formula – Nakajima Racing',sl=18)
dr('sacha-fenestraz','Sacha','Fenestraz','FEN',None,'AR','1999-07-28',(77,76,75,76,76,75,74,76,79,75,75,74,82),80,58,40,[],['#74ACDF','#FFFFFF','#0055A4'],series='OTHER',seriesTeam="Super Formula – TOM'S",sl=12)
dr('robert-shwartzman','Robert','Shwartzman','SHW',None,'IL',None,(79,78,76,77,76,75,77,77,77,81,82,77,82),82,58,40,['techSavvy'],['#0038B8','#FFFFFF','#111111'],series='FREE',sl=40)
dr('callum-ilott','Callum','Ilott','ILO',None,'GB',None,(79,79,79,77,77,77,79,77,77,80,78,78,83),82,58,38,[],['#0A2C6B','#E4002B','#FFFFFF'],series='FREE',sl=20)
dr('brendon-hartley','Brendon','Hartley','HAR',28,'NZ',None,(76,80,83,78,75,79,85,74,83,84,73,83,81),80,44,36,['tyreWhisperer','techSavvy'],['#111111','#FFFFFF','#E4002B'],series='OTHER',seriesTeam='WEC – Toyota Racing',sl=40)
for d in L:
    if not d['traits']: pass
def level(a): return .22*a['pace']+.22*a['racePace']+sum(a[k] for k in AK[2:])*.56/11
ALLOWED=set('rainMaster qualyBeast tyreWhisperer lateBraker streetFighter crasher iceCold hothead teamPlayer egoist fanFavourite techSavvy slowStarter rocketStart comebackKid moneyDriven loyal partyLife workaholic politician mediaShy mentor injuryProne sundaySpecialist consistentPoints homeHero'.split())
if __name__=='__main__':
    for d in L:
        assert set(d['traits'])<=ALLOWED,(d['id'],d['traits'])
        lv=level(d['attrs'])
        if d['potential']<lv: print('potencial bajo',d['id'],round(lv,1),d['potential']); d['potential']=int(lv+1)
    json.dump(L,open(OUT+'drivers.json','w'),ensure_ascii=False,indent=1)
    print(len(L),'pilotos;', len([d for d in L if d.get('contract') and d['contract']['role']!='reserve' and d.get('team')]),'titulares')
    for d in sorted(L,key=lambda d:-level(d['attrs']))[:26]: print(f"{d['id']:20s} {level(d['attrs']):.1f} pot {d['potential']} {d['career']['starts']}/{d['career']['wins']}/{d['career']['poles']}")
    print([d['code'] for d in L if [x['code'] for x in L].count(d['code'])>1])
