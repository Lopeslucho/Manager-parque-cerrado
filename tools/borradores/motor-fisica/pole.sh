#!/bin/bash
# pole.sh nombre semillas  → cómo pierde la carrera el que larga primero
cd /tmp/claude-0/s/446207330628/scratchpad/motor
A=albert-park,shanghai,suzuka,miami,montreal,monaco,barcelona,red-bull-ring,silverstone,spa,hungaroring; B=zandvoort,monza,madring,baku,singapore,cota,mexico,interlagos,las-vegas,lusail,yas-marina
./r.sh src/pole.ts $A $2 > out/$1.a.txt & sleep 3; ./r.sh src/pole.ts $B $2 > out/$1.b.txt; wait
python3 - $1 <<'P'
import re,sys,collections
t=''.join(open(f'out/{sys.argv[1]}.{x}.txt').read() for x in 'ab'); c=collections.Counter()
for k,v in re.findall(r"^\s+(\w+): (\d+)",t,re.M): c[k]+=int(v)
l=collections.Counter(re.findall(r'→\w{3}(\w+|\?)',t)); L=collections.Counter(re.findall(r'v\d+L→\w{3}(\w+|\?)',t))
last=collections.Counter()
for ln in t.splitlines():
    m=re.findall(r'(L?)→\w{3}(\w+|\?)',ln)
    if m: last[('L' if m[-1][0] else '')+m[-1][1]]+=1
print(dict(c)); print('pérdidas (carreras no ganadas): todas',dict(l),'| largada',dict(L),'| la última',dict(last))
P
