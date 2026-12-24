import re,os,sys
for f in ('drv.txt','drv2.txt'):
  for t in open(f,encoding='utf8'):
    t=t.strip()
    if not t or re.match(r'\d{4} ',t): continue
    p='../dl/'+t.replace(' ','_').replace('/','_')+'.wiki'
    if not os.path.exists(p): continue
    x=open(p,encoding='utf8').read()
    m=re.search(r'\{\{\s*[Bb]irth[ -]date(?: and age)?[^{}]*\}\}',x)
    if not m:
        if len(x)<30000 or 'racing driver' in x[:3000]: print(t,'| SIN NAC |',re.sub(r'\s+',' ',x[:200]))
        continue
    d=re.findall(r'\|\s*(\d+)',m.group(0))[:3]
    nat=re.search(r'\|\s*(?:nationality|racing_?licen[cs]e|licen[cs]e)\s*=\s*([^\n]*)',x)
    pl=re.search(r'\|\s*birth_place\s*=\s*([^\n]*)',x)
    print(t,'|','-'.join(z.zfill(2) for z in d),'|',re.sub(r'<ref.*','',nat.group(1))[:60] if nat else '','|',re.sub(r'<ref.*','',pl.group(1)).replace('[[','').replace(']]','')[:55] if pl else '')
