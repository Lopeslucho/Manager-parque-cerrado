#!/bin/bash
# dec2.sh 1-3 [sed]: de dónde sale el cambio de orden en el invierno (s por vuelta, desvío entre equipos)
M=/tmp/claude-0/s/446207330628/scratchpad/motor; cd $M; mkdir -p b/tools/d2; /home/user/manager-parque-cerrado/node_modules/.bin/esbuild src/dec2.ts --bundle --platform=node --format=esm --outfile=b/tools/d2/dec2-$1.mjs --log-level=error; f=b/tools/d2/dec2-$1.mjs
python3 - $f <<'P'
import re,sys
f=sys.argv[1]; s=open(f).read(); m=re.search(r'const s1 = \((\w+) === "reliability".*?;\n',s); a=m.group(1)
s=s[:m.end()]+f"    (globalThis.__C ??= []).push([s.year, t.id, {a}, kept, base - kept - copy - (c.bias[{a}] ?? 0), copy, c.bias[{a}] ?? 0, s1, k[{a}] ?? 0, p]);\n"+s[m.end():]; open(f,'w').write(s)
P
[ -n "$2" ] && sed -i -E "$2" $f; cd b && node tools/d2/dec2-$1.mjs $1
