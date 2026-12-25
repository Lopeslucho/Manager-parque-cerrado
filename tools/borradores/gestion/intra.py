import json,statistics as S
from collections import defaultdict
T='/tmp/claude-0/s/446207330628/scratchpad/gestion/'
R=json.load(open(T+'res1.json'))+json.load(open(T+'res2.json'))
def ana(name,sess):
    top=('mercedes','ferrari','mclaren','redbull'); g=defaultdict(list); intra=defaultdict(list); sd=defaultdict(list); sec=defaultdict(list)
    for l in sess:  # lista de (team, best seg gap % vs mejor de su tanda, último tiempo en Q3?)
        by=defaultdict(list)
        for t,x in l: by[t].append(x)
        for t,v in by.items():
            v.sort(); sd[t].append(v[0])
            if len(v)>1: intra[t].append(v[1]-v[0]); sec[t].append(v[1])
    print(name,'n',len(sess))
    for t in sd: print('  ',t.ljust(12),'mejor %.2f sd %.2f  segundo %.2f  dif %.2f (mediana %.2f)'%(S.mean(sd[t]),S.pstdev(sd[t]),S.mean(sec[t]),S.mean(intra[t]),S.median(intra[t])))
    print('   dif media top4 %.2f mediana %.2f resto %.2f / %.2f'%(S.mean(sum((intra[t] for t in top),[])),S.median(sum((intra[t] for t in top),[])),S.mean(sum((intra[t] for t in intra if t not in top),[])),S.median(sum((intra[t] for t in intra if t not in top),[]))))
    tt=[S.pstdev(sd[t]) for t in sd]; print('   sd media del mejor',round(S.mean(tt),2))
for w in 'eq':
    d=defaultdict(list)
    for r in R:
        if r[2]==w and r[6]: d[(r[0],r[1])].append(r)
    ss=[]
    for l in d.values():
        # comparación entre compañeros en la última tanda que corrieron los dos, contra Q1 mejor... usamos la misma tanda
        b=[min([x[6][i] for x in l if len(x[6])>i and x[6][i]>0] or [9e9]) for i in range(3)]
        by=defaultdict(list)
        for x in l: by[x[4]].append(x[6])
        o=[]
        for t,v in by.items():
            if len(v)<2: continue
            k=min(len(v[0]),len(v[1]))-1
            for z in v: 
                if z[k]>0: o.append((t,(z[k]/b[k]-1)*100))
        ss.append(o)
    ana({'e':'motor','q':'quick'}[w],ss)
