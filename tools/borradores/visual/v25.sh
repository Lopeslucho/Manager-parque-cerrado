V=/tmp/claude-0/s/446207330628/scratchpad/visual; cd /home/user/manager-parque-cerrado
for i in $(ls public/tracks | grep -v comun); do [ -d public/tracks/$i ] || continue; W=480 H=270 T=90000 timeout 120 node tools/render/world.mjs $V/v25 "id=$i&q=media" $i "s=80&d=-90&h=75&at=170&fov=62" 2>&1 | grep -v "ReadPixels\|listo" | cut -c1-200; done; echo FIN
