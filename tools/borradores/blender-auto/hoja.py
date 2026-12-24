import sys
from PIL import Image
o,c,*fs=sys.argv[1:]; c=int(c); ims=[Image.open(f).convert('RGB') for f in fs]; W,H=ims[0].size; S=Image.new('RGB',(W*c,H*((len(ims)+c-1)//c)))
for i,m in enumerate(ims): S.paste(m,((i%c)*W,(i//c)*H))
S.save(o,quality=90)
