import json,glob,datetime as dt,collections,statistics as st
def T(x): return dt.datetime.fromisoformat(x).timestamp()
bins=[0,.3,.5,.7,.9,1.2,1.6,2.2]
def an(P,busyfilter=True):
    # P: lista (drv,lap,time_at_line,speed,laptime)
    by=collections.defaultdict(list)
    for d,l,t,v,lt in P: by[l].append((t,d,v,lt))
    allv=sorted((t,d,v,lt,l) for l in by for t,d,v,lt in by[l]); g={}
    res=collections.defaultdict(list); med=st.median([x[3] for x in allv]); prev=None; rows=[]
    for x in allv:
        gap=x[0]-prev[0] if prev else 99; rows.append((x[1],gap,x[2],x[3],x[4])); prev=x
    free=collections.defaultdict(list)
    for d,gap,v,lt,l in rows:
        if gap>2.5 and lt<med*1.04: free[d].append((l,v))
    for d,gap,v,lt,l in rows:
        if lt>med*1.04 or gap>2.2 or len(free[d])<4: continue
        base=st.median([z for _,z in sorted(free[d],key=lambda q:abs(q[0]-l))[:9]])
        for a,b in zip(bins,bins[1:]):
            if a<=gap<b: res[a].append(v-base)
    return res
def show(n,r): print(f'{n:32s}',' '.join(f'{a}: {st.mean(r[a]):+5.1f} ({len(r[a])})' if len(r[a])>9 else f'{a}:   -     ' for a in bins[:-1]))
if __name__=='__main__':
    for f in sorted(glob.glob('of1/*_20*_*.json')):
        L=json.load(open(f)); 
        for nm,keys in (('i1',['duration_sector_1']),('i2',['duration_sector_1','duration_sector_2'])):
            P=[]
            for x in L:
                v=x.get(nm+'_speed'); 
                if not v or not x.get('date_start') or not x.get('lap_duration') or x.get('is_pit_out_lap') or any(not x.get(k) for k in keys): continue
                P.append((x['driver_number'],x['lap_number'],T(x['date_start'])+sum(x[k] for k in keys),v,x['lap_duration']))
            if P: r=an(P); mv=st.median([p[3] for p in P]); show(f"{f.split('_',1)[1][:-5]} {nm} {mv:.0f}",r)
