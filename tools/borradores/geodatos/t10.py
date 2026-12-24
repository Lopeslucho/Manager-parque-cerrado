import cProfile,pstats,numpy as np,axis,geom
from circuits import C as CF
P,tw,pr,info=axis.solve(CF['monza']); n=1380; X,L=geom.resample_spline(P,n); w=np.full(n,5.5)
import time; t=time.time()
p=cProfile.Profile(); p.enable(); e=geom.raceline(X,w,w,iters=2); p.disable(); print(time.time()-t)
pstats.Stats(p).sort_stats('tottime').print_stats(8)
