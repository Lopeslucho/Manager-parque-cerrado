import json,sys
sys.path.insert(0,'/tmp/claude-0/s/446207330628/scratchpad/nucleo'); from tow import an,show,st
for f in sys.argv[1:]:
    O=json.load(open(f))
    for i,l in O.items():
        for k in (0,1):
            P=[tuple(x) for x in l[k]]
            if P: show(f"{f.split('/')[-1][:-5]} {i} i{k+1} {st.median([p[3] for p in P]):.0f}",an(P))
