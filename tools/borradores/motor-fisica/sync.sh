#!/bin/bash
# sync.sh: copia de laboratorio del motor y la gestión (lab/), para probar sin tocar el repo
M=/tmp/claude-0/s/446207330628/scratchpad/motor; R=/home/user/manager-parque-cerrado; cd $M/lab && rm -rf src tools tests && mkdir -p src tools && cp -r $R/src/core src/core && cp -r $R/src/content src/content && cp -r $R/tools/balance tools/balance && cp -r $R/tests tests && cp $R/tsconfig*.json $R/package.json . && ln -sfn $R/node_modules node_modules; ln -sfn $R/public public
