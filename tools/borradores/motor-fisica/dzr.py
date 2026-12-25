import re,statistics as st,collections,sys
M='/tmp/claude-0/s/446207330628/scratchpad/motor/out/'; Y=collections.defaultdict(list); runs=[]; last=collections.Counter(); n=0; P=[]
for f in (sys.argv[1]+'.y1.txt',sys.argv[1]+'.y2.txt'):
    y=None
    for l in open(M+f):
        m=re.match(r'^(\d{4}) · ',l)
        if m: y=int(m[1]); (runs.append({}) if y==2026 else None)
        if l.startswith('  brecha Q'): v={x.split()[0]:float(x.split()[1]) for x in l[11:].strip().split(' · ')}; Y[y].append(sorted(v.values())); runs[-1][y]=v
        if l.startswith('  equipos'): P.append((y,[x.split()[0] for x in l[9:].strip().split(' · ')],[int(x.split()[1]) for x in l[9:].strip().split(' · ')]))
L=[a for y in Y if y>=2028 for a in Y[y]]; print('2028-35, contra el mejor P2,P4,P5,P6,P7,P9,P11',[round(st.mean(a[i]-a[0] for a in L if len(a)>i),2) for i in (1,3,4,5,6,8,10)],'(real 2023-25: .27 .55 .92 1.03 1.18 1.50 1.68)')
c=[]
for y in range(2027,2035):
    d=[(r[y+1][t]-st.median(r[y+1].values()))-(r[y][t]-st.median(r[y].values())) for r in runs if y+1 in r for t in r[y] if t in r[y+1]]; c.append(st.pstdev(d))
print('cambio de un año a otro',[round(x,2) for x in c],'media',round(st.mean(c),2),'(real 2017-25: .77 .54 .90 .46 .74 .51 .28 .25 .87)')
z=collections.Counter()
for y,o,p in P:
    if y>=2030: z[o[-1]]+=1; n+=1
print('último desde 2030',dict(z.most_common(4)),'de',n,'· puntos medios del 10.º y 11.º',round(st.mean(p[9] for y,o,p in P if y>=2030)),round(st.mean(p[-1] for y,o,p in P if y>=2030)),'· en cero',sum(p[-1]==0 for y,o,p in P if y>=2030))
