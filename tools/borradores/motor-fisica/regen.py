# rehace SÓLO los autos de teams.json con AUTO y sensibilidades nuevas (copia del generador; el original está fuera de mi carpeta)
import re,sys,json,runpy
R='/home/user/manager-parque-cerrado/'; M='/tmp/claude-0/s/446207330628/scratchpad/motor/'; A=json.loads(sys.argv[1]) if len(sys.argv)>1 else None
s=open(R+'tools/season/teams_pu.py').read(); s=s.replace("WP=dict(icePower=.014,ersDeploy=.007,ersHarvest=.003,","WP=dict(icePower=.015,ersDeploy=.009,ersHarvest=.007,")
if A: s=re.sub(r"AUTO=dict\([^)]*\)","AUTO=dict(%s)"%','.join(f"{k}={v}" for k,v in A.items()),s)
s=re.sub(r"OUT\s*=.*","OUT='%sgen/'"%M,s,count=1); open(M+'gen/t.py','w').write(s); runpy.run_path(M+'gen/t.py',run_name='__main__')
new={t['id']:t['car'] for t in json.load(open(M+'gen/teams.json'))}; P=R+'src/core/data/json/teams.json'; T=json.load(open(P))
for t in T: t['car']=new[t['id']]
json.dump(T,open(P,'w'),ensure_ascii=False,indent=1)
