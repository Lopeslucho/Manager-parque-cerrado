import sys,json,subprocess,urllib.parse,os,time
titles=[l.strip() for l in open(sys.argv[1],encoding='utf8') if l.strip()]
out=sys.argv[2]
def fname(t): return out+'/'+t.replace(' ','_').replace('/','_')+'.wiki'
todo=[t for t in titles if not os.path.exists(fname(t))]
for i in range(0,len(todo),20):
    b=todo[i:i+20]
    u='https://en.wikipedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','prop':'revisions','rvprop':'content','rvslots':'main','redirects':1,'format':'json','formatversion':2,'titles':'|'.join(b)})
    for k in range(5):
        r=subprocess.run(['curl','-s','-m','60','-A','Mozilla/5.0 (compatible; research)',u],capture_output=True).stdout
        try: d=json.loads(r); break
        except Exception: time.sleep(8*(k+1)); d=None
    if d is None: print('FALLO',b,r[:200]); continue
    q=d['query']; m={}
    for x in q.get('normalized',[])+q.get('redirects',[]): m[x['from']]=x['to']
    pg={p['title']:p for p in q['pages']}
    for t in b:
        tt=t
        for _ in range(3): tt=m.get(tt,tt)
        p=pg.get(tt)
        if not p or p.get('missing'): print('NO',t); continue
        if 'revisions' not in p: print('SINREV',t); continue
        open(fname(t),'w',encoding='utf8').write(p['revisions'][0]['slots']['main']['content'])
        if tt!=t: print('redir',t,'->',tt)
    time.sleep(4)
