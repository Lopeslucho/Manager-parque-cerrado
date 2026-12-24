import os,sys
from PIL import Image
D='/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/pirelli/img/'
def read(f,box=None):
    im=Image.open(f).convert('RGB'); im=im.crop(box) if box else im; im=im.resize((1000,385)); px=im.load(); r=[]
    for x0,x1,c0 in((0,500,20),(520,1000,564)):
        for y in(27,128,229,330):
            xs=[x for x in range(x0,x1) for yy in range(y-6,y+6) if yy<385 and px[x,yy][0]>200 and px[x,yy][1]<70 and px[x,yy][2]<70]
            r.append(round((sum(xs)/len(xs)-c0)/106+1,2) if len(xs)>30 else None)
    return r
if __name__=='__main__':
    for n in sorted(os.listdir(D)):
        if n.startswith('trackchar'): print(n[21:25],read(D+n))
