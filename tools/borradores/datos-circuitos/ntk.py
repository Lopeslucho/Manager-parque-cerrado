import sys,re,json,os
sys.path.insert(0,'/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/src')
from txt import get,text
B='https://www.formula1.com/en/latest/article/'
Q=[l.strip() for l in open('/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/ntk.txt') if l.strip()]
seen=set(); res={}
while Q:
    s=Q.pop(0)
    if s in seen: continue
    seen.add(s); h=get(B+s)
    for x in re.findall(r'need-to-know[a-z0-9-]*\.[A-Za-z0-9]{15,}',h):
        if x not in seen and re.search('202[456]',x): Q.append(x)
    t=text(h); g=lambda p:(re.search(p,t,re.I) or [None,None])[1]
    ti=g(r'ahead of the (202\d [^\n|]{3,50})')
    res[s]=(ti,g(r'\n[^\n]{0,3}Safety Car probability\D{0,6}(\d+)'),g(r'Virtual Safety Car probability\D{0,6}(\d+)'),g(r'time loss\D{0,10}([\d.]+)'),g(r'Overtakes completed in \d+\D{0,8}(\d+)'),g(r'Red flag probability\D{0,6}(\d+)'),g(r'(\*[^\n]{10,140})'))
    print(res[s],s[-60:])
json.dump(res,open('/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/ntk.json','w'))
