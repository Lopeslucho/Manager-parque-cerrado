#!/bin/bash
# build10.sh: empaqueta season-report para correr 10 años sin tsx
R=/home/user/manager-parque-cerrado; $R/node_modules/.bin/esbuild $R/tools/balance/season-report.ts --bundle --platform=node --format=esm --outfile=/tmp/claude-0/s/446207330628/scratchpad/motor/b/tools/x/season.mjs --log-level=error
sed -i 's/season-report\.ts"/season.mjs"/' /tmp/claude-0/s/446207330628/scratchpad/motor/b/tools/x/season.mjs
