import json,sys
R=[json.loads(l) for f in sys.argv[1:] for l in open(f)]; R=[r for r in R if not r.get('nr')]
m=lambda f,S=None: (lambda v: f'{sum(v)/max(1,len(v)):.2f} (n {len(v)})')([bool(f(r)) for r in (S or R)])
print('n',len(R),'largó 1º',m(lambda r:r['r0']==1)); S=[r for r in R if r['r0']==1]
print('lider +1',m(lambda r:r['p1']==1,S),'+2',m(lambda r:r['p2l']==1,S),'+3',m(lambda r:r['p3']==1,S),'gana',m(lambda r:r['end']==1,S),'abandona',m(lambda r:r['end']==99,S))
A=[r for r in S if r['p3']==1]; print(' si sigue 1º a las 3: gana',m(lambda r:r['end']==1,A)); B=[r for r in S if r['p3']!=1]; print(' si lo pierde: gana',m(lambda r:r['end']==1,B),'puesto a las 3',sum(min(r['p3'],20) for r in B)/max(1,len(B)))
from collections import Counter
print('goma lider',Counter(r['k1'] for r in S),'2º',Counter(r['k2'] for r in S)); print('SC al relanzar',m(lambda r:r['busy']!='',S))
for a,b in ('SS','SM','SH','MS','MM','MH','HS','HM','HH'):
    T=[r for r in S if r['k1']==a and r['k2']==b]
    if T: print(a,b,'+3',m(lambda r:r['p3']==1,T),'gana',m(lambda r:r['end']==1,T))
g=lambda r:r['grid']==1; print('líder era pole',m(g,S)); 
for lo,hi in ((0,.25),(.25,.6)): T=[r for r in S if lo<=r['at']/r['N']<hi]; print('vuelta',lo,hi,'+3',m(lambda r:r['p3']==1,T),'gana',m(lambda r:r['end']==1,T))
print('ganan plan',Counter(r['wplan'] for r in S).most_common(5),'lider plan',Counter(r['plan'] for r in S).most_common(5)); print('ventaja de ritmo del lider sobre 2º',sum(r['f2'] for r in S)/len(S))
