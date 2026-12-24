#!/bin/sh
# Reconstruye trazados + índice: tools/geo/todos.sh [id ...]   (sin ids: los 24 de 2026 + imola). HILOS=2 por defecto.
cd "$(dirname "$0")" || exit 1
export PYTHONPATH="$PWD" OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
[ $# -gt 0 ] || set -- monza monaco spa albert-park shanghai suzuka bahrain jeddah miami montreal barcelona red-bull-ring silverstone \
  hungaroring zandvoort madring baku singapore cota mexico interlagos las-vegas lusail yas-marina imola
python fuentes.py
L=$(python -c 'import axis; print(axis.CACHE)')/log; mkdir -p "$L"
printf '%s\n' "$@" | xargs -P "${HILOS:-2}" -I{} sh -c 'python -u build_track.py {} > "'"$L"'/p_{}.log" 2>&1 || echo "FALLÓ {}"'
python index.py
python validar.py
