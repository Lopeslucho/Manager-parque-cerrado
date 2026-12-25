# yy.sh nombre 'TUNE json' [ids]
S=/tmp/claude-0/s/446207330628/scratchpad/nucleo; cd /home/user/manager-parque-cerrado; I=${3:-las-vegas,monza,baku,spa,shanghai,hungaroring,mexico,barcelona}
TUNE="$2" npx tsx $S/simyo.ts $S/$1.a.jsonl 101-102 $I > $S/$1.log 2>&1 & 
TUNE="$2" npx tsx $S/simyo.ts $S/$1.b.jsonl 103-104 $I; wait; python3 $S/simyo.py $S/$1.a.jsonl $S/$1.b.jsonl; cd $S; python3 hist.py $1.a.jsonl $1.b.jsonl | grep -A1 "0.0  0.1\|todas\|vegas\|monza"
