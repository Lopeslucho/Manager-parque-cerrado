#!/bin/bash
# foto.sh nombre rangoA rangoB [resto]
M=/tmp/claude-0/s/446207330628/scratchpad/motor; cd /home/user/manager-parque-cerrado; npx esbuild $M/src/foto.ts --bundle --platform=node --format=esm --outfile=$M/b/tools/x/foto-$1.mjs --log-level=error || exit 1
cd $M/b; node tools/x/foto-$1.mjs $M/pr/$1.a.jsonl $2 $4 & A=$!; node tools/x/foto-$1.mjs $M/pr/$1.b.jsonl $3 $4 & B=$!; wait $A $B
