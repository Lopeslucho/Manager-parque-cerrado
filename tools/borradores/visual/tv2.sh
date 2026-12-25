V=/tmp/claude-0/s/446207330628/scratchpad/visual
W=560 H=315 timeout 300 $V/carr.sh 'id=baku&q=media' t7 'cam=tv&t=12' t8 'cam=tv&t=25'
W=560 H=315 timeout 300 $V/carr.sh 'id=monza&q=media' t9 'cam=tv&t=12'
echo FINTV
bash $V/v25.sh
