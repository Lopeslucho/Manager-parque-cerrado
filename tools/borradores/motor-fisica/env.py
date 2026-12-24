import json,glob,sys,numpy as np
from datetime import datetime
D='of1/'
S={s['session_key']:s for s in json.load(open(D+'sessions26.json'))}
def ts(x): return datetime.fromisoformat(x).timestamp()
def load(k,i):
    l=json.load(open(f'{D}{k}_lap_{i}.json')); c=json.load(open(f'{D}{k}_car_data_{i}.json')); p=json.load(open(f'{D}{k}_location_{i}.json'))
    t0=ts(l['date_start'])
    c=sorted({ts(q['date'])-t0:q for q in c}.items()); p=sorted({ts(q['date'])-t0:q for q in p}.items())
    tc=np.array([a for a,_ in c]); v=np.array([q['speed'] for _,q in c])/3.6
    thr=np.array([q['throttle'] for _,q in c]); br=np.array([q['brake'] for _,q in c]); rpm=np.array([q['rpm'] for _,q in c]); g=np.array([q['n_gear'] for _,q in c])
    tp=np.array([a for a,_ in p]); x=np.array([q['x'] for _,q in p])/10.; y=np.array([q['y'] for _,q in p])/10.; z=np.array([q['z'] for _,q in p])/10.
    return dict(lap=l,T=l['lap_duration'],tc=tc,v=v,thr=thr,br=br,rpm=rpm,g=g,tp=tp,x=x,y=y,z=z)
def dist(d):
    # distancia por integración de v (t desde 0)
    t=np.linspace(0,d['T'],int(d['T']*50)+1); v=np.interp(t,d['tc'],d['v']); s=np.r_[0,np.cumsum((v[1:]+v[:-1])/2*np.diff(t))]
    return t,v,s
if __name__=='__main__':
    for f in sorted(glob.glob(D+'*_lap_1.json')):
        k=int(f.split('/')[-1].split('_')[0]); d=load(k,1); t,v,s=dist(d)
        full=np.interp(t,d['tc'],d['thr'])>97; brk=np.interp(t,d['tc'],d['br'])>50
        print(S[k]['circuit_short_name'],d['T'],'len',round(s[-1]),'vmax',round(v.max()*3.6),'vmin',round(v.min()*3.6),'full%',round(100*full.mean(),1),'brk%',round(100*brk.mean(),1),'n',len(d['tc']),len(d['tp']))
