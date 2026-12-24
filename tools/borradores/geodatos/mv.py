import sys,json,os,time
sys.path.insert(0,'/home/user/manager-parque-cerrado/tools/geo')
from of1 import KEY
import requests
s=requests.Session()
for c,k in KEY.items():
    for y in (2026,2025,2024,2023,2022,2021,2020):
        fn=f'cache/mv/{c}.json'
        if os.path.exists(fn): break
        r=s.get(f'https://api.multiviewer.app/api/v1/circuits/{k}/{y}',headers={'User-Agent':'circuit-geo-pipeline/1.0'},timeout=60); time.sleep(.4)
        if r.status_code==200 and 'corners' in r.text:
            d=r.json(); d['_year']=y; json.dump(d,open(fn,'w')); print(c,y,len(d['corners']),[k for k in d if k not in('x','y')][:20]); break
        print(c,y,r.status_code,r.text[:80])
