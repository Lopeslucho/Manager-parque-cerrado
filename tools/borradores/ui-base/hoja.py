import sys
from PIL import Image
out, cols, w, *fs = sys.argv[1:]; cols=int(cols); w=int(w); base='/tmp/claude-0/s/446207330628/scratchpad/interfaz/shots/'
ims=[Image.open(base+f+'.png').convert('RGB') for f in fs]; ims=[i.resize((w, round(i.height*w/i.width)), Image.LANCZOS) for i in ims]
rows=[ims[i:i+cols] for i in range(0,len(ims),cols)]; H=sum(max(i.height for i in r) for r in rows)+8*len(rows); S=Image.new('RGB',(cols*(w+8),H),(90,90,90)); y=0
for r in rows:
  for k,i in enumerate(r): S.paste(i,(k*(w+8),y))
  y+=max(i.height for i in r)+8
S.save(base+out+'.png')
