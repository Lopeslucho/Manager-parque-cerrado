import re,sys
t=open(sys.argv[1],encoding='utf8').read()
t=re.sub(r'<ref[^>/]*/>','',t); t=re.sub(r'<ref.*?</ref>','',t,flags=re.S); t=re.sub(r'<!--.*?-->','',t,flags=re.S)
def lk(m):
    p=m.group(1).split('|'); return p[-1] if len(p)<3 else p[-1]
for _ in range(3): t=re.sub(r'\[\[([^\[\]]*)\]\]',lk,t)
t=re.sub(r"'''?",'',t); t=re.sub(r'(style|class|align|nowrap|data-sort-value)\s*=\s*("[^"]*"|\w+)','',t); t=re.sub(r'\{\{(?:flagicon|Flagicon|flag icon)\|([^{}|]*)[^{}]*\}\}',r'<\1>',t)
t=re.sub(r'[ \t]+',' ',t); t=re.sub(r'\n\s*\n+','\n',t)
print(t)
