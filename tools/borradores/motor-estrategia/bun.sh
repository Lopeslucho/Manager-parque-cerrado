#!/bin/bash
# bun.sh script.ts args… : empaqueta y corre con node
n=$(basename $1 .ts); B=/tmp/claude-0/s/446207330628/scratchpad/motor-estrategia/b; mkdir -p $B/tools/x $B/src/core/data; ln -sfn /home/user/manager-parque-cerrado/public $B/public; ln -sfn /home/user/manager-parque-cerrado/src/core/data/json $B/src/core/data/json; ln -sfn /home/user/manager-parque-cerrado/node_modules $B/node_modules
cd /home/user/manager-parque-cerrado && npx esbuild $1 --bundle --platform=node --format=esm --outfile=$B/tools/x/$n.mjs --log-level=error && shift && cd $B && exec node $NODEARGS tools/x/$n.mjs "$@"
