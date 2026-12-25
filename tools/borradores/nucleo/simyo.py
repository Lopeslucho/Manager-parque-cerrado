import json,sys,collections
sys.path.insert(0,'/tmp/claude-0/s/446207330628/scratchpad/nucleo'); from yo import ana
G=collections.defaultdict(list)
for f in sys.argv[1:]:
    for l in open(f):
        r=json.loads(l); D={i:{int(n):v for n,v in d.items()} for i,d in r['D'].items()}; a=ana(D,r['k']); G[r['id']].append(a)
def pr(k,l):
    P=[sum(x['pairs'][b] for x in l)/len(l) for b in range(4)]; C=[sum(x['conv'][b] for x in l)/len(l) for b in range(4)]
    print(f"{k:14s} n{len(l)} sw {sum(x['sw'] for x in l)/len(l):5.1f} ida y vuelta {sum(x['yo'] for x in l)/len(l):4.1f} pares/carr",[round(p) for p in P],'conv %',[round(100*c/max(1e-9,p),1) for c,p in zip(C,P)])
for k,l in G.items(): pr(k,l)
pr('TOTAL',[x for l in G.values() for x in l])
