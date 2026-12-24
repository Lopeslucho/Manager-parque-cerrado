import json,subprocess,re,sys,os,time
J=json.load(open('/home/user/manager-parque-cerrado/src/core/data/json/juniors.json'))
JS=json.load(open('/home/user/manager-parque-cerrado/src/core/data/json/juniorSeries.json'))
num={e['driver']:e['number'] for k in('f2','f3') for e in JS[k]['entries']}
TN={(k,t['id']):t['name'] for k in('f2','f3') for t in JS[k]['teams']}
alt={'alex-dunne':['alexander-dunne'],'michael-shin':['michael-woohyun-shin','woohyun-shin','michael-shin']}
bad=0
for o in J:
    if o['series'] not in('F2','F3'): continue
    d=o['series'][1]; got=None
    for s in alt.get(o['id'],[])+[o['id']]:
        p=f'../dl/of/{d}-{s}.html'
        if not os.path.exists(p):
            c=subprocess.run(['curl','-sL','-m','40','-A','Mozilla/5.0',f'https://www.fiaformula{d}.com/en/drivers/{s}','-o',p,'-w','%{http_code}'],capture_output=True,text=True).stdout; time.sleep(.3)
            if c!='200': os.path.exists(p) and os.remove(p); continue
        got=subprocess.run(['python3','-I','txt.py',p],capture_output=True,text=True).stdout; break
    if not got: print('sin página oficial',o['id']); continue
    m=re.search(r'Date of Birth\|(\d\d)/(\d\d)/(\d{4})',got); b=f'{m[3]}-{m[2]}-{m[1]}' if m else None
    h=re.search(r'Flag of ([^|]*)\|([^|]*)\|([^|]*)\|(\d+)\|',got); 
    info=(h[2],h[3],int(h[4])) if h else None
    flag=''
    if b!=o['birth']: flag+=f' NACIMIENTO oficial {b} vs {o["birth"]}'
    if info and (info[2]!=num[o['id']] or info[1].split()[0].lower()!=TN[(('f'+d),o['seriesTeam'])].split()[0].lower()): flag+=f' EQUIPO {info} vs {TN[("f"+d,o["seriesTeam"])]} {num[o["id"]]}'
    if not info: flag+=' sin cabecera '
    if flag: bad+=1; print(o['id'],flag, info)
print('revisados; diferencias:',bad)
