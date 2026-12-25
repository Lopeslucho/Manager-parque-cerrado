import json,sys
for f in sys.argv[1:]:
    r=[json.loads(l) for l in open(f) if l.startswith('{')]
    m=lambda k:[round(sum(x[k][i] for x in r)/len(r),2) for i in range(6)]
    p=m('pos'); g=m('gap'); print(f.split('/')[-1],len(r),'puesto',p,'29-31:',round(sum(p[3:])/3,2),'| ritmo contra la mediana',g,'29-31:',round(sum(g[3:])/3,3),'| tope',m('cap'))
