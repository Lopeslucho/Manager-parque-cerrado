import re,os,sys
import build_track as B, numpy as np
src=open(B.__file__).read()
orig=B.pit_from_ref
def f(cfg,R,X,N,L,ds,wtot,sgn,zoff):
    P2,box=orig(cfg,R,X,N,L,ds,wtot,sgn,zoff)
    from scipy.spatial import cKDTree
    tr=cKDTree(X)
    print('n',len(P2),[len(p[1]) for p in P2])
    q=max(P2,key=lambda q:len(q[1]))[1]; d,j=tr.query(q); o=sgn*((q-X[j])*N[j]).sum(1)
    print([(int(a*ds),round(float(b),1),round(float(c/2),1)) for a,b,c in zip(j[::6],o[::6],wtot[j[::6]])])
    return P2,box
B.pit_from_ref=f
B.OUT='/tmp/claude-0/s/446207330628/scratchpad/circuitos/x' if hasattr(B,'OUT') else None
B.build('las-vegas')
