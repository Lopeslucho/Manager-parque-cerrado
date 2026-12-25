# bt.sh nombre semA semB TUNE PASS_FIT [flags]
S=/tmp/claude-0/s/446207330628/scratchpad/nucleo; cd /home/user/manager-parque-cerrado; export TUNE="$4" PASS_FIT="${5:-{\}}"
npx tsx tools/balance/engine-batch.ts $S/$1.a.jsonl $2 $6 > $S/$1.log 2>&1 & npx tsx tools/balance/engine-batch.ts $S/$1.b.jsonl $3 $6; wait
