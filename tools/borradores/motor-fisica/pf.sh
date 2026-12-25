#!/bin/bash
# pf.sh "factores" pistas semillas : sensibilidad de los pases al factor de pista
M=/tmp/claude-0/s/446207330628/scratchpad/motor; cd /home/user/manager-parque-cerrado; npx esbuild tools/balance/engine-batch.ts --bundle --platform=node --format=esm --outfile=$M/b/tools/x/pf.mjs --log-level=error; sed -i 's/PASS_FIT\[cfg\.circuit\.id\]/(+process.env.PF)/' $M/b/tools/x/pf.mjs; grep -c "process.env.PF" $M/b/tools/x/pf.mjs
cd $M/b; set -- $1 -- "$2" "$3"; F=(); while [ "$1" != "--" ]; do F+=($1); shift; done; shift
run(){ PF=$1 node $M/b/tools/x/pf.mjs $M/out/pf$1.jsonl $3 $2; }
i=0; for f in "${F[@]}"; do run $f "$1" "$2" & i=$((i+1)); [ $((i%2)) = 0 ] && wait; done; wait
python3 - "${F[@]}" <<'P'
import json,sys,statistics as st
for f in sys.argv[1:]:
    d={}
    for l in open(f'/tmp/claude-0/s/446207330628/scratchpad/motor/out/pf{f}.jsonl'):
        r=json.loads(l); d.setdefault(r['id'],[]).append((r['ov'],r['ev'],r['back'],r['win1'],r['pos']))
    print(f,{k:[round(st.mean(x[i] for x in v),1) for i in range(5)] for k,v in d.items()})
P
