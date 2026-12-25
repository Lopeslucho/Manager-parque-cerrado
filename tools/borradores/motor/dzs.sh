#!/bin/bash
M=/tmp/claude-0/s/446207330628/scratchpad/motor; cd /home/user/manager-parque-cerrado; echo "== $1"; python3 tools/balance/year-jump.py $M/out/$1.y1.txt $M/out/$1.y2.txt | grep "^juego"; python3 $M/dzr.py $1; python3 $M/salt.py $M/out/$1.y1.txt $M/out/$1.y2.txt | tail -1
