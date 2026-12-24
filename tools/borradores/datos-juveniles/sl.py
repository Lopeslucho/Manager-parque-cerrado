import re,os,subprocess,json,sys
T={'F2':[40,40,40,30,20,10,8,6,4,3],'IndyCar':[40,30,20,10,8,6,4,3,2,1],'F3':[30,25,20,15,12,9,7,5,3,2],'SF':[30,25,20,15,12,9,7,5,3,2],'SFold':[25,20,15,10,7,5,3,2,1,0],'FREC':[25,20,15,10,7,5,3,2,1,0],'GT500':[20,16,12,10,7,5,3,2,1,0],'FR':[18,14,12,10,6,4,3,2,1,0],'NXT':[15,12,10,7,5,3,2,1],'F4':[12,10,7,5,3,2,1],'GTE':[10,8,6,4,2],'GB3':[10,7,5,3,1]}
def key(n,y):
    n=n.replace('&nbsp;',' ')
    if re.search('Trophy Round|– Trophy|- Trophy|World Cup|Winter|Macau|Motorsport Games',n): return None
    for pat,k in [('Formula 2 Champ','F2'),('IndyCar Series','IndyCar'),('FIA Formula 3 Champ','F3'),('Super Formula Lights','NXT'),('Super Formula','SFold' if y<2025 else 'SF'),('Regional Europ','FREC'),('GT500','GT500'),(r'Regional (Middle|Oceania|Japanese|Americas)','FR'),('Indy NXT','NXT'),('Euroformula','NXT'),(r'Formula 4 (UAE|South|CEZ)|F4 (Middle|Spanish|British|Japanese|Brazilian|Saudi)|Italian F4|French F4|ADAC','F4'),('LMP2|LMGTE Am|LMG','GTE'),('GB3','GB3'),('Eurocup-3','GB3'),('F1 Academy','GB3'),('USF Pro 2000','GB3')]:
        if re.search(pat,n): return k
W=re.compile(r'Middle East|Oceania|UAE|Saudi')
res={}
for f in ('drv.txt','drv2.txt','drv3.txt','d5.txt'):
  for t in open(f,encoding='utf8'):
    t=t.strip(); p='../dl/'+t.replace(' ','_')+'.wiki'
    if not t or re.match(r'20\d\d',t) or not os.path.exists(p) or t in res: continue
    x=open(p,encoding='utf8').read()
    if not re.search(r'[Bb]irth[ -]date',x): continue
    m=None
    for z in re.finditer(r'\n=+ *([^=\n]*)[Cc]areer (?:results )?summary *=+',x):
        if 'arting' not in z.group(1): m=z; break
    if not m: res[t]=['SIN TABLA']; continue
    s=x[m.end():]; k=re.search(r'\n=+[^=]+=+\n',s); s=s[:k.start()] if k else s
    s=re.sub(r'<ref[^>/]*/>|<ref.*?</ref>|<!--.*?-->','',s,flags=re.S)
    yr=0; it=[]
    for r in re.split(r'\n\|-[^\n]*',s):
        ym=re.search(r'[!|]\s*(?:\{\{nowrap\|)?\[*(?:[^\[\]|]*\|)?((?:19|20)\d\d)(?:[-–]\d+)?\]*\}*\s*(?:\n|\|\||$)',r)
        if ym: yr=int(ym.group(1))
        if yr<2023 or yr>2025: continue
        q=re.search(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]',r); 
        links=[re.sub(r'.*\|','',z) for z in re.findall(r'\[\[([^\]]*)\]\]',r)]
        full=re.findall(r'\[\[([^\]]*)\]\]',r)
        pos=re.findall(r"(?:'''|\|\s*|\{\{abbr\||;\"\s*\|\s*)(\d+)(?:st|nd|rd|th)\b",r)
        ms=re.search(r'\{\{msrslt\|(?:[^{}]*\|)?(\d+)',r)
        if ms: pos.append(ms.group(1))
        name=' '.join(full[:1])
        k=key(name,yr)
        if k and pos:
            po=int(pos[-1]); 
            if po<=10: it.append((yr,k,name.split('|')[-1][:30],po,bool(W.search(name)),(T[k]+[0]*10)[po-1]))
    tot=0; det=[]
    for y in (2023,2024,2025):
        a=max([i for i in it if i[0]==y and i[4]],key=lambda i:i[5],default=None); b=max([i for i in it if i[0]==y and not i[4]],key=lambda i:i[5],default=None)
        for z in (a,b):
            if z and z[5]: tot+=z[5]; det.append(f"{y} {z[2]} {z[3]}={z[5]}")
    res[t]=[tot]+det
json.dump(res,open('../sl.json','w'),ensure_ascii=False,indent=0)
for t,v in res.items(): print(t,v[0],'; '.join(v[1:]))
