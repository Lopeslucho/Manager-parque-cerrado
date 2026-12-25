import json,sys,collections,statistics as st
E=json.load(open('ent.json')); P=[25,18,15,12,10,8,6,4,2,1]; R=[json.loads(l) for n in sys.argv[1:] for x in 'ab' for l in open(f'out/{n}.{x}.jsonl')]
T=collections.Counter(); D=collections.Counter(); W=collections.Counter()
for r in R:
    for i,d in enumerate(r['who']):
        p=i+1; i=[x[1] for x in E].index(d)
        if 1<=p<=10: T[E[i][0]]+=P[p-1]; D[E[i][1]]+=P[p-1]
        if p==1: W[E[i][0]]+=1
real={'mercedes':736,'ferrari':545,'redbull':485,'mclaren':484,'racingbulls':116,'alpine':89,'haas':32,'audi':29,'williams':16,'astonmartin':7,'cadillac':0}
k=24.6/len(R) # 23 carreras y los puntos de los sprints
print('puntos por temporada:',' '.join(f"{t} {T[t]*k:.0f}({v})" for t,v in real.items())); print('triunfos',{a:round(b*23/len(R),1) for a,b in W.items()}); print([(d,round(v*k)) for d,v in D.most_common(8)])
