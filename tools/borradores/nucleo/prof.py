import json,sys,glob,collections
for f in glob.glob(sys.argv[1]+'/*.cpuprofile'):
    d=json.load(open(f)); n={x['id']:x for x in d['nodes']}; self=collections.Counter()
    for s,t in zip(d['samples'],d['timeDeltas']): self[s]+=t
    if sum(self.values())<3e6 or len(n)<500: continue
    par={c:x['id'] for x in d['nodes'] for c in x.get('children',[])}; a=collections.Counter(); tot=collections.Counter()
    for i,t in self.items():
        cf=n[i]['callFrame']; a[(cf['functionName'],cf['url'].split('/')[-1],cf['lineNumber'])]+=t; seen=set(); j=i
        while j is not None:
            cf=n[j]['callFrame']; k=(cf['functionName'],cf['url'].split('/')[-1])
            if k not in seen: tot[k]+=t; seen.add(k)
            j=par.get(j)
    print('self',[ (round(t/1e6,2),)+k for k,t in a.most_common(14)]); print('total',[(round(t/1e6,2),)+k for k,t in tot.most_common(42)])
