#!/bin/bash
# bun.sh script.ts args... : empaqueta y corre con node (más rápido y estable que tsx)
n=$(basename $1 .ts); cd /home/user/manager-parque-cerrado && npx esbuild $1 --bundle --platform=node --format=esm --outfile=/tmp/claude-0/s/446207330628/scratchpad/motor/b/tools/x/$n.mjs --alias:@core=/home/user/manager-parque-cerrado/src/core --log-level=error && shift && cd /tmp/claude-0/s/446207330628/scratchpad/motor/b && exec node $NODEARGS tools/x/$n.mjs "$@"
