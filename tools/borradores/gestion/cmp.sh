cd /tmp/claude-0/s/446207330628/scratchpad/gestion/ab
(cd v0 && npx tsx ab.ts 13 24 > ../bot-nuevo-13.txt 2>&1) &
(cd viejo && npx tsx ab.ts 13 24 > ../bot-viejo-13.txt 2>&1) &
wait
