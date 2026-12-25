#!/bin/bash
# ev.sh lapsim.ts datos... : evalúa una versión del simulador liviano
M=/tmp/claude-0/s/446207330628/scratchpad/motor; L=$1; shift; O=$M/b/tools/x/ev-$$.mjs; cd /home/user/manager-parque-cerrado; npx esbuild $M/src/ev.ts --bundle --platform=node --format=esm --outfile=$O --alias:LAPSIM=$L --log-level=error || exit 1
cd $M/b; node $O "$@"; rm -f $O
