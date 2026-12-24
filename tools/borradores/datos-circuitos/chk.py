import sys,glob,re
sys.path.insert(0,'/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/src')
from txt import text
P=[r'27 laps',r'Silverstone[^\n]{0,200}(?:second|percent|%)[^\n]{0,80}brak',r'(?:24%|24 per ?cent)[^\n]{0,120}',r'[^\n]{0,100}(?:Mexico|Hermanos)[^\n]{0,140}resurfac[^\n]{0,80}',r'[^\n]{0,120}resurfac[^\n]{0,100}(?:Mexico|Turn)[^\n]{0,60}',r'recharge[^\n]{0,100}(?:MJ)[^\n]{0,80}',r'[^\n]{0,120}24%[^\n]{0,60}bank|bank[^\n]{0,60}24%',r'[^\n]{0,80}5% (?:bank|camber)[^\n]{0,60}',r'Grade 1[^\n]{0,120}Kyalami|Kyalami[^\n]{0,160}Grade 1[^\n]{0,60}']
n={p:0 for p in P}
for f in glob.glob('/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/web/*'):
    t=text(open(f,encoding='utf-8',errors='replace').read())
    for p in P:
        for m in re.finditer(p,t,re.I):
            if n[p]<4: n[p]+=1; a=max(0,m.start()-60); print('['+p[:22]+']',t[a:m.end()+60].replace('\n',' ')[:330])
