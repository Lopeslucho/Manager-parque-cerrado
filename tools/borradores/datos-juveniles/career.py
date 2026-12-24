import re,sys,os,subprocess
for t in sys.argv[1:]:
    p='../dl/'+t.replace(' ','_')+'.wiki'
    if not os.path.exists(p): print('##',t,'NO'); continue
    x=subprocess.run(['python3','-I','clean.py',p],capture_output=True,text=True).stdout
    m=re.search(r'\n=+ *(?:Racing )?[Cc]areer summary *=+',x)
    if not m: print('##',t,'sin tabla'); continue
    s=x[m.end():]; k=re.search(r'\n==',s); s=s[:k.start()] if k else s[:6000]
    out=[]; yr=''
    for r in re.split(r'\n\|-[^\n]*',s):
        c=[re.sub(r'\{\{(?:nowrap|nwrap|center)\|([^}]*)\}\}',r'\1',re.sub(r'^(rowspan|colspan)\s*=\s*"?\d+"?\s*\|?','',q.strip()).strip('| ')) for q in re.split(r'\n[|!]|\|\|',r) if q.strip(' |\n')]
        c=[re.sub(r'<br ?/?>',' ',re.sub(r'^nowrap\s*\|','',z)) for z in c]
        if not c: continue
        if re.match(r'(19|20)\d\d',c[0]): yr=c[0][:7]; c=c[1:]
        if yr[-2:]>='23' or yr[:4]>='2023':
            if c: out.append(f"{yr[2:]}:{c[0][:38]}={c[-1][:9]}")
    print('##',t,'; '.join(out))
