# fit.py corrida cur.json new.json exp : factores por pista
import json,sys,re,subprocess,statistics as st
S='/tmp/claude-0/s/446207330628/scratchpad/nucleo/'; run,cur,new,k=sys.argv[1],sys.argv[2],sys.argv[3],float(sys.argv[4])
o=subprocess.run(['python3',S+'pfit.py',run,'1','--sinpen'],capture_output=True,text=True).stdout; T={a:float(b) for a,b in re.findall(r'([a-z-]+) (\d+)/',o)}
sim={}
for r in run.split(','):
  for x in 'ab':
    for l in open(f'{S}{r}.{x}.jsonl'): d=json.loads(l); sim.setdefault(d['id'],[]).append(d['ov'])
c=json.load(open(S+cur)) if cur!='-' else {a:float(v) for a,v in re.findall(r"'?([a-z-]+)'?: ([\d.]+)",re.search(r"PASS_FIT: Record<string, number> = \{(.*?)\};",open('/home/user/manager-parque-cerrado/src/core/engine/tune.ts').read(),re.S).group(1))}
n={i:round(min(3,max(.12,c.get(i,1)*(T[i]/max(2,st.mean(sim[i])))**k)),2) for i in sim}
print(' · '.join(f"{i} {T[i]:.0f}/{st.mean(sim[i]):.0f} ({c.get(i,1)}→{n[i]})" for i in sim)); print('media',round(st.mean(T[i] for i in sim),1),round(st.mean(st.mean(v) for v in sim.values()),1))
json.dump(n,open(S+new,'w'))
