import json,sys,numpy as np
T='/tmp/claude-0/s/446207330628/scratchpad/gestion/'
R=json.load(open(T+'res1.json'))+json.load(open(T+'res2.json'))
D={d['id']:d for d in json.load(open('/home/user/manager-parque-cerrado/src/core/data/json/drivers.json'))}
from collections import defaultdict
S=defaultdict(list)
for r in R: S[(r[0],r[1],r[2])].append(r)
A={'e':defaultdict(list),'q':defaultdict(list)}; pure=defaultdict(list); evo={'e':[],'q':[]}
for (id,k,w),l in S.items():
    # Q1 de todos, relativo a la media de Q1 de los 22
    q1=[x for x in l if x[6] and x[6][0]>0]
    if len(q1)<20: continue
    med=np.mean(sorted(x[6][0] for x in q1)[:21])
    pm=np.mean([x[5] for x in q1])
    for x in q1: A[w][x[3]].append((x[6][0]/med-1)*100-(x[5]-pm)); pure[x[3]].append(x[5])
    b=[min([x[6][i] for x in l if len(x[6])>i and x[6][i]>0] or [np.nan]) for i in range(3)]
    evo[w].append([(b[0]/b[2]-1)*100,(b[1]/b[2]-1)*100])
print('evolucion Q1->Q3, Q2->Q3', {w:np.nanmean(v,0).round(2).tolist() for w,v in evo.items()})
X=[];ye=[];yq=[]
for d in sorted(A['e'],key=lambda d:np.median(A['e'][d])):
    a=D[d]['attrs']; print(d.ljust(22),R and next(r[4] for r in R if r[3]==d).ljust(12),'pace',a['pace'],'resid motor %.2f quick %.2f auto %.2f sd %.2f'%(np.median(A['e'][d]),np.median(A['q'][d]),np.mean(pure[d]),np.std(A['e'][d])),{k:a[k] for k in ('racePace','consistency','composure','adaptability','energyMgmt') if k in a})
    X.append([a['pace']]); ye.append(np.median(A['e'][d])); yq.append(np.median(A['q'][d]))
X=np.array(X)[:,0]
for n,y in (('motor',ye),('quick',yq)): p=np.polyfit(X,y,1); print(n,'pend %.4f %%/punto de pace'%p[0],'r %.2f'%np.corrcoef(X,y)[0,1])
