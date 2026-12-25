#!/bin/bash
# par.sh salida semillasA semillasB args... : dos procesos de haas.mts
cd /home/user/manager-parque-cerrado; S=/tmp/claude-0/s/446207330628/scratchpad/gestion; O=$1; A=$2; B=$3; shift 3
npx tsx $S/v2/haas.mts $A "$@" > $S/$O-a.txt 2>&1 & npx tsx $S/v2/haas.mts $B "$@" > $S/$O-b.txt 2>&1; wait; cat $S/$O-a.txt $S/$O-b.txt | cut -d'|' -f1,2,3,4,6,8,9,10,11
