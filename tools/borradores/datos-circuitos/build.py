# -*- coding: utf-8 -*-
import json,math,sys
sys.path.insert(0,'/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/src')
from base import *
import clim as CL
OUT='/home/user/manager-parque-cerrado/src/core/data/json/'
W=json.load(open('/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/wiki/boxes.json'))
MD=[31,28.25,31,30,31,30,31,31,30,31,30,31]
# umbral de lluvia de la estación -> factor a días >=1 mm
RD={'albert-park':.72,'shanghai':.75,'suzuka':.88,'miami':.75,'montreal':.76,'cota':.75,'mexico':.72,'las-vegas':.72,'istanbul':.75,'hockenheim':.70,'buenos-aires':.80,'indianapolis':.75,'singapore':.80,'sepang':.90}
RDFROM={'monza':'x-milan','imola':'x-bologna','kyalami':'x-joburg','estoril':'x-lisbon'}
# corrección estación -> circuito (máx, mín)
ADJ={'suzuka':(.3,0),'barcelona':(1.5,-2),'red-bull-ring':(0.8,.8),'silverstone':(0,0),'zandvoort':(-.8,1.3),'madring':(.8,-2.2),'cota':(.3,-2),'mexico':(.3,0),'interlagos':(-.3,-.3),'nurburgring':(-.8,-.5),'yas-marina':(-1.5,1.5),'portimao':(0,-.5),'hungaroring':(-.3,-.3),'sepang':(-.8,0)}
HUMW={'shanghai','suzuka','bahrain','jeddah','miami','monaco','barcelona','hungaroring','zandvoort','madring','baku','singapore','cota','mexico','interlagos','las-vegas','lusail','yas-marina','istanbul','hockenheim','sepang','buenos-aires','estoril','mugello','magny-cours','indianapolis'}
TF={'albert-park':.85,'shanghai':.9,'suzuka':.95,'silverstone':.92,'spa':.92,'zandvoort':.9,'mexico':1.22,'interlagos':1.02,'bahrain':.88,'jeddah':.95,'yas-marina':.9,'lusail':.9,'miami':1.0,'cota':.95,'las-vegas':.95}
def climate(c):
    la=B[c][5]; d=W['x-milan' if c=='monza' else c]['d']; q=CL.clim(c); o=[]
    src=W[RDFROM[c]]['d'] if c in RDFROM else d
    for m in range(1,13):
        mx=d['mx'][m-1]+ADJ.get(c,(0,0))[0]; mn=d['mn'][m-1]+ADJ.get(c,(0,0))[1]
        rd=src['rd'][m-1]/MD[m-1]*RD.get(c,1) if src['rd'] else q[m]['rain']
        if c=='lusail': rd=q[m]['rain']
        hum=(src['h'] or d['h'])[m-1] if c in HUMW else q[m]['hum']
        dec=-23.44*math.cos(math.radians(360/365*((m-1)*30.4+15+10)))
        el=90-abs(la-dec); s=max(0.1,math.sin(math.radians(el)))
        tr=mx+25*s*TF.get(c,1)
        o.append(dict(month=m,airMin=round(mn),airMax=round(mx),trackMax=round(tr),rainProb=round(max(rd,.01),2),humidity=round(hum),wind=round(q[m]['wind']*1.1)))
    return o
C5=lambda x:max(3,min(98,int(round(x))))
def post(kn,prior,m): k,n=kn; return round((k+prior*m)/(n+m),2)
def circuits():
    out=[]
    for c,b in B.items():
        tr,gr,ab,ev,es,br,lat,df=PZ[c]; w=c in WALL
        o=dict(id=c,name=b[0],shortName=b[1],city=b[2],country=b[3],nat=b[4],lat=b[5],lon=b[6],altitude=b[7],tz=b[8],lengthM=b[9],laps=b[10],corners=b[11],clockwise=bool(b[12]),street=bool(b[13]),night=b[14],firstGp=b[15],refPole=P[c][0],refPoleSource=P[c][1])
        if c in LR: o['lapRecord']=dict(time=LR[c][0],driver=LR[c][1],year=LR[c][2])
        o.update(pitLossGreen=PIT[c],pitSpeedLimit=60 if c=='monaco' else 80,
          scProb=post(SC.get(c,(0,0)),.68 if w else .5,3),vscProb=post(VS.get(c,(0,0)),.42,3),redFlagProb=post(RF.get(c,(0,0)),.16 if w else .1,4),
          overtaking=OT[c],tyreWear=C5(20*(.5*ab+.5*es)),tyreThermal=C5(20*(.45*es+.3*lat+.25*tr)),brakeWear=C5(20*(.65*BR[c]+.35*br)),powerSens=POW[c],downforce=C5(20*df),gripEvolution=C5(20*ev),
          typicalStops=STOPS[c],overtakeSpots=SPOTS[c],cornerNames={str(k):v for k,v in sorted(CN[c].items())},climate=climate(c),history=H[c])
        out.append(o)
    return out
def dump(name,arr):
    def one(x): return json.dumps(x,ensure_ascii=False,separators=(',',':'))
    if isinstance(arr,list): t='[\n'+',\n'.join(one(x) for x in arr)+'\n]\n'
    else: t=json.dumps(arr,ensure_ascii=False,indent=1)+'\n'
    open(OUT+name,'w',encoding='utf-8').write(t)
def cal(rows,y):
    out=[]
    for i,(c,gp,a,z,sp,cp,t) in enumerate(rows,1):
        b=B[c]; out.append(dict(round=i,circuit=c,gpName=gp,country=b[3],nat=b[4],dates=[f'{y}-{a}',f'{y}-{z}'],sprint=bool(sp),compounds=['C'+k for k in cp],raceStartLocal=t))
    return out
C26=[('albert-park','Gran Premio de Australia','03-06','03-08',0,'345','15:00'),('shanghai','Gran Premio de China','03-13','03-15',1,'234','15:00'),('suzuka','Gran Premio de Japón','03-27','03-29',0,'123','14:00'),('bahrain','Gran Premio de Baréin','04-10','04-12',0,'123','18:00'),('jeddah','Gran Premio de Arabia Saudita','04-17','04-19',0,'345','20:00'),('miami','Gran Premio de Miami','05-01','05-03',1,'345','16:00'),('montreal','Gran Premio de Canadá','05-22','05-24',1,'345','16:00'),('monaco','Gran Premio de Mónaco','06-05','06-07',0,'345','15:00'),('barcelona','Gran Premio de Barcelona-Catalunya','06-12','06-14',0,'234','15:00'),('red-bull-ring','Gran Premio de Austria','06-26','06-28',0,'345','15:00'),('silverstone','Gran Premio de Gran Bretaña','07-03','07-05',1,'123','15:00'),('spa','Gran Premio de Bélgica','07-17','07-19',0,'234','15:00'),('hungaroring','Gran Premio de Hungría','07-24','07-26',0,'345','15:00'),('zandvoort','Gran Premio de los Países Bajos','08-21','08-23',1,'234','15:00'),('monza','Gran Premio de Italia','09-04','09-06',0,'345','15:00'),('madring','Gran Premio de España','09-11','09-13',0,'234','15:00'),('baku','Gran Premio de Azerbaiyán','09-24','09-26',0,'345','15:00'),('singapore','Gran Premio de Singapur','10-09','10-11',1,'345','20:00'),('cota','Gran Premio de Estados Unidos','10-23','10-25',0,'234','15:00'),('mexico','Gran Premio de la Ciudad de México','10-30','11-01',0,'345','14:00'),('interlagos','Gran Premio de San Pablo','11-06','11-08',0,'345','14:00'),('las-vegas','Gran Premio de Las Vegas','11-19','11-21',0,'345','20:00'),('lusail','Gran Premio de Catar','11-27','11-29',0,'123','19:00'),('yas-marina','Gran Premio de Abu Dabi','12-04','12-06',0,'345','17:00')]
C27=[('bahrain','Gran Premio de Baréin','03-12','03-14',1,'123','18:00'),('jeddah','Gran Premio de Arabia Saudita','03-19','03-21',0,'345','21:00'),('albert-park','Gran Premio de Australia','04-02','04-04',1,'345','15:00'),('suzuka','Gran Premio de Japón','04-09','04-11',1,'123','15:00'),('shanghai','Gran Premio de China','04-16','04-18',0,'234','15:00'),('miami','Gran Premio de Miami','04-30','05-02',0,'345','16:00'),('montreal','Gran Premio de Canadá','05-21','05-23',1,'345','15:00'),('monaco','Gran Premio de Mónaco','06-04','06-06',1,'345','15:00'),('portimao','Gran Premio de Portugal','06-18','06-20',0,'234','15:00'),('silverstone','Gran Premio de Gran Bretaña','07-02','07-04',1,'123','15:00'),('red-bull-ring','Gran Premio de Austria','07-09','07-11',0,'345','15:00'),('spa','Gran Premio de Bélgica','07-23','07-25',0,'234','15:00'),('hungaroring','Gran Premio de Hungría','07-30','08-01',0,'345','15:00'),('monza','Gran Premio de Italia','09-03','09-05',1,'345','15:00'),('madring','Gran Premio de España','09-10','09-12',0,'234','15:00'),('baku','Gran Premio de Azerbaiyán','09-24','09-26',0,'345','15:00'),('istanbul','Gran Premio de Turquía','10-01','10-03',0,'234','15:00'),('singapore','Gran Premio de Singapur','10-08','10-10',0,'345','20:00'),('cota','Gran Premio de Estados Unidos','10-22','10-24',0,'234','15:00'),('mexico','Gran Premio de la Ciudad de México','10-29','10-31',0,'345','14:00'),('interlagos','Gran Premio de San Pablo','11-05','11-07',1,'345','14:00'),('las-vegas','Gran Premio de Las Vegas','11-18','11-20',0,'345','20:00'),('lusail','Gran Premio de Catar','12-03','12-05',1,'123','19:00'),('yas-marina','Gran Premio de Abu Dabi','12-10','12-12',1,'345','17:00')]
if __name__=='__main__':
    dump('circuits.json',circuits()); dump('calendar2026.json',cal(C26,2026)); dump('calendar2027.json',cal(C27,2027)); print('ok')
