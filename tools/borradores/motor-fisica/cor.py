import re,sys,statistics as st,collections
M='/tmp/claude-0/s/446207330628/scratchpad/motor/out/'
def corr(a,b):
    ma,mb=st.mean(a),st.mean(b); return sum((x-ma)*(y-mb) for x,y in zip(a,b))/ (sum((x-ma)**2 for x in a)*sum((y-mb)**2 for y in b))**.5
for n in sys.argv[1:]:
    runs=[]
    for f in (n+'.y1.txt',n+'.y2.txt'):
        for l in open(M+f):
            m=re.match(r'^(\d{4}) · ',l)
            if m: y=int(m[1]); (runs.append({}) if y==2026 else None)
            if l.startswith('  brecha Q'): runs[-1][y]={x.split()[0]:float(x.split()[1]) for x in l[11:].strip().split(' · ') if x.split()[0]!='williams'}
    o=[]
    for y in range(2026,2035): v=[corr([r[y][t] for t in r[y]],[r[y+1][t] for t in r[y]]) for r in runs if y+1 in r]; o.append(round(st.mean(v),2))
    print(n,'correlación por año',o,'media',round(st.mean(o),2),'sd',round(st.mean(st.pstdev(r[y].values()) for r in runs for y in r if y>2027),2))
