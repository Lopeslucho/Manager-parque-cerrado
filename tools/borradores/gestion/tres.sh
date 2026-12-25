cd /home/user/manager-parque-cerrado; T=/tmp/claude-0/s/446207330628/scratchpad/gestion
(npx tsx tools/balance/season-report.ts --years 10 --seeds 2 --seed 1 > $T/sr1.txt 2>&1; echo ok > $T/sr1.ok) &
(npx tsx tools/balance/season-report.ts --years 10 --seeds 1 --seed 3 > $T/sr2.txt 2>&1; npx tsx tools/balance/people-report.ts --years 10 --seed 1 > $T/pr1.txt 2>&1; echo ok > $T/sr2.ok) &
wait
