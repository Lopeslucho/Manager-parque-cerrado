# vuelta 1 real por puesto de largada, seco: cambio medio y % que conserva (2019-25 f1db + TracingInsights)
import json,pickle,collections,re,unicodedata,statistics as st
src=open('real.py').read().split('\n'); 
ns={}
B='/tmp/claude-0/s/446207330628/scratchpad/historia/'
G=json.load(open(B+'rel/x/f1db-races-starting-grid-positions.json')); RR=json.load(open(B+'rel/x/f1db-races.json')); i0=[k for k,l in enumerate(src) if l.startswith('slug=')][0]; exec('import unicodedata,re\n'+src[i0],ns); slug=ns['slug']
rd={(r['year'],r['grandPrixId']):r['round'] for r in RR}; grid=collections.defaultdict(dict)
for g in G:
    if g['year']>=2019 and g['positionNumber']: grid[(g['year'],g['round'])][str(g['driverNumber'])]=g['positionNumber']
R=pickle.load(open('pr/real.pkl','rb')); D=collections.defaultdict(list); keep=collections.defaultdict(list); n=0; W=collections.defaultdict(list); dd=[]; miss=0
for r in R:
    if r['y']>2025: continue
    gr=None
    for s in {slug(r['gp']) if callable(slug) else '',r['date']}:
        k=(r['y'],rd.get((r['y'],s)));
        if k in grid: gr=grid[k]
    if not gr: miss+=1; continue
    A=[]
    for c,v in r['D'].items():
        if not v['time'] or not v['pos'] or not v['dNum']: continue
        num=str(v['dNum'][0]).replace('.0',''); p=v['pos'][0]
        if num in gr and isinstance(p,(int,float)) and p==p and str(v['compound'][0]) in('SOFT','MEDIUM','HARD'): A.append((gr[num],int(p),v['pos'][min(len(v['pos'])-1,2)]))
    if len(A)<14: continue
    n+=1; dd.append(st.mean(abs(a-b) for a,b,_ in A))
    for a,b,_ in A: D[a].append(b-a); keep[a].append(b==a); W[a].append(b==1)
print('carreras',n,'sin grilla',miss,'|Δ| medio',round(st.mean(dd),2))
for a in range(1,21): print(a,'n',len(D[a]),'Δ medio',round(st.mean(D[a]),2),'conserva',round(st.mean(keep[a]),2),'lidera',round(st.mean(W[a]),2),'pierde>=5',round(st.mean(x>=5 for x in D[a]),2),'|Δ|',round(st.mean(abs(x) for x in D[a]),2))
