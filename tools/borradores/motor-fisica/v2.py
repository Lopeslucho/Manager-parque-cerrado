import json,sys
import numpy as np
R=[json.loads(l) for l in open(sys.argv[1])]
def run(kt,ks,kmode_own,sd0,sdm,held,floor,lic=1,modeK=.65):
    out={}
    for r in R:
        n=len(r['tru']); tr=np.array(r['tru']); cl=np.array(r['clean']); f=cl.copy(); P=np.full(n,(sd0*r['k'])**2); N=max(q[1] for q in r['laps']); marks=[.1,.3,.5,.7,.9]; mi=0
        for q in r['laps']:
            i,lap,t,tf,mod,fu,g,pm,lc,ers,gr,age,kind,close,wing,form=q
            while mi<5 and lap>marks[mi]*N:
                e=(f-tr); e=e-np.median(e); out.setdefault(marks[mi],[]).append(np.sqrt(np.mean(np.clip(e,-2,2)**2))/r['k']); mi+=1
            if not gr or lap<2 or age<1: continue
            x=t-mod-kt*tf*1-(-modeK)*(pm-3)*kmode_own*r['k']-.35*r['k']
            d=x-f[i]
            if abs(d)>2.5*r['k'] : continue
            v=(sdm*r['k'])**2
            if d>0 and close>.5: v*=held
            K=max(floor,P[i]/(P[i]+v)); f[i]+=K*d; P[i]=max(P[i]*(1-K),(0.02*r['k'])**2)
    return [round(float(np.mean(out[m])),3) for m in sorted(out)]
print('clean fijo',run(0,0,0,1e-6,.7,1,0))
for kt in (0,.12,.24): 
  for km in (0,.5,1):
    for held in (1,3,10): print('traf',kt,'modo',km,'frenado',held,run(kt,0,km,.3,.7,held,0.0))
for fl in (.02,.04,.08): print('piso',fl,run(.12,0,.5,.3,.7,3,fl))
for sm in (.5,1,1.4): print('sdm',sm,run(.12,0,.5,.3,sm,3,0))
