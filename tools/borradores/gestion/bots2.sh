cd /home/user/manager-parque-cerrado
D=/tmp/claude-0/s/446207330628/scratchpad/gestion/final
( npx tsx tools/balance/bots.ts --seeds 3 --only equilibrado,todoIngenieros,soloObras,todoPatrocinador > $D/bots-a.txt 2>&1 ) &
( npx tsx tools/balance/bots.ts --seeds 3 --only siempreAudaz,siempreSeguro,dosParadas,nadaAlProximo > $D/bots-b.txt 2>&1 ) &
wait
echo listo > $D/bots-fin.txt
