# st.sh semillas json1 json2 ...: prueba perillas de largada, de a 2
cd /tmp/claude-0/s/446207330628/scratchpad/motor/b; s=$1; shift
while [ $# -gt 0 ]; do (TUNE="$1" node tools/x/start.mjs $s > /tmp/claude-0/s/446207330628/scratchpad/motor/out/st1.txt) & if [ -n "$2" ]; then (TUNE="$2" node tools/x/start.mjs $s > /tmp/claude-0/s/446207330628/scratchpad/motor/out/st2.txt) & fi; wait; echo "## $1"; cat ../out/st1.txt; if [ -n "$2" ]; then echo "## $2"; cat ../out/st2.txt; shift; fi; shift; done
