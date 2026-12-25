cd /home/user/manager-parque-cerrado
D=/tmp/claude-0/s/446207330628/scratchpad/gestion/final
mkdir -p $D
B="npx tsx tools/balance/boss-table.ts"
( $B --kinds prolijo --team haas --seeds 3 --seed 1 > $D/hp1.txt 2>&1; $B --kinds dejado --team haas --seeds 3 --seed 1 > $D/hd1.txt 2>&1; $B --kinds manirroto --team haas --seeds 3 --seed 1 > $D/hm1.txt 2>&1; $B --kinds prolijo --newteam solid --seeds 3 --seed 1 > $D/np1.txt 2>&1; $B --kinds prolijo --team racingbulls --seeds 3 --seed 1 > $D/rp1.txt 2>&1 ) &
( $B --kinds prolijo --team haas --seeds 3 --seed 4 > $D/hp4.txt 2>&1; $B --kinds dejado --team haas --seeds 3 --seed 4 > $D/hd4.txt 2>&1; $B --kinds prolijo --newteam solid --seeds 3 --seed 4 > $D/np4.txt 2>&1; $B --kinds dejado --team racingbulls --seeds 3 --seed 1 > $D/rd1.txt 2>&1; $B --kinds manirroto --team racingbulls --seeds 3 --seed 1 > $D/rm1.txt 2>&1 ) &
wait
echo listo > $D/fin.txt
