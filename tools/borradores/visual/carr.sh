#!/bin/bash
V=/tmp/claude-0/s/446207330628/scratchpad/visual; cd /home/user/manager-parque-cerrado
b="$1"; shift; W=${W:-800} H=${H:-450} T=${T:-280000} PAGE=tools/render/race.html node tools/render/world.mjs $V/c "$b" "$@" 2>&1 | grep -v ReadPixels | cut -c1-330
