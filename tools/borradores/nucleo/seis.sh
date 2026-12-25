S=/tmp/claude-0/s/446207330628/scratchpad/nucleo; cd /home/user/manager-parque-cerrado; export PASS_FIT="$2"; I=${3:-las-vegas,monza,baku,spa,montreal,shanghai}
npx tsx tools/balance/engine-batch.ts $S/$1.a.jsonl 321-323 $I --q > /dev/null 2>&1 & npx tsx tools/balance/engine-batch.ts $S/$1.b.jsonl 324-326 $I --q; wait; python3 $S/fit.py $1 ${4:--} $1.json 1
