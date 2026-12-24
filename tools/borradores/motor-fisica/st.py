import json,sys,collections
rows=[json.loads(l) for f in sys.argv[1:] for l in open(f)]
def g(R): 
    n=len(R); 
    return f"n={n} plan {sum(r['planned'] for r in R)/n:.2f} hechas {sum(r['stops'] for r in R)/n:.2f} ganapole {sum(r['win1'] for r in R)/n:.2f}" if n else ''
print('nada',g([r for r in rows if not r['sc'] and not r['vsc'] and not r['red']])); print('vsc solo',g([r for r in rows if r['vsc'] and not r['sc'] and not r['red']])); print('sc 1',g([r for r in rows if r['sc']==1 and not r['red']])); print('sc 2+',g([r for r in rows if r['sc']>1 and not r['red']])); print('roja',g([r for r in rows if r['red']]))
tgt=json.load(open('tgt.json')); by=collections.defaultdict(list)
for r in rows: by[r['id']].append(r)
for k,R in by.items():
    N=[r for r in R if not r['sc'] and not r['red']]; print(f"{k:15} meta {tgt[k]:.2f} plan {sum(r['planned'] for r in R)/len(R):.2f} hechas {sum(r['stops'] for r in R)/len(R):.2f} sin SC {sum(r['stops'] for r in N)/max(1,len(N)):.2f} ({len(N)})")
