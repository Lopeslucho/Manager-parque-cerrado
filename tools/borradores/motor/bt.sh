#!/bin/bash
# bt.sh nombre dir [seeds 1-4 y 5-8]: jefe prolijo de Haas, 8 semillas, contra el código de dir (repo o lab)
M=/tmp/claude-0/s/446207330628/scratchpad/motor; cd $2; for k in 1 5; do $M/lab/node_modules/.bin/esbuild tools/balance/boss-table.ts --bundle --platform=node --format=esm --outfile=$M/b/tools/x/bt-$1.mjs --log-level=error; done; cd $M/b
(node tools/x/bt-$1.mjs --kinds prolijo --seed 1 --seeds 4 > $M/out/bt-$1.1.txt 2>&1) & (node tools/x/bt-$1.mjs --kinds prolijo --seed 5 --seeds 4 > $M/out/bt-$1.2.txt 2>&1) & wait
python3 - $1 <<'P'
import re,sys,statistics as st
L=[]
for k in '12':
    for l in open(f'/tmp/claude-0/s/446207330628/scratchpad/motor/out/bt-{sys.argv[1]}.{k}.txt'):
        m=re.search(r' s\d+ · ([\d-]+)',l)
        if m: L.append([int(x) for x in m[1].split('-')])
print(sys.argv[1],len(L),'semillas',[round(st.mean(a),1) for a in zip(*L)],'2029-31',round(st.mean(x for a in L for x in a[3:]),2))
P
