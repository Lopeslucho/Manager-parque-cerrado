# -*- coding: utf-8 -*-
import sys; sys.path.insert(0,'/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/src')
import json
from build import B,P,C26,C27,dump
# FP1,FP2,FP3,Q  /  FP1,SQ,SPRINT,Q  (hora local)
N26={'albert-park':'12:30 16:00 12:30 16:00','suzuka':'11:30 15:00 11:30 15:00','bahrain':'14:30 18:00 15:30 19:00','jeddah':'16:30 20:00 16:30 20:00',
'monaco':'13:30 17:00 12:30 16:00','barcelona':'13:30 17:00 12:30 16:00','red-bull-ring':'13:30 17:00 12:30 16:00','spa':'13:30 17:00 12:30 16:00','hungaroring':'13:30 17:00 12:30 16:00',
'monza':'12:30 16:00 12:30 16:00','madring':'13:30 17:00 12:30 16:00','baku':'12:30 16:00 12:30 16:00','cota':'12:30 16:00 12:30 16:00','mexico':'12:30 16:00 11:30 15:00','interlagos':'12:30 16:00 11:30 15:00',
'las-vegas':'16:30 20:00 16:30 20:00','lusail':'16:30 20:00 17:30 21:00','yas-marina':'13:30 17:00 14:30 18:00'}
S26={'shanghai':'11:30 15:30 11:00 15:00','miami':'12:00 16:30 12:00 16:00','montreal':'12:30 16:30 12:00 16:00','silverstone':'12:30 16:30 12:00 16:00','zandvoort':'12:30 16:30 12:00 16:00','singapore':'16:30 20:30 17:00 21:00'}
S27={'bahrain':'14:30 18:30 15:00 19:00','albert-park':'12:30 16:30 12:00 16:00','suzuka':'11:30 15:30 11:00 15:00','montreal':'12:30 16:30 12:00 16:00','monaco':'12:30 16:30 12:00 16:00','silverstone':'12:30 16:30 12:00 16:00','monza':'12:30 16:30 12:00 16:00','interlagos':'11:30 15:30 11:00 15:00','lusail':'16:30 20:30 17:00 21:00','yas-marina':'13:30 17:30 14:00 18:00'}
N27=dict(N26); N27.update({'jeddah':'17:30 21:00 17:30 21:00','shanghai':'11:30 15:00 11:30 15:00','miami':'12:30 16:00 12:30 16:00','portimao':'12:30 16:00 12:30 16:00','istanbul':'12:30 16:00 12:30 16:00','singapore':'17:30 21:00 17:30 21:00'})
def mk(t,sp,race,c=None):
    a=t.split(); m=(round(B[c][10]*P[c][0]*1.07/60)+3) if c else 90; sm=round((100000//B[c][9]+1)*P[c][0]*1.06/60)+1 if c else 30
    ks=['FP1','SQ','SPRINT','Q'] if sp else ['FP1','FP2','FP3','Q']; mi=[60,44,sm,60] if sp else [60]*4
    return [dict(session=k,day=d,start=s,minutes=x) for k,d,s,x in zip(ks,(0,0,1,1),a,mi)]+[dict(session='RACE',day=2,start=race,minutes=m)]
def rounds(C,N,S): return {r[0]:mk((S if r[4] else N)[r[0]],r[4],r[6],r[0]) for r in C}
def seg(n,m): return [dict(name=n+str(i+1),minutes=x,breakAfter=b,cars=c,eliminated=e) for i,(x,b,c,e) in enumerate(m)]
sq=seg('SQ',[(12,7,22,6),(10,7,16,6),(8,0,10,0)])
for s,t in zip(sq,'MMS'): s['compound']=t
out=dict(normal=mk('13:30 17:00 12:30 16:00',0,'15:00'),sprint=mk('12:30 16:30 12:00 16:00',1,'15:00'),byCircuit={'2026':rounds(C26,N26,S26),'2027':rounds(C27,N27,S27)},
 qualifying=seg('Q',[(18,7,22,6),(15,7,16,6),(13,0,10,0)]),sprintQualifying=sq,raceMaxMinutes=120,raceMaxWithStopsMinutes=180,sprintMaxMinutes=60)
if __name__=='__main__':
    OUT='/home/user/manager-parque-cerrado/src/core/data/json/sessionTimes.json'
    o=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
    b=',\n'.join(f'  "{y}":{{\n'+',\n'.join(f'   "{c}":{o(v)}' for c,v in out['byCircuit'][y].items())+'\n  }' for y in('2026','2027'))
    t='{\n'+',\n'.join(f' "{k}":'+('{\n'+b+'\n }' if k=='byCircuit' else o(v)) for k,v in out.items())+'\n}\n'
    json.loads(t); open(OUT,'w',encoding='utf-8').write(t)
