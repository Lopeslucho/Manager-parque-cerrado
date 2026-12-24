# corre build_track en 2 procesos: par.sh id id id...
. /tmp/claude-0/s/446207330628/scratchpad/circuitos/env.sh

printf '%s\n' "$@" | xargs -P 2 -I{} sh -c 'python -u $PYTHONPATH/build_track.py {} > p_{}.log 2>&1'
echo FIN
