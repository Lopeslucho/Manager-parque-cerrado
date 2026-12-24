import sys,glob,re
sys.path.insert(0,'/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/src')
from txt import text
for f in glob.glob('/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/web/*'):
    t=text(open(f,encoding='utf-8',errors='replace').read())
    for l in t.split('\n'):
        if re.search(r'Rodr[ií]guez|Mexico',l) and re.search(r'asphalt|surface',l,re.I): print('MEX',l[:420])
        if re.search('Silverstone|British',l) and re.search(r'brak',l,re.I) and re.search(r'second|per ?cent|%',l): print('SIL',l[:320])
