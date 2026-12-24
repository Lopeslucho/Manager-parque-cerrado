import sys
from PIL import Image
out,cols,scale,*fs=sys.argv[1:]
cols=int(cols);scale=float(scale);im=[Image.open(f).convert('RGB') for f in fs]
im=[i.resize((int(i.width*scale),int(i.height*scale)),Image.LANCZOS) for i in im]
w=max(i.width for i in im);h=max(i.height for i in im);r=-(-len(im)//cols)
m=Image.new('RGB',(w*cols+8*(cols-1),h*r+8*(r-1)),(90,90,90))
for k,i in enumerate(im): m.paste(i,((k%cols)*(w+8),(k//cols)*(h+8)))
m.save(out)
