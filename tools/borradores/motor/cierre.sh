#!/bin/bash
# cierre.sh: (1) jefe prolijo con los autos viejos y el resto del código final; (2) 10 años del código anterior con las semillas 21-26 de d5
M=/tmp/claude-0/s/446207330628/scratchpad/motor; cd $M
$M/sync.sh; rm -rf lab/src/core; cp -r core-antes lab/src/core
cd $M/lab; $M/lab/node_modules/.bin/esbuild tools/balance/season-report.ts --bundle --platform=node --format=esm --outfile=$M/b/tools/d0b/season.mjs --log-level=error; sed -i 's/season-report\.ts"/season.mjs"/' $M/b/tools/d0b/season.mjs; cd $M/b
(node tools/d0b/season.mjs --years 10 --seeds 3 --seed 21 > $M/out/d0b.y1.txt 2>&1) & (node tools/d0b/season.mjs --years 10 --seeds 3 --seed 24 > $M/out/d0b.y2.txt 2>&1) & wait
$M/dzs.sh d0b > $M/out/d0b.res.txt
