S=/tmp/claude-0/s/446207330628/scratchpad/nucleo; cd /home/user/manager-parque-cerrado; B="npx tsx tools/balance/boss-table.ts --years 6"
if [ $1 = a ]; then $B --kinds prolijo --team haas --seed 101 --seeds 12; $B --kinds manirroto --team haas --seed 101 --seeds 6; $B --kinds prolijo --team racingbulls --seed 101 --seeds 10;
else $B --kinds prolijo --team haas --seed 113 --seeds 10; $B --kinds dejado --team haas --seed 101 --seeds 6;  $B --kinds prolijo --newteam solid --seed 101 --seeds 10; $B --kinds dejado,manirroto --team racingbulls --seed 101 --seeds 5; fi
