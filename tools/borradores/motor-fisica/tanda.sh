#!/bin/bash
# tanda.sh nombre "1-3" "4-6" [circuitos] [--wet]: compila engine-batch y corre 2 procesos; deja out/nombre.{a,b}.jsonl
M=/tmp/claude-0/s/446207330628/scratchpad/motor; R=/home/user/manager-parque-cerrado; cd $R
B=$M/b/tools/x/batch-$1.mjs; npx esbuild tools/balance/engine-batch.ts --bundle --platform=node --format=esm --outfile=$B --log-level=error || exit 1
npx esbuild tools/balance/engine-sum.ts --bundle --platform=node --format=esm --outfile=$M/b/tools/x/sum.mjs --log-level=error
cd $M/b; node $B $M/out/$1.a.jsonl $2 $4 $5 & P1=$!; if [ "$3" != "-" ]; then node $B $M/out/$1.b.jsonl $3 $4 $5 & P2=$!; else : > $M/out/$1.b.jsonl; fi; wait $P1 $P2
