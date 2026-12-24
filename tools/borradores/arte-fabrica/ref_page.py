import requests,sys,re,io
from PIL import Image
from urllib.parse import urljoin
S=requests.Session(); S.headers['User-Agent']='Mozilla/5.0 (X11; Linux x86_64) reference viewer'
out=sys.argv[1]; ims=[]
for page in sys.argv[2:]:
    try: h=S.get(page,timeout=30); print(h.status_code,page)
    except Exception as e: print(page,str(e)[:100]); continue
    us=[]
    for m in re.findall(r'(?:https?:)?//[^\s"\'<>)]+?\.(?:jpe?g|webp|png)[^\s"\'<>)]*',h.text.replace('\\/','/')):
        m=urljoin(page,m.replace('&amp;','&').split(' ')[0]); b=re.sub(r'(-\d+x\d+|\?.*)','',m)
        if b not in [x[0] for x in us] and not re.search('logo|icon|avatar|sprite|placeholder',b,re.I): us.append((b,m))
    for b,m in us[:40]:
        try:
            im=Image.open(io.BytesIO(S.get(m,timeout=30).content)).convert('RGB')
            if im.width<350: continue
            im.thumbnail((480,320)); ims.append(im)
        except Exception as e: pass
        if len(ims)>=24: break
print(len(ims))
W=4
if ims:
    sh=Image.new('RGB',(W*480,((len(ims)+W-1)//W)*320))
    for i,im in enumerate(ims): sh.paste(im,((i%W)*480,(i//W)*320))
    sh.save('ref/'+out+'.jpg',quality=80)
