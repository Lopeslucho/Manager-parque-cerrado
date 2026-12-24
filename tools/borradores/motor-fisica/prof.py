import json,glob
from collections import Counter
f=sorted(glob.glob('/tmp/claude-0/s/446207330628/scratchpad/motor/b/*.cpuprofile'))[-1]
p=json.load(open(f)); n={x['id']:x for x in p['nodes']}
c=Counter(); L=Counter()
for s,d in zip(p['samples'],p['timeDeltas']): f=n[s]['callFrame']; c[f['functionName']+':'+str(f['lineNumber'])]+=d
for x in p['nodes']:
    if x['callFrame']['functionName'] in('drive','lateral','slow'):
        for q in x.get('positionTicks',[]): L[(x['callFrame']['functionName'],q['line'])]+=q['ticks']
t=sum(c.values())
for k,v in c.most_common(18): print(f'{v/1000:8.0f}ms {100*v/t:5.1f}%',k)
print(L.most_common(14))
