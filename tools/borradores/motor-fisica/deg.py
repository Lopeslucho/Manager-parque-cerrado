import json,glob,numpy as np,collections
from env import S,D
from devtracks_ids import ID
C={r['circuit']:r for r in json.load(open('/home/user/manager-parque-cerrado/src/core/data/json/calib2026.json'))['races']}
out={}; G=collections.defaultdict(list); resid=[]; resid_d=collections.defaultdict(list)
for k,s in S.items():
    if s['session_name']!='Race' or s.get('is_cancelled'): continue
    cid=ID.get(s['circuit_short_name']); 
    try: L=json.load(open(f'{D}{k}_laps.json')); ST=json.load(open(f'{D}{k}_stints.json')); RC=json.load(open(f'{D}{k}_race_control.json'))
    except Exception: continue
    laps=C[cid]['laps']; fuel_eff=0.024*C[cid]['pole']/85*75/laps   # s/vuelta que gana por consumo
    by=collections.defaultdict(dict)
    for l in L:
        if l.get('lap_duration') and not l.get('is_pit_out_lap'): by[l['driver_number']][l['lap_number']]=l['lap_duration']
    # vueltas lentas (SC/VSC): mediana por vuelta
    med={}
    for n in range(1,laps+1):
        a=[by[d][n] for d in by if n in by[d]]
        if a: med[n]=np.median(a)
    base=np.percentile(list(med.values()),30); ok={n for n in med if med[n]<base*1.035 and n>2}
    sl=collections.defaultdict(list); comp=collections.defaultdict(list)
    for st in ST:
        c=st.get('compound'); d=st['driver_number']; a0=st.get('tyre_age_at_start') or 0
        if c not in('SOFT','MEDIUM','HARD') or not st.get('lap_end'): continue
        xs=[(n-st['lap_start']+a0, by[d][n]+fuel_eff*n) for n in range(st['lap_start']+1,st['lap_end']) if n in by[d] and n in ok]
        if len(xs)<8: continue
        x=np.array(xs); y=x[:,1]; m0=np.median(y); q=np.abs(y-m0)<2.0; x,y=x[q,0],y[q]
        if len(x)<8: continue
        # Theil-Sen
        ii,jj=np.triu_indices(len(x),4); b=np.median((y[jj]-y[ii])/(x[jj]-x[ii])); 
        sl[c].append((b,len(x))); r=y-b*x; r=r-np.median(r); resid.append(1.4826*np.median(np.abs(r))/C[cid]['pole']*100); comp[c].append(np.median(y-b*x))
    row={c:(round(float(np.median([b for b,_ in v])),3),len(v),int(np.median([n for _,n in v]))) for c,v in sl.items()}
    for c,v in row.items(): G[c].append(v[0]/C[cid]['pole']*85)
    print(cid.ljust(14),{c[0]:row[c] for c in('SOFT','MEDIUM','HARD') if c in row},'offset vs M',{c[0]:round(float(np.median(comp[c])-np.median(comp['MEDIUM'])),2) for c in comp if comp.get('MEDIUM') and c!='MEDIUM'})
print({c:(np.round(np.percentile(v,[25,50,75]),3).tolist()) for c,v in G.items()})
print('ruido vuelta % (MAD):',np.round(np.percentile(resid,[10,50,90]),3))
