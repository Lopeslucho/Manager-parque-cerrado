import re,glob,collections
used=collections.defaultdict(set)
for f in glob.glob('src/core/mgmt/people/*.ts'):
    t=open(f).read()
    for m in re.finditer(r"['`]((?:mor|neg|mkt|rum|led|sco|dec|mom|src|people|com|board)\.[A-Za-z.]+)['`]",t): used[m.group(1).split('.')[0]].add(m.group(1))
used['com']|={'com.'+k for k in ['seat','fp1','equalParts','topCar','firstDriver','raise','promotion']}
used['mkt']|={'mkt.%s.%s'%(a,b) for a in ['winning','money','project','loyalty'] for b in ['good','bad']}
c=''
for f in glob.glob('src/content/**/*.*',recursive=True)+glob.glob('src/ui/**/*.*',recursive=True)+glob.glob('src/core/mgmt/world/*.ts'): c+=open(f,errors='ignore').read()
for g,ks in sorted(used.items()):
    miss=[k for k in sorted(ks) if k not in c and k.split('.',1)[1] not in re.findall(r'\b[\w.]+\b','')]
    miss=[k for k in miss if not re.search(r"['\"]?"+re.escape(k.split('.',1)[1])+r"['\"]?\s*:",c)]
    print(g,len(ks),'faltan',len(miss),' '.join(miss))
