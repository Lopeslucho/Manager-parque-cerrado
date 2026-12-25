cd /home/user/manager-parque-cerrado
( npx tsx tools/balance/boss-table.ts --kinds prolijo,dejado,manirroto --team haas --seeds 3 > /tmp/claude-0/s/446207330628/scratchpad/gestion/t-h.txt 2>&1 ; npx tsx tools/balance/boss-table.ts --kinds prolijo --newteam solid --seeds 3 > /tmp/claude-0/s/446207330628/scratchpad/gestion/t-n.txt 2>&1 ) &
( npx tsx tools/balance/boss-table.ts --kinds prolijo,dejado --team racingbulls --seeds 3 --grid > /tmp/claude-0/s/446207330628/scratchpad/gestion/t-r.txt 2>&1 ) &
wait; echo listo > /tmp/claude-0/s/446207330628/scratchpad/gestion/tabla.ok
