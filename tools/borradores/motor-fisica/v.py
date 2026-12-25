import json,sys
import numpy as np
R=[json.loads(l) for l in open(sys.argv[1])]
X=[];Y=[];E=[]
for r in R:
    tr=np.array(r['tru']); cl=np.array(r['clean'])
    E.append((tr-cl)-(tr-cl).mean())
    for q in r['laps']:
        i,lap,t,tf,mod,fu,g,pm,lc,ers,gr,age,kind,close,wing,form=q
        if not gr or lap<3 or age<1: continue
        res=t-mod-tr[i]
        if abs(res)>6: continue
        X.append([1,tf,close,pm-3,lc,ers,age/20.,wing,min(g,9)]);Y.append(res/r['k'])
X=np.array(X);Y=np.array(Y)
print('vueltas',len(Y),'desvio modelo clean vs verdad por pista',np.mean([e.std() for e in E]).round(3))
print('res medio',Y.mean().round(3),'sd',Y.std().round(3),'res-traf sd',(Y-X[:,1]).std().round(3), 'traf medio',X[:,1].mean().round(2))
for lo,hi in [(0,.02),(.02,.3),(.3,.7),(.7,.98),(.98,1.01)]:
    s=(X[:,2]>=lo)&(X[:,2]<hi); print('cerca',lo,hi,s.sum(),'res',np.median(Y[s]).round(2),'sd',Y[s].std().round(2),'traf',X[s,1].mean().round(2))
s=X[:,2]<.02
for pm in (1,2,3,4,5):
    z=s&(abs(X[:,3]+3-pm)<.1); 
    if z.sum()>20: print('libre modo',pm,z.sum(),'res',np.median(Y[z]).round(2),'sd',Y[z].std().round(2),'lc',X[z,4].mean().round(2),'ers',X[z,5].mean().round(2))
c,*_=np.linalg.lstsq(X[s][:,[0,3,4,5,6]],Y[s],rcond=None);print('libre: cte,modo,lift,ers,edad/20',c.round(3),'sd resid',(Y[s]-X[s][:,[0,3,4,5,6]]@c).std().round(3))
c,*_=np.linalg.lstsq(X,Y,rcond=None);print('todo: cte,traf,cerca,modo,lift,ers,edad,ala,g',c.round(3),'sd resid',(Y-X@c).std().round(3))
