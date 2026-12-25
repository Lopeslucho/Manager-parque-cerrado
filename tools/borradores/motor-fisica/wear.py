import re,json
R='/home/user/manager-parque-cerrado/'; f=R+'src/core/engine/tyres.ts'; s=open(f).read()
m=re.search(r"/\*\* abrasión ajustada[^\n]*\nexport const WEAR_FIT: Record<string, number> = \{(.*?)\};\n",s,re.S); W={a:float(v) for a,v in re.findall(r"'?([a-z-]+)'?: ([\d.]+)",m.group(1))}
s=s[:m.start()]+"/** multiplicador de desgaste de la pista. `tyreWear` (0-100) sale de las paradas reales de cada circuito (2019-25 y 2026, strategyStats/calib2026): se rehace con tools/balance/engine-wearfit.ts */\n"+s[m.end():]
s=re.sub(r"export const circuitWear = .*","export const circuitWear = (c: Pick<RawCircuit, 'tyreWear'>): number => 0.304 + 1.6704 * (c.tyreWear / 100);",s); open(f,'w').write(s)
p=R+'src/core/data/json/circuits.json'; t=open(p).read(); n=0
def rep(line):
    global n
    i=re.search(r'"id":"([a-z-]+)"',line)
    if not i: return line
    def g(k): 
        global n; n+=1; return '"tyreWear":%d'%round((W.get(i.group(1),float(k.group(1))))/1.2)
    return re.sub(r'"tyreWear":([\d.]+)',g,line)
t='\n'.join(rep(l) for l in t.split('\n')); json.loads(t); open(p,'w').write(t); print(n,len(W))
print({c['id']:c['tyreWear'] for c in json.loads(t)})
