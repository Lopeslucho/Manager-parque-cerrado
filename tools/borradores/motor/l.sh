#!/bin/bash
# l.sh src/x.ts args: como r.sh pero contra la copia de laboratorio (lab/) — probar perillas sin tocar el repo
n=$(basename $1 .ts); M=/tmp/claude-0/s/446207330628/scratchpad/motor; mkdir -p $M/lab/x; sed "s#/home/user/manager-parque-cerrado/#$M/lab/#g" $M/$1 > $M/lab/x/$n.ts; cd $M/lab && npx esbuild x/$n.ts --bundle --platform=node --format=esm --outfile=$M/b/tools/x/lab-$n-$$.mjs --log-level=error && shift && cd $M/b && node tools/x/lab-$n-$$.mjs "$@"; rm -f $M/b/tools/x/lab-$n-$$.mjs
