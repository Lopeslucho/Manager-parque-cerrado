#!/bin/bash
# ab.sh años equipo etiqueta json [etiqueta json ...]: 6 semillas en 2 procesos por variante
cd /home/user/manager-parque-cerrado; S=/tmp/claude-0/s/446207330628/scratchpad/gestion; Y=$1; T=$2; shift 2
while [ $# -gt 0 ]; do npx tsx $S/v2/ab.mts $1 1,2,3 $Y $T "$2" > $S/ab-$1-a.txt 2>&1 & npx tsx $S/v2/ab.mts $1 4,5,6 $Y $T "$2" > $S/ab-$1-b.txt 2>&1; wait; cat $S/ab-$1-a.txt $S/ab-$1-b.txt > $S/ab-$1.txt; shift 2; done
