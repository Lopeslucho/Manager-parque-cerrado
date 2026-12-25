# datos reales 2019-2026 (TracingInsights + f1db): largada, SC, VSC y lluvia
import json,os,statistics as st,collections,pickle,glob
B='/tmp/claude-0/s/446207330628/scratchpad/historia/'; out=[]
G=json.load(open(B+'rel/x/f1db-races-starting-grid-positions.json')); RR={r['id']:r for r in json.load(open(B+'rel/x/f1db-races.json'))}
num=lambda x: x if isinstance(x,(int,float)) else None
grid={}
for g in G:
    if g['year']>=2019 and g['positionNumber']==1: grid[(g['year'],g['round'])]=str(g['driverNumber'])
date={(r['year'],r['round']):r['date'] for r in RR.values() if r['year']>=2019}; bygp={(r['year'],r['grandPrixId']):(r['year'],r['round']) for r in RR.values() if r['year']>=2019}
import unicodedata,re
slug=lambda g: {'mexico-city':'mexico','mexican':'mexico','australian':'australia','austrian':'austria','belgian':'belgium','brazilian':'brazil','british':'great-britain','canadian':'canada','chinese':'china','french':'france','german':'germany','hungarian':'hungary','italian':'italy','japanese':'japan','russian':'russia','spanish':'spain','portuguese':'portugal','styrian':'styria','turkish':'turkey','tuscan':'tuscany','dutch':'netherlands','saudi-arabian':'saudi-arabia','barcelona':'barcelona-catalunya'}.get((z:=re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFD',g).encode('ascii','ignore').decode().lower().replace(' grand prix','')).strip('-')),z)
cal={r['gp']:r for r in json.load(open('/home/user/manager-parque-cerrado/src/core/data/json/calib2026.json'))['races']}
for y in range(2019,2027):
    for gp in sorted(os.listdir(B+f'ti/{y}')):
        D={}
        for f in glob.glob(B+f'ti/{y}/{gp}/Race/*/laptimes.json'):
            try: d=json.load(open(f)); D[f.split('/')[-2]]=d
            except Exception: pass
        if len(D)<10: continue
        dt=slug(gp)
        out.append(dict(y=y,gp=gp,date=dt,D={k:{x:v.get(x) for x in('time','lap','compound','pos','status','dNum','pin','pout','sesT','lST','stint','life')} for k,v in D.items()},pole=grid.get(bygp.get((y,dt))),cal=cal.get(dt) if y==2026 else None))
        q=[]
        for f in glob.glob(B+f'ti/{y}/{gp}/Qualifying/*/laptimes.json'):
            try: d=json.load(open(f))
            except Exception: continue
            q+=[t for t,c in zip(d['time'],d['compound']) if num(t) and c in('SOFT','MEDIUM','HARD','HYPERSOFT','ULTRASOFT','SUPERSOFT')]
        out[-1]['q']=min(q) if q else None
pickle.dump(out,open(B.replace('historia','motor')+'pr/real.pkl','wb')); print(len(out),collections.Counter(r['y'] for r in out),'sin pole',[(r['y'],r['date']) for r in out if not r['pole'] and not r['cal']],sum(1 for r in out if not r['pole'] and r['y']<2026))
