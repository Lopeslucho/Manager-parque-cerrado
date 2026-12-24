import json,os,glob,collections,statistics as S,sys
base='/tmp/claude-0/s/446207330628/scratchpad/historia/ti/2026'
print(os.listdir(base)[:3]); 
g=sorted(os.listdir(base))
for gp in g:
    d=f'{base}/{gp}/Race'
    if not os.path.isdir(d): continue
    seq=collections.Counter(); L=collections.defaultdict(list); tot=collections.Counter()
    fs=glob.glob(d+'/*/laptimes.json')
    for f in fs:
        j=json.load(open(f)); c=j.get('compound'); st=j.get('stint'); laps=j.get('lap')
        if not c: continue
        cur=None; out=[]; n=0
        key=list(zip(c, st if st else [0]*len(c)))
        for (cc,ss) in key:
            tot[cc]+=1
            if (cc,ss)!=cur:
                if cur: out.append((cur[0],n))
                cur=(cc,ss); n=0
            n+=1
        out.append((cur[0],n))
        seq['-'.join(str(o[0])[0] for o in out)]+=1
        for o in out[:-1]: L[o[0]].append(o[1])
    T=sum(tot.values()) or 1
    print(gp[:22].ljust(22),' '.join(f'{k[0]}{v/T*100:.0f}%' for k,v in tot.most_common(4)),'| stints', {k[0]:round(S.median(v)) for k,v in L.items()},'|',seq.most_common(5))
