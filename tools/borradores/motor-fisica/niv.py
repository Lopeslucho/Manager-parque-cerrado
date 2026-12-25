import json,subprocess,collections,statistics as st,sys
GAP={'mercedes':0.0,'mclaren':0.50,'ferrari':0.50,'redbull':0.76,'alpine':1.32,'audi':1.42,'racingbulls':1.55,'haas':1.65,'williams':1.75,'astonmartin':2.75,'cadillac':2.85}
A=json.loads(sys.argv[1]); n=int(sys.argv[2])
for it in range(n):
    subprocess.run(['python3','regen.py',json.dumps(A)],check=True,stdout=subprocess.DEVNULL); s=100+2*it
    subprocess.run(['./par.sh','src/qsim.ts','niv',f'{s}-{s+1} 0',f'{s}-{s+1} 1'],check=True)
    G=collections.defaultdict(list)
    for f in 'ab':
        for l in open(f'out/niv.{f}.jsonl'):
            L=json.loads(l)['L']; q=[min((x[3+k] for x in L if x[3+k]),default=None) for k in range(3)]; T=collections.defaultdict(list)
            for x in L: T[x[2]].append(x)
            for k,v in T.items():
                m=[min((z[3+w] for z in v if z[3+w]),default=None) for w in range(3)]; w=max([i for i in range(3) if m[i]],default=None)
                if w is not None: G[k].append((m[w]/q[w]-1)*100)
    M={k:st.mean(v) for k,v in G.items()}; base=M['mercedes']
    print(it,{k:round(M[k],2) for k in GAP}); 
    A={k:round(max(0,A[k]+(0 if k=='mercedes' else (0.9 if it<n-2 else 0.5)*(GAP[k]-M[k]+0.04))),3) for k in A}
print(json.dumps(A))
