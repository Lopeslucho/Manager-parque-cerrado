import json,re,collections,statistics as st,datetime as dt,subprocess,unicodedata
R='/home/user/manager-parque-cerrado/src/core/data/json/'; L=lambda n:json.load(open(R+n+'.json',encoding='utf8'))
J,S,N,D,C=L('juniors'),L('juniorSeries'),L('names'),L('drivers'),L('circuits')
err=[]; e=lambda c,m:None if c else err.append(m)
W=dict(pace=.23,racePace=.21,tyreMgmt=.08,wet=.05,overtaking=.07,defending=.05,consistency=.10,starts=.03,energyMgmt=.05,feedback=.04,adaptability=.03,composure=.04,fitness=.02)
ov=lambda a:sum(W[k]*a[k] for k in W)
TR=set(re.search(r'`(rainMaster[^`]*)`',open('/home/user/manager-parque-cerrado/docs/DESIGN.md',encoding='utf8').read())[1].split(', '))
TEAMS={t['id'] for t in L('teams')}
cid={c['id'] for c in (C if isinstance(C,list) else C.values())}
ids=[o['id'] for o in J]; e(len(set(ids))==len(ids),'ids repetidos'); e(not set(ids)&{d['id'] for d in D},'choque de id con drivers')
cod=[o['code'] for o in J]+[d['code'] for d in D]; e(len(set(cod))==len(cod),'códigos repetidos '+str([c for c,n in collections.Counter(cod).items() if n>1]))
ref=dt.date(2026,1,1); seat=collections.Counter()
for o in J:
    i=o['id']; b=dt.date.fromisoformat(o['birth']); age=ref.year-b.year-((ref.month,ref.day)<(b.month,b.day))
    e(16<=age<=27,f'{i} edad {age}'); e(set(o['attrs'])==set(W),i+' atributos'); e(all(isinstance(v,int) and 0<=v<=100 for v in o['attrs'].values()),i+' rango')
    e(ov(o['attrs'])+2<=o['potential']<=95,i+' potencial'); e(re.fullmatch('[A-Z]{3}',o['code']),i+' code'); e(re.fullmatch('[A-Z]{2}',o['nat']),i+' nat')
    e(set(o['traits'])<=TR,i+' traits'); e(len(o['helmet'])==3 and all(re.fullmatch('#[0-9A-F]{6}',h) for h in o['helmet']),i+' casco')
    e(o.get('academy') is None or o['academy'] in TEAMS,i+' academia'); e(o.get('team') is None or o['team'] in TEAMS,i+' equipo')
    e(0<=o['superLicencePoints']<=120 and o['superLicencePoints']==sum(x['points'] for x in o['superLicenceByYear']),i+' SL'); e(not any(o['career'].values()),i+' career')
    if o['series'] in('F2','F3'): seat[(o['series'],o['seriesTeam'])]+=1
cnt=collections.Counter(o['series'] for o in J); e(cnt['F2']==22 and cnt['F3']==30,str(cnt)); 
by={o['id']:o for o in J}
for k in('f2','f3'):
    s=S[k]; T=[t['id'] for t in s['teams']]; e(len(T)*s['carsPerTeam']==s['cars']==len(s['entries']),k+' autos')
    for t in T: e(seat[(k.upper(),t)]==s['carsPerTeam'],f'{k} {t} cupos')
    e(len({x['number'] for x in s['entries']})==s['cars'],k+' números'); e(all(by[x['driver']]['seriesTeam']==x['team'] and by[x['driver']]['series']==k.upper() for x in s['entries']),k+' entries')
    e(all(0<=t['level']<=100 and all(re.fullmatch('#[0-9A-F]{6}',c) for c in t['colors']) for t in s['teams']),k+' teams')
    f1={c['circuit']:c['dates'][1] for c in L('calendar2026')}
    for q in('calendar2026','calendar2026Real'):
        for x in s[q]:
            e(x['circuit'] in cid,'circuito '+x['circuit']); e(x['dates'][0]<=x['sprintDate']<x['featureDate']==x['dates'][1],k+q+x['circuit']); e(f1.get(x['circuit'])==x['featureDate'],f"{k} {q} {x['circuit']} no coincide con F1 {f1.get(x['circuit'])}")
    e({x['driver'] for x in s['realStandings2026']}=={x['driver'] for x in s['entries']},k+' standings')
    # contraste con la tabla oficial bajada
    t=subprocess.run(['python3','-I','txt.py',f'../dl/st{k[1]}.html'],capture_output=True,text=True).stdout
    norm=lambda z:re.sub('[^a-z]','',''.join(c for c in unicodedata.normalize('NFD',z.lower().replace('ø','o').replace('ł','l')) if unicodedata.category(c)!='Mn'))
    of={norm(m[1]):int(m[2]) for m in re.finditer(r'\|[A-Z]\. ([^|]+)\|(?:\d+\|)*?(\d+)\|(?=\d+\|[A-Z]\. |SR\|)',t)}
    miss=0
    for x in s['realStandings2026']:
        ln=norm(re.sub(' Jr.','',by[x['driver']]['last'])); 
        if of.get(ln)!=x['points']: miss+=1; print('  oficial distinto o no hallado',k,ln,of.get(ln),x['points'])
    print(k,'puntos contrastados con la web oficial:',s['cars']-miss,'de',s['cars'])
e({'F2','F3','IndyCar','Super Formula','WEC'}<=set(S['superLicence']['table']) and all(len(v)==10 and v==sorted(v,reverse=True) for v in S['superLicence']['table'].values()),'tabla SL')
e(len(N)>=30 and len({b['nat'] for b in N})==len(N),'bancos')
for b in N:
    for k,m in(('firstM',40),('firstF',20),('last',50)): e(len(b[k])>=m and len(set(b[k]))==len(b[k]) and all(x and '_' not in x and x==x.strip() for x in b[k]),f"{b['nat']} {k}")
real={(o['first']+' '+o['last']).lower() for o in J+D}; e(not [1 for b in N for f in b['firstM']+b['firstF'] for l in b['last'] if (f+' '+l).lower() in real],'nombre de piloto real en bancos')
for q in('F2','F3','OTHER'): v=[ov(o['attrs']) for o in J if o['series']==q]; print(q,len(v),'media',round(st.mean(v),1),'rango',round(min(v),1),round(max(v),1),'desvío',round(st.pstdev(v),1))
print('potencial ≥90:',[o['id'] for o in J if o['potential']>=90],' 85-89:',sum(85<=o['potential']<90 for o in J)); print('superlicencia ≥40:',[o['id'] for o in J if o['superLicencePoints']>=40]); print('academias:',dict(collections.Counter(o['academy'] for o in J if o.get('academy'))))
print('ERRORES' if err else 'SIN ERRORES',err)
