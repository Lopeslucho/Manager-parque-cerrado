#!/bin/bash
# calles.sh etiqueta "id" "query base" nombre "cam" ...  (una carga)
V=/tmp/claude-0/s/446207330628/scratchpad/visual; cd /home/user/manager-parque-cerrado
base="$1"; shift; W=${W:-960} H=${H:-540} T=${T:-150000} node tools/render/world.mjs $V/c "$base" "$@" 2>&1 | grep -v "ReadPixels" | cut -c1-330
