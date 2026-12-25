import json,statistics as st,collections,sys
R=[json.loads(l) for l in open(sys.argv[1] if len(sys.argv)>1 else 'out/dec.txt') if l[0]=='{']; by=collections.defaultdict(list)
prev={}
for r in R:
    s=r['seed']; rows={x['t']:x for x in r['rows']}
    # end = nivel (s) a fin de temporada y; jan = nivel del auto nuevo de y+1
    w=[rows[t]['jan']-rows[t]['end'] for t in rows]; sur=[rows[t]['sur'] for t in rows]
    by[r['y']+1].append((st.pstdev(w),st.pstdev(sur),st.pstdev(x['end'] for x in rows.values()),st.pstdev(x['jan'] for x in rows.values())))
    if s in prev and prev[s][0]==r['y']-1:
        p=prev[s][1]; by['temporada'].append((st.pstdev([rows[t]['end']-p[t]['jan'] for t in rows]),0,0,0))
    prev[s]=(r['y'],rows)
print('año: invierno sd, sorpresa sd, dispersión fin, dispersión enero')
for k,v in by.items(): print(k,[round(st.mean(x[i] for x in v),2) for i in range(4)],len(v))
