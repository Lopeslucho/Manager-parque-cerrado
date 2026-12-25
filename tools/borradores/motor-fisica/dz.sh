#!/bin/bash
# dz.sh nombre semA semB n 'sed...': 10 años con constantes cambiadas en el paquete; resumen: saltos, ritmo por puesto y cambio de año a año
M=/tmp/claude-0/s/446207330628/scratchpad/motor; $M/build10.sh; cd $M/b; sed -i -E "${5:-s/a/a/}" tools/x/season.mjs; mkdir -p tools/$1; cp tools/x/season.mjs tools/$1/season.mjs
(node tools/$1/season.mjs --years 10 --seeds $4 --seed $2 > $M/out/$1.y1.txt 2>&1) & (node tools/$1/season.mjs --years 10 --seeds $4 --seed $3 > $M/out/$1.y2.txt 2>&1) & wait
$M/dzs.sh $1 > $M/out/$1.res.txt
