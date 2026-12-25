#!/bin/bash
# diez.sh nombre semA semB [n]: 10 años, n semillas desde cada una (2 procesos), y salto de puestos
M=/tmp/claude-0/s/446207330628/scratchpad/motor; n=${4:-3}; $M/build10.sh; cp $M/b/tools/x/season.mjs $M/b/tools/x/$1.season.mjs; cd $M/b
(node tools/x/season.mjs --years 10 --seeds $n --seed $2 > $M/out/$1.y1.txt 2>&1) & (node tools/x/season.mjs --years 10 --seeds $n --seed $3 > $M/out/$1.y2.txt 2>&1) & wait
cd /home/user/manager-parque-cerrado; python3 tools/balance/year-jump.py $M/out/$1.y1.txt $M/out/$1.y2.txt | grep -v "^  real"
