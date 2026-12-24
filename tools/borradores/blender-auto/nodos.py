import json,struct,sys
def J(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n])
a,b=[J(f) for f in sys.argv[1:3]]
na,nb=[{n.get('name') for n in j['nodes']} for j in (a,b)]
print('faltan',na-nb,'nuevos',nb-na); print('mats',[m['name'] for m in b['materials']])
print(sorted(x for x in nb if not x.endswith(('_1','_2')) and '|' not in x and ':' not in x)[:60])
