#!/bin/bash
# tt.sh nombre '{TUNE}' sem1 sem2: tanda con --q y resumen corto
M=/tmp/claude-0/s/446207330628/scratchpad/motor; cd $M; TUNE="$2" timeout 119 ./tanda.sh $1 $3 $4 "" --q 2>&1 | tail -3; ./sum.sh $1 | cut -c1-260 | sed -n 2,4p; python3 pol.py $1 | sed -n 1,2p
