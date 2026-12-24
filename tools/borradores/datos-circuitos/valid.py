import json,re,datetime as dt,sys
from zoneinfo import ZoneInfo
J='/home/user/manager-parque-cerrado/src/core/data/json/'
T=open('/home/user/manager-parque-cerrado/src/core/types/data.ts',encoding='utf-8').read()
ids=re.findall(r"'([a-z-]+)'",[l for l in T.split('\n') if 'type CircuitId' in l][0])
C=json.load(open(J+'circuits.json')); e=[]
def ck(b,m):
    if not b: e.append(m)
ck(len(ids)==37,'ids tipo'); ck([c['id'] for c in C]==ids or sorted(c['id'] for c in C)==sorted(ids),'ids')
D={c['id']:c for c in C}
for c in C:
    i=c['id']; km=c['laps']*c['lengthM']/1000
    if i!='monaco': ck(305<=km<305+c['lengthM']/1000+.3,f'{i} distancia {km:.1f}')
    else: ck(259<km<262,'monaco')
    ZoneInfo(c['tz'])
    for k in('scProb','vscProb','redFlagProb'): ck(0<=c[k]<=1,i+k)
    for k in('overtaking','tyreWear','tyreThermal','brakeWear','powerSens','downforce','gripEvolution'): ck(0<=c[k]<=100,i+k)
    v=c['lengthM']/c['refPole']*3.6; ck(155<v<266,f'{i} media {v:.0f}')
    if 'lapRecord' in c: ck(c['lapRecord']['time']>c['refPole']*.93 and c['lapRecord']['time']<c['refPole']*1.1,f"{i} récord {c['lapRecord']}")
    ck(all(1<=int(k)<=c['corners'] for k in c['cornerNames']),i+' curvas')
    ck(17<c['pitLossGreen']<32,i+' boxes'); ck(c['night'] in('day','dusk','night'),i); ck(c['overtakeSpots'],i+' spots'); ck(20<len(c['history'])<260,i+' historia')
    ms=[x['month'] for x in c['climate']]; ck(len(set(ms))==len(ms),i+' meses')
    for x in c['climate']: ck(x['airMin']<x['airMax']<=x['trackMax'] and 0<=x['rainProb']<=1 and 5<x['humidity']<=100 and 0<x['wind']<45,f'{i} clima {x}')
    ck(abs(c['lat'])<=60 and re.fullmatch('[A-Z]{2}',c['nat']),i)
for y,ns in ((2026,6),(2027,10)):
    R=json.load(open(J+f'calendar{y}.json')); ck(len(R)==24 and [r['round'] for r in R]==list(range(1,25)),f'{y} rondas'); ck(sum(r['sprint'] for r in R)==ns,f'{y} sprints'); p=None
    ck(len({r['circuit'] for r in R})==24,f'{y} repetidos')
    for r in R:
        a,z=[dt.date.fromisoformat(x) for x in r['dates']]; ck((z-a).days==2 and a.year==y,f"{y} {r['circuit']} días"); ck(p is None or a>p,'orden'); p=z
        ck(z.weekday()==(5 if (r['circuit']=='las-vegas' or (r['circuit']=='baku' and y==2026)) else 6),f"{y} {r['circuit']} día semana")
        ck(r['circuit'] in D and D[r['circuit']]['nat']==r['nat'],'nat'); ms={x['month'] for x in D[r['circuit']]['climate']}
        ck({z.month,z.month%12+1,(z.month-2)%12+1}<=ms,'clima '+r['circuit']); ck(r['compounds']==sorted(r['compounds']) and len(set(r['compounds']))==3,'comp'); ck(re.fullmatch(r'\d\d:\d\d',r['raceStartLocal']),'hora')
    try:
        S=json.load(open(J+'sessionTimes.json')); 
        for r in R:
            s=S['byCircuit'][str(y)][r['circuit']]; k=[x['session'] for x in s]
            ck(k==(['FP1','SQ','SPRINT','Q','RACE'] if r['sprint'] else ['FP1','FP2','FP3','Q','RACE']),f"{y} sesiones {r['circuit']}"); ck(s[-1]['start']==r['raceStartLocal'] and s[-1]['day']==2,f"{y} hora {r['circuit']}")
            t=[x['day']*1440+int(x['start'][:2])*60+int(x['start'][3:]) for x in s]; ck(all(t[i]+s[i]['minutes']<t[i+1] for i in range(4)),f"{y} orden {r['circuit']}")
    except FileNotFoundError: e.append('falta sessionTimes')
print('ERRORES' if e else 'OK',len(e)); print('\n'.join(e))
if len(sys.argv)>1:
    for c in C:
        m={'albert-park':3,'yas-marina':12}.get(c['id'])
        print(c['id'],'%.1f km'%(c['laps']*c['lengthM']/1000),'%.0f km/h'%(c['lengthM']/c['refPole']*3.6),c['scProb'],c['vscProb'],c['redFlagProb'],'w',c['tyreWear'],'th',c['tyreThermal'])
