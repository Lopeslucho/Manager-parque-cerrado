import glob,re,html
for f in sorted(glob.glob('/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/web/*')):
    t=open(f,encoding='utf-8',errors='replace').read()
    t=html.unescape(re.sub(r'<[^>]+>',' ',re.sub(r'(?s)<(script|style).*?</\1>',' ',t))); t=re.sub(r'\s+',' ',t)
    m=re.findall(r'.{0,10}(?:Virtual )?Safety Car probability.{0,40}',t,re.I)
    if m:
        ti=re.search(r'(?:NEED TO KNOW|facts, stats).{0,120}',t,re.I); print(f.split('/')[-1][:70],'|',(ti.group(0)[:90] if ti else ''),'|',m[:3])
