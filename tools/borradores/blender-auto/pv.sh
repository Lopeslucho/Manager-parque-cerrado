#!/bin/bash
# pv.sh nombre vistas ancho spp
cd /tmp/claude-0/s/446207330628/scratchpad/auto3d; rm -f r/$1*.png
timeout 1500 ./venv/bin/python /home/user/manager-parque-cerrado/tools/blender/preview.py r/$1.png $2 ${5:-0} ${3:-1100} ${4:-10} > r/$1.log 2>&1
