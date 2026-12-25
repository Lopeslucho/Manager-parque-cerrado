import sys
from PIL import Image
D='shots/';cols=int(sys.argv[1]);a=[]
for x in sys.argv[2:]:
    n,_,h=x.partition(':');im=Image.open(D+n+'.png');w,H=im.size;l=216 if w>=1400 else 0
    a.append(im.crop((l,56 if l else 0,w,min(H,int(h or 900)))))
W=max(i.width for i in a);rows=[a[i:i+cols] for i in range(0,len(a),cols)];Ht=sum(max(i.height for i in r)+10 for r in rows)
o=Image.new('RGB',(cols*(W+10),Ht),'white');y=0
for r in rows:
    for k,i in enumerate(r): o.paste(i,(k*(W+10),y))
    y+=max(i.height for i in r)+10
o.save(D+'hoja.png')
