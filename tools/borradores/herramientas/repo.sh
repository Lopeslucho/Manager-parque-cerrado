#!/bin/bash
# uso: repo.sh owner/repo ... -> última fecha de commit y primera línea de licencia
R=/tmp/claude-0/s/446207330628/scratchpad/herramientas/repos
cd "$R"
for r in "$@"; do d=${r//\//__}
 if [ ! -d "$R/$d" ]; then GIT_LFS_SKIP_SMUDGE=1 GIT_TERMINAL_PROMPT=0 timeout 200 git clone -q --depth 1 --filter=blob:none --no-checkout "https://github.com/$r" "$R/$d" 2>/tmp/claude-0/s/446207330628/scratchpad/herramientas/logs/clone.err || { echo "$r ERROR $(tail -1 /tmp/claude-0/s/446207330628/scratchpad/herramientas/logs/clone.err)"; continue; }; fi
 L=$(git -C $d ls-tree --name-only HEAD | grep -iE '^(licen[cs]e|copying|unlicense)' | head -1)
 T=""; [ -n "$L" ] && T=$(git -C $d show "HEAD:$L" 2>/dev/null | tr -d '#*' | grep -v '^\s*$' | head -3 | tr '\n' ' ' | cut -c1-110)
 echo "$r | $(git -C $d log -1 --format='%cs %h') | ${L:-SIN LICENSE} | $T"
done
