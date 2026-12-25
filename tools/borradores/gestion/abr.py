import sys,re
for tag in sys.argv[1:]:
    P=[];R=[]
    for l in open(f'/tmp/claude-0/s/446207330628/scratchpad/gestion/ab-{tag}.txt'):
        m=re.search(r'puestos ([\d ]+) \| ritmo ([-\d. ]+) \|',l)
        if m: P.append([int(x) for x in m[1].split()]);R.append([float(x) for x in m[2].split()])
        else: print(l[:200])
    n=max(map(len,P)); av=lambda M,i:(lambda c:sum(c)/max(1,len(c)))([r[i] for r in M if len(r)>i])
    print(f'{tag:12} puesto',' '.join(f'{av(P,i):5.1f}' for i in range(n)),'| ritmo',' '.join(f'{av(R,i):5.2f}' for i in range(n)), '| semillas',len(P))
