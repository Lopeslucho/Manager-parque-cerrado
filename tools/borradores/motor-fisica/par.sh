#!/bin/bash
# par.sh [-l] src/x.ts nombre "args a" "args b": empaqueta una vez (con -l usa lab/) y corre 2 procesos; salidas out/nombre.{a,b}.jsonl
M=/tmp/claude-0/s/446207330628/scratchpad/motor; R=/home/user/manager-parque-cerrado; L=0; [ "$1" = "-l" ] && { L=1; shift; }
B=$M/b/tools/x/par-$2-$$.mjs; if [ $L = 1 ]; then mkdir -p $M/lab/x; sed "s#$R/#$M/lab/#g" $M/$1 > $M/lab/x/par$$.ts; cd $M/lab; npx esbuild x/par$$.ts --bundle --platform=node --format=esm --outfile=$B --log-level=error || exit 1; rm x/par$$.ts; else cd $R; npx esbuild $M/$1 --bundle --platform=node --format=esm --outfile=$B --log-level=error || exit 1; fi
cd $M/b; node $B $M/out/$2.a.jsonl $3 & P1=$!; node $B $M/out/$2.b.jsonl $4 & P2=$!; wait $P1 $P2; rm -f $B
