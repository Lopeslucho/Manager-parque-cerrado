import json,sys
R=[json.loads(l) for n in sys.argv[1:] for x in 'ab' for l in open(f'out/{n}.{x}.jsonl')]
def w(f): 
    z=[r['win1'] for r in R if f(r)]; return f"{sum(z)/max(1,len(z)):.2f} (n {len(z)})"
print('pole gana: todo',w(lambda r:1),'· sin SC ni roja',w(lambda r:not r['sc'] and not r['red']),'· 1 SC',w(lambda r:r['sc']==1 and not r['red']),'· 2+ SC',w(lambda r:r['sc']>1),'· roja',w(lambda r:r['red']>0))
print('lidera v1 y gana',w(lambda r:r['led1']),'· no lidera v1 y gana',w(lambda r:not r['led1']))
for a,b in ((0,.05),(.05,.2),(.2,.5),(.5,1),(1,9)): print(f'pole {a}-{b} % más lenta que el mejor en ritmo: gana',w(lambda r:a<=r['ghost']<b))
