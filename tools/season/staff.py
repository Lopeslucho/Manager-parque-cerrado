import json,re,hashlib,random
OUT='/home/user/manager-parque-cerrado/src/core/data/json/'
W=dict(teamPrincipal=dict(leadership=.4,negotiation=.2,communication=.2,strategy=.2),technicalDirector=dict(leadership=.25,aero=.25,mech=.2,innovation=.3),headAero=dict(aero=.65,innovation=.25,leadership=.1),chiefDesigner=dict(mech=.45,innovation=.25,reliability=.2,aero=.1),headPerformance=dict(mech=.35,strategy=.25,aero=.2,reliability=.2),headStrategy=dict(strategy=.7,communication=.2,leadership=.1),sportingDirector=dict(leadership=.35,strategy=.25,communication=.2,negotiation=.2),raceEngineer=dict(communication=.45,strategy=.25,mech=.3),pitCrewChief=dict(leadership=.4,reliability=.4,communication=.2),commercialDirector=dict(negotiation=.6,communication=.4),academyDirector=dict(scouting=.5,leadership=.25,communication=.25),scout=dict(scouting=.8,communication=.2),headPU=dict(reliability=.4,innovation=.35,mech=.25))
TOP=dict(teamPrincipal=12,technicalDirector=8.5,headAero=2.8,chiefDesigner=2.4,headPerformance=1.8,headStrategy=.9,sportingDirector=1.6,raceEngineer=.7,pitCrewChief=.35,commercialDirector=1.8,academyDirector=.7,scout=.25,headPU=2.4)
KEYS=['aero','mech','innovation','leadership','strategy','communication','negotiation','scouting','reliability']
TECH={'technicalDirector','headAero','chiefDesigner','headPerformance','headPU','raceEngineer'}
AB=dict(TP='teamPrincipal',TD='technicalDirector',AE='headAero',CD='chiefDesigner',PF='headPerformance',ST='headStrategy',SD='sportingDirector',RE='raceEngineer',PC='pitCrewChief',CO='commercialDirector',AC='academyDirector',SC='scout',PU='headPU')
L=[]
tr=str.maketrans('áàâäãåéèêëíìîïóòôöõøúùûüñçğšžłý','aaaaaaeeeeiiiioooooouuuuncgszly')
def slug(n): return re.sub(r'[^a-z0-9]+','-',n.lower().translate(tr)).strip('-')
def p(role,team,name,nat,q,until=None,birth=None,x=False,eng=None,traits='',idx=1,**ov):
    role=AB[role]; id=('x-' if x else '')+slug(name)
    r=random.Random(int(hashlib.md5(id.encode()).hexdigest()[:8],16)); w=W[role]; a={}
    for k in KEYS:
        base=q+r.gauss(0,3.2) if k in w else r.gauss(52+(q-70)*.25+(6 if role in TECH and k in('aero','mech','innovation','reliability') else 0),6.5)
        a[k]=ov.get(k,base)
    # recentrar los atributos propios del puesto sin tocar los fijados a mano
    for _ in range(4):
        e=q-sum(a[k]*w[k] for k in w)/sum(w.values()); free=[k for k in w if k not in ov]
        if not free: break
        s=sum(w[k] for k in free)/sum(w.values())
        for k in free: a[k]=min(97,max(20,a[k]+e/s))
    a={k:int(round(min(97,max(15,a[k])))) for k in KEYS}
    rate=sum(a[k]*w[k] for k in w)/sum(w.values())
    sal=max(.06,round(TOP[role]*(rate/95)**5*idx,2))
    d=dict(id=id,name=name,nat=nat)
    if birth: d['birth']=birth
    elif x: d['birth']=f"{r.randint(1966,1990)}-{r.randint(1,12):02d}-{r.randint(1,28):02d}"
    d['role']=role
    if team: d['team']=team
    if eng: d['engineerOf']=eng
    d['attrs']=a; d['salaryM']=sal
    if team: d['until']=until or 2026+r.choice([1,1,2,2,3])
    if traits: d['traits']=traits.split()
    L.append(d)
X=dict(x=True)
# ---------- Mercedes
t='mercedes'
p('TP',t,'Toto Wolff','AT',94,2030,'1972-01-12',traits='politician workaholic',negotiation=96)
p('TD',t,'James Allison','GB',94,2028,'1968-02-21',traits='mentor',innovation=92)
p('AE',t,'Jarrod Murphy','GB',88)
p('CD',t,'John Owen','GB',90,2026)
p('PF',t,'Andrew Shovlin','GB',90,2028,traits='loyal')
p('ST',t,'Rosie Wait','GB',85,2028)
p('SD',t,'Ron Meadows','GB',87,2027,'1964-02-07',traits='loyal')
p('RE',t,'Marcus Dudley','GB',83,2028,eng='george-russell')
p('RE',t,'Peter Bonnington','GB',93,2028,'1975-02-12',eng='kimi-antonelli',traits='mentor iceCold',communication=95)
p('PC',t,'Matt Deane','GB',84,2027)
p('CO',t,'Richard Sanders','GB',88,2028)
p('AC',t,'Gwen Lagrue','FR',93,2028,scouting=95)
p('SC',t,'Emil Haverkamp','NL',80,**X)
p('PU',t,'Hywel Thomas','GB',92,2028,'1972-09-18')
p('TD',t,'Simone Resta','IT',82,2027,'1970-09-14')
# ---------- Ferrari
t='ferrari'
p('TP',t,'Frédéric Vasseur','FR',86,2027,'1968-05-28',scouting=84)
p('TD',t,'Loïc Serra','FR',87,2028,'1972-03-30',mech=93)
p('AE',t,'Diego Tondi','IT',86)
p('CD',t,'Fabio Montecchi','IT',85)
p('PF',t,'Matteo Togninalli','IT',84)
p('ST',t,'Ravin Jain','GB',82,2027,'1994-07-06')
p('SD',t,'Diego Ioverno','IT',82,2027,'1974-05-31')
p('RE',t,'Bryan Bozzi','IT',84,2028,eng='charles-leclerc')
p('RE',t,'Carlo Santi','IT',80,2027,eng='lewis-hamilton')
p('PC',t,'Renzo Bellavista','IT',89,**X)
p('CO',t,'Lorenzo Giorgetti','IT',89,2027)
p('AC',t,"Jérôme d'Ambrosio",'BE',84,2027,'1985-12-27')
p('SC',t,'Marco Bellandi','IT',79,**X)
p('PU',t,'Enrico Gualtieri','IT',86,2028,'1975-02-21')
p('RE',t,'Riccardo Adami','IT',81,2027,'1973-11-27')
# ---------- McLaren
t='mclaren'
p('TP',t,'Andrea Stella','IT',95,2029,'1971-02-22',traits='mentor iceCold teamPlayer',leadership=96)
p('TD',t,'Neil Houldey','GB',88,2028)
p('AE',t,'Peter Prodromou','GB',93,2027,'1969-01-14',aero=95)
p('CD',t,'Rob Marshall','GB',94,2028,'1968-04-14',innovation=95)
p('PF',t,'Mark Temple','GB',89,2028)
p('ST',t,'Randeep Singh','GB',88,2028)
p('SD',t,'Will Courtenay','GB',85,2029,strategy=93)
p('RE',t,'Will Joseph','GB',89,2028,eng='lando-norris')
p('RE',t,'Tom Stallard','GB',89,2028,'1978-09-11',eng='oscar-piastri',traits='teamPlayer')
p('PC',t,'Charlie Hooper','GB',82,2027)
p('CO',t,'Matt Dennington','GB',93,2028)
p('AC',t,'Warren Hughes','GB',80,2027,'1969-01-19')
p('SC',t,'Callum Penrose','GB',77,**X)
# ---------- Red Bull
t='redbull'
p('TP',t,'Laurent Mekies','FR',88,2028,'1977-04-28',traits='teamPlayer')
p('TD',t,'Pierre Waché','FR',92,2028,'1974-12-10',mech=93)
p('AE',t,'Enrico Balbo','IT',89)
p('CD',t,'Craig Skinner','GB',90,2027,'1970-10-21')
p('PF',t,'Ben Waterhouse','GB',90,2028)
p('ST',t,'Hannah Schmitz','GB',93,2028,'1985-05-02',traits='iceCold',strategy=95)
p('SD',t,'Stephen Knowles','GB',80,2027)
p('RE',t,'Gianpiero Lambiase','GB',95,2027,'1980-10-14',eng='max-verstappen',communication=96)
p('RE',t,'Richard Wood','GB',80,2028,eng='isack-hadjar')
p('PC',t,'Matt Caller','GB',89,2028)
p('CO',t,'Paul Gandolfi','GB',86,2028)
p('AC',t,'Guillaume Rocquelin','FR',84,2027)
p('SC',t,'Lukas Edelbauer','AT',86,**X)
p('PU',t,'Ben Hodgkinson','GB',92,2029,'1975-06-15',innovation=93)
# ---------- Racing Bulls
t='racingbulls'
p('TP',t,'Alan Permane','GB',81,2028,'1967-02-04',strategy=86)
p('TD',t,'Tim Goss','GB',82,2027,'1963-02-28')
p('AE',t,'Silvano Marchetto','IT',78,**X)
p('CD',t,'Andrea Landi','IT',80,2027)
p('PF',t,'Guillaume Cattelani','FR',81,2027)
p('ST',t,'Matteo Rinaldoni','IT',76,**X)
p('SD',t,'Marco Perrone','IT',77,2027)
p('RE',t,'Alexandre Iliopoulos','FR',77,2027,eng='liam-lawson')
p('RE',t,'Pierre Hamelin','FR',79,2027,eng='arvid-lindblad')
p('PC',t,'Davide Fregnani','IT',83,**X)
p('CO',t,'Isabella Corsaro','IT',78,**X)
p('AC',t,'Thomas Kirchleitner','AT',76,**X)
p('SC',t,'Nina Aldersey','GB',74,**X)
# ---------- Alpine
t='alpine'
p('TP',t,'Flavio Briatore','IT',82,2027,'1950-04-12',traits='politician',idx=.6,negotiation=93)
p('TD',t,'David Sanchez','FR',84,2028,'1980-01-31',aero=89)
p('AE',t,'Michael Broadhurst','GB',80,2028)
p('CD',t,'Joe Burnell','GB',79,2027)
p('PF',t,'Vin Dhanani','GB',79,2028)
p('ST',t,'Oliver Pemberton-Lacey','GB',74,**X)
p('SD',t,'Steve Nielsen','GB',85,2028,'1964-07-02')
p('RE',t,'Josh Peckett','GB',77,2027,eng='pierre-gasly')
p('RE',t,'Stuart Barlow','GB',76,2027,eng='franco-colapinto')
p('PC',t,'Rob Cherry','GB',78,2027)
p('CO',t,'Mathilde Verancourt','FR',75,**X)
p('AC',t,'Julian Rouse','GB',80,2027)
p('SC',t,'Bastien Lormier','FR',74,**X)
# ---------- Haas
t='haas'
p('TP',t,'Ayao Komatsu','JP',84,2028,'1976-01-28',traits='teamPlayer workaholic')
p('TD',t,'Andrea De Zordo','IT',77,2027,'1974-05-01')
p('AE',t,'Davide Paganelli','IT',76)
p('CD',t,'Tom Coupland','GB',75)
p('PF',t,'Damien Brayshaw','GB',77)
p('ST',t,'Carine Cridelich','FR',79,2028)
p('SD',t,'Mark Lowe','GB',76)
p('RE',t,'Laura Müller','DE',78,2027,eng='esteban-ocon')
p('RE',t,"Ronan O'Hare",'IE',78,2027,eng='oliver-bearman')
p('PC',t,'Toby Marlingford','GB',66,**X)
p('CO',t,'Grant Ellisor','US',73,**X)
p('AC',t,'Paige Whitcombe','US',64,**X)
p('SC',t,'Kenji Morohashi','JP',66,**X)
# ---------- Audi
t='audi'
p('TP',t,'Jonathan Wheatley','GB',84,2028,'1967-05-07',strategy=88)
p('TD',t,'James Key','GB',82,2027,'1972-01-14')
p('AE',t,'Alessandro Cinelli','IT',79)
p('CD',t,'Eric Gandelin','FR',80)
p('PF',t,'Stefano Sordo','IT',79)
p('ST',t,'Jan Wittenbach','DE',76,**X)
p('SD',t,'Iñaki Rueda','ES',81,2028,'1978-08-06',strategy=84)
p('RE',t,'Steven Petrik','GB',80,2027,eng='nico-hulkenberg')
p('RE',t,'José Manuel López','ES',79,2027,eng='gabriel-bortoleto')
p('PC',t,'Lee Stevenson','GB',85,2028)
p('CO',t,'Stefano Battiston','IT',82,2027)
p('AC',t,'Allan McNish','GB',78,2028,'1969-12-29')
p('SC',t,'Reto Aeschlimann','CH',70,**X)
p('PU',t,'Stefan Dreyer','DE',83,2028)
p('TP',t,'Mattia Binotto','IT',82,2029,'1969-11-03',innovation=84,mech=84)
# ---------- Williams
t='williams'
p('TP',t,'James Vowles','GB',87,2029,'1979-06-20',traits='workaholic',strategy=94,communication=91)
p('TD',t,'Pat Fry','GB',82,2026,'1964-03-17')
p('AE',t,'Adam Kenyon','GB',77)
p('CD',t,'Matt Harman','GB',79,2028)
p('PF',t,'Duncan Astbury','GB',76,**X)
p('ST',t,'Harriet Colebrooke','GB',78,**X)
p('SD',t,'Sven Smeets','BE',82,2028,'1972-05-12')
p('RE',t,'James Urwin','GB',81,2027,eng='alexander-albon')
p('RE',t,'Gaëtan Jégo','FR',82,2027,eng='carlos-sainz')
p('PC',t,'Dave Redding','GB',77,2027)
p('CO',t,'James Bower','GB',86,2028)
p('AC',t,'Louisa Farnham-Reid','GB',75,**X)
p('SC',t,'Peter Kestrel','GB',73,**X)
# ---------- Aston Martin
t='astonmartin'
p('TP',t,'Adrian Newey','GB',72,2030,'1958-12-26',traits='techSavvy mediaShy',idx=6,aero=97,innovation=96,mech=88)
p('TD',t,'Enrico Cardile','IT',85,2029,'1975-04-05',aero=89)
p('AE',t,'Gioacchino Vino','IT',80)
p('CD',t,'Giles Wood','GB',80,2028)
p('PF',t,'Mike Krack','LU',80,2027,'1972-03-18')
p('ST',t,'Peter Hall','GB',78,2027)
p('SD',t,'Andy Stevenson','GB',82,2027,'1967-09-20',traits='loyal')
p('RE',t,'Andrew Vizard','GB',78,2027,eng='fernando-alonso')
p('RE',t,'Gary Gannon','US',78,2027,eng='lance-stroll')
p('PC',t,'Simon Trelawny','GB',79,**X)
p('CO',t,'Jefferson Slack','US',88,2028)
p('AC',t,'Beatriz Llorente','ES',72,**X)
p('SC',t,'Edwin Marsham','GB',73,**X)
p('PU',t,'Tetsushi Kakuda','JP',80,2027)
p('PU',t,'Andy Cowell','GB',90,2027,'1969-02-12',leadership=86)
# ---------- Cadillac
t='cadillac'
p('TP',t,'Graeme Lowdon','GB',77,2028,'1965-04-23')
p('TD',t,'Nick Chester','GB',76,2028,'1969-03-22')
p('AE',t,'Jon Tomlinson','GB',72)
p('CD',t,'John McQuilliam','GB',73)
p('PF',t,'Xavier Marcos Padrós','ES',73,2027)
p('ST',t,'Kyle Brannigan','US',68,**X)
p('SD',t,'Peter Crolla','GB',74,2027)
p('RE',t,'Carlo Pasetti','IT',74,2027,eng='sergio-perez')
p('RE',t,'John Howard','GB',74,2027,eng='valtteri-bottas')
p('PC',t,'Nathan Oakhurst','US',62,**X)
p('CO',t,'Lauren Teixeira','US',84,2028)
p('AC',t,'Marc Hynes','GB',74,2027,'1978-02-26')
p('SC',t,'Travis Holloman','US',68,**X)
p('PU',t,"Russ O'Blenes",'US',72,2029)
p('TD',t,'Pat Symonds','GB',78,2027,'1953-06-11',idx=.6)
assert all(x.get('team') for x in L); NT=len(L)
# ---------- Mercado: reales sin equipo de F1 a enero de 2026
t=None
p('TP',t,'Christian Horner','GB',92,None,'1973-11-16',traits='politician',negotiation=94)
p('TP',t,'Guenther Steiner','IT',76,None,'1965-04-07',traits='fanFavourite',communication=88)
p('TP',t,'Otmar Szafnauer','US',79,None,'1964-08-13')
p('TP',t,'Oliver Oakes','GB',74,None,'1988-01-11',scouting=82)
p('TP',t,'Marcin Budkowski','PL',78,None,'1977-04-23',innovation=78)
p('TP',t,'Andreas Seidl','DE',82,None)
p('TP',t,'Jost Capito','DE',75,None,'1958-09-29')
p('TP',t,'Franz Tost','AT',77,None,'1956-01-20',traits='mentor workaholic',scouting=86)
p('TP',t,'Claire Williams','GB',70,None,'1976-07-21')
p('AC',t,'Helmut Marko','AT',90,None,'1943-04-27',traits='politician',scouting=94)
p('TD',t,'Dan Fallows','GB',83,None,'1973-11-13',aero=89)
p('TD',t,'Mike Elliott','GB',83,None,aero=88)
p('TD',t,'Aldo Costa','IT',84,None,'1961-06-05',mech=91)
p('TD',t,'Paddy Lowe','GB',80,None,'1962-04-08')
p('AE',t,'Eric Blandin','FR',83,None)
p('AE',t,'Dirk de Beer','ZA',78,None,'1963-06-02')
p('CD',t,'Luca Furbatto','IT',79,None,'1972-05-11')
p('PF',t,'Rob Smedley','GB',80,None,'1973-11-28',communication=88)
p('RE',t,'Xevi Pujolar','ES',79,None,'1973-01-03')
p('ST',t,'Bernadette Collins','GB',83,None,traits='iceCold',communication=88)
p('ST',t,'Ruth Buscombe','GB',82,None,communication=89)
p('SD',t,'Beat Zehnder','CH',83,None,traits='loyal')
p('SD',t,'Bruno Famin','FR',74,None)
p('PU',t,'Rémi Taffin','FR',79,None)
# ficticios para que haya mercado en todos los puestos
for r,n,nat,q in [
 ('AE','Priya Raghunathan','IN',81),('AE','Hugo Lindqvist','SE',76),('AE','Tomás Echeverri','CO',72),
 ('CD','Katarzyna Wolniak','PL',78),('CD','Ryo Hasebe','JP',73),
 ('PF','Mateus Carvalhosa','BR',76),('PF','Ingrid Solheim','NO',72),
 ('ST','Santiago Iturralde','AR',77),('ST','Mei-Ling Khoo','SG',73),
 ('SD','Pascal Vandermeer','BE',74),
 ('RE','Agustín Barrenechea','AR',76),('RE','Freya Donnelly','IE',74),('RE','Luca Zanforlin','IT',72),('RE','Kaito Sugimori','JP',70),
 ('PC','Bjarne Holdt','DK',81),('PC','Ezequiel Montarcé','AR',74),('PC','Craig Pettifer','GB',69),
 ('CO','Valentina Sarmiento','CO',82),('CO','Omar Al Harthi','AE',79),('CO','Georgina Ashdown','GB',73),
 ('AC','Renata Figueirôa','BR',77),('AC','Marek Dvorsky','CZ',71),
 ('SC','Facundo Lavalleja','UY',84),('SC','Aino Peltomaa','FI',80),('SC','Yannick Delcour','BE',75),('SC','Hendrik Vosloo','ZA',69),
 ('PU','Sabine Althaus','DE',82),('PU','Daichi Noguera','JP',77),('PU','Emmanuel Castelain','FR',73)]:
    p(r,None,n,nat,q,x=True)
if __name__=='__main__':
    ids=[x['id'] for x in L]; assert len(ids)==len(set(ids)),[i for i in ids if ids.count(i)>1]
    json.dump(L,open(OUT+'staff.json','w'),ensure_ascii=False,indent=1)
    print(NT,len(L)-NT,sum(i.startswith('x-') for i in ids))
    for x in L[:4]+[next(y for y in L if y['id']=='adrian-newey')]: print(x['name'],x['attrs'],x['salaryM'])
