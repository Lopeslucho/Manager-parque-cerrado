import time,sys
import build_track as b
for c in sys.argv[1:]:
    t=time.time(); b.build(c); print('  tiempo',round(time.time()-t,1),flush=True)
