"""Control rápido de todos los track.json: longitud, curvas, paso, desnivel, vuelta teórica, boxes y avisos."""
import json,glob,os,re,numpy as np
import axis
from scipy.spatial import cKDTree
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..')); R=ROOT+'/public/tracks/'
of={}
d=json.load(open(ROOT+'/src/core/data/json/circuits.json')); L=d if isinstance(d,list) else d.get('circuits',list(d.values()))
of={c['id']:c for c in L}
for f in sorted(glob.glob(R+'*/track.json')):
    J=json.load(open(f)); c=J['id']; X=np.c_[J['x'],J['z']]; n=J['n']; st=np.hypot(*(np.roll(X,-1,0)-X).T)
    P=np.c_[J['pit']['x'],J['pit']['z']]; a=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]
    dd,j=cKDTree(X).query(P); hw=np.where(J['pit']['side']=='L',np.array(J['wl'])[j],np.array(J['wr'])[j]); m=(a>J['pit']['limitS0'])&(a<J['pit']['limitS1'])
    log=open(f'{axis.CACHE}/log/p_{c}.log').read() if os.path.exists(f'{axis.CACHE}/log/p_{c}.log') else ''
    v=re.search(r'vuelta=([\d.]+)',log); ct=re.search(r"'contain': ([\d.]+)",log)
    av=[q.strip() for q in log.split('AVISOS')[1].splitlines() if q.strip() and not re.match(r'\s*1:',q)] if 'AVISOS' in log else []
    ok=all(np.isfinite(np.array(J[k],float)).all() for k in('x','y','z','wl','wr','bank','k','rl','rk'))
    print(f"{c:15s} L{J['lengthM']:.0f}/{of[c]['lengthM']} cur{len(J['corners'])}/{of[c]['corners']} paso{st.min():.2f}-{st.max():.2f} dz{J['maxY']-J['minY']:.1f} sim{v and v[1]}/{of[c].get('refPole')} corr{ct and ct[1]} box{J['pit']['side']} {J['pit']['lengthM']:.0f}m sep{(dd-hw)[m].min():.1f}/{np.median((dd-hw)[m]):.1f} nbox{len(J['pit']['boxS'])} {os.path.getsize(f)//1024}K {'ok' if ok else 'NAN'} {av}")
I=json.load(open(R+'index.json')); print(len(I),[q['id'] for q in I])
