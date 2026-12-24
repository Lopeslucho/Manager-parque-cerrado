#!/bin/bash
# r.sh src/x.ts args: empaqueta y corre
n=$(basename $1 .ts); M=/tmp/claude-0/s/446207330628/scratchpad/motor; cd /home/user/manager-parque-cerrado && npx esbuild $M/$1 --bundle --platform=node --format=esm --outfile=$M/b/tools/x/$n.mjs --log-level=error && shift && cd $M/b && exec node tools/x/$n.mjs "$@"
