import requests,sys,json,io,os
from PIL import Image
S=requests.Session(); S.headers['User-Agent']='reference-fetch/1.0 (generic client)'
def search(q,n=8):
    r=S.get('https://commons.wikimedia.org/w/api.php',params=dict(action='query',generator='search',gsrsearch='filetype:bitmap '+q,gsrnamespace=6,gsrlimit=n,prop='imageinfo',iiprop='url',iiurlwidth=640,format='json'),timeout=30)
    try: p=r.json().get('query',{}).get('pages',{})
    except Exception: print(r.status_code,r.text[:200]); return []
    return [(v['title'],v['imageinfo'][0]['thumburl']) for v in p.values()]
qs=sys.argv[2:]; ims=[]
for q in qs:
    for t,u in search(q):
        try:
            im=Image.open(io.BytesIO(S.get(u,timeout=30).content)).convert('RGB'); im.thumbnail((480,320)); ims.append((t,im)); print(len(ims)-1,q,'|',t)
        except Exception as e: print('x',t,e)
W=4; 
sh=Image.new('RGB',(W*480,((len(ims)+W-1)//W)*320))
for i,(t,im) in enumerate(ims): sh.paste(im,((i%W)*480,(i//W)*320))
sh.save('ref/'+sys.argv[1]+'.jpg',quality=80)
