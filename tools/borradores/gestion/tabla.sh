#!/bin/bash
# tabla.sh etiqueta -> corre los tres casos en 2 procesos y deja $S/<etiqueta>-*.txt
cd /home/user/manager-parque-cerrado; S=/tmp/claude-0/s/446207330628/scratchpad/gestion; L=$1
( npx tsx tools/balance/boss-table.ts --team haas --seeds 3 --grid > $S/$L-haas.txt 2>&1 ) &
( npx tsx tools/balance/boss-table.ts --team racingbulls --seeds 3 --grid > $S/$L-rb.txt 2>&1; npx tsx tools/balance/boss-table.ts --newteam solid --seeds 3 --grid > $S/$L-nuevo.txt 2>&1 ) &
wait; echo listo > $S/$L-fin.txt
