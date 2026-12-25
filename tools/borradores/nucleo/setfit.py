import json,re,sys
f='/home/user/manager-parque-cerrado/src/core/engine/tune.ts'; s=open(f).read(); n=json.load(open(sys.argv[1]))
m=re.search(r"PASS_FIT: Record<string, number> = \{(.*?)\};",s,re.S)
s=s[:m.start()]+'PASS_FIT: Record<string, number> = {\n  '+', '.join((f"'{i}'" if '-' in i else i)+f': {v}' for i,v in n.items())+',\n};'+s[m.end():]
s=s.replace("passK: 0.4,","passK: 0.12,").replace("headMin: 0.48, headMax: 0.48","headMin: 0.05, headMax: 0.75").replace("slip: 0.30, slipTau: 0.6","slip: 0.38, slipTau: 1.2")
open(f,'w').write(s)
