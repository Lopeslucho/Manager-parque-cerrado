import re,sys,os,subprocess
for f in ('drv.txt','drv2.txt','drv3.txt','d5.txt'):
  for t in open(f,encoding='utf8'):
    t=t.strip(); p='../dl/'+t.replace(' ','_')+'.wiki'
    if not t or re.match(r'20\d\d',t) or not os.path.exists(p) or not re.search(r'[Bb]irth[ -]date',open(p,encoding='utf8').read()): continue
    x=subprocess.run(['python3','-I','clean.py',p],capture_output=True,text=True).stdout
    s=[z for z in re.split(r'(?<=[.])\s+|\n',x) if re.search(r'(Academy|Junior (Team|Prog)|[Jj]unior driver|[Dd]evelopment (Prog|driver)|[Dd]evelopment [Pp]rogramme|Driver Development|reserve driver|test driver)',z) and re.search(r'2025|2026|[Mm]ember|part of|left|joined|dropped',z) and not re.search(r'F1 Academy season|\[http|^\*|\|',z)]
    print('##',t,'::',' // '.join(z[:210] for z in s[:7])[:850])
