# uso: chico.sh <etiqueta> <equipo> <bot> <años>
cd /home/user/manager-parque-cerrado; S=/tmp/claude-0/s/446207330628/scratchpad/gestion
run(){ timeout 170 npx tsx tools/balance/business-report.ts --years $4 --seed $5 --team $2 --bot $3 --detail $2 > $S/$1_$2_$3_$5.txt 2>&1; }
run $1 $2 $3 $4 1 & run $1 $2 $3 $4 2 & wait; run $1 $2 $3 $4 3
for k in 1 2 3; do f=$S/$1_$2_$3_$k.txt; echo "== $2 $3 semilla $k"; grep -E "^20[0-9]+ pos" $f | sed -E 's/(hospitality|marketing|academy|scouting|entryFee|fines|politics|crash|logistics|facilities|interest):-?[0-9.]+ //g; s/ +/ /g'; grep -E "^  $2 .*puestos" $f; grep -E "jefes ech|pagos|administ|Error" $f | sort -u; done
