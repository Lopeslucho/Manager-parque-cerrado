import requests,io,re,time,struct
import pyarrow.parquet as pq
B='https://overturemaps-us-west-2.s3.amazonaws.com/'
s=requests.Session()
def ls(p):
    out=[];tok=None
    while True:
        r=s.get(B,params={'list-type':2,'prefix':p,**({'continuation-token':tok} if tok else {})});r.raise_for_status()
        out+=[(k,int(z)) for k,z in re.findall(r'<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>',r.text)]
        m=re.search(r'<NextContinuationToken>([^<]+)',r.text)
        if not m: return out
        tok=m.group(1).replace('&amp;','&')
for t in ['theme=buildings/type=building/','theme=transportation/type=segment/','theme=base/type=land_use/']:
    f=ls('release/2026-12-16.0/'+t); k,z=f[len(f)//2]
    t0=time.time()
    tail=s.get(B+k,headers={'Range':f'bytes={z-8}-{z-1}'}).content
    n=struct.unpack('<I',tail[:4])[0]
    ft=s.get(B+k,headers={'Range':f'bytes={z-8-n}-{z-1}'}).content
    md=pq.read_metadata(io.BytesIO(ft)) if False else pq.ParquetFile(io.BytesIO(b'PAR1'+ft)).metadata
    print(t,len(f),z/1e6,'footer MB',n/1e6,'rg',md.num_row_groups,'rows',md.num_rows,time.time()-t0)
    rg=md.row_group(0)
    for i in range(rg.num_columns):
        c=rg.column(i); st=c.statistics
        print('  ',c.path_in_schema,c.total_compressed_size,(st.min,st.max) if st and st.has_min_max and 'bbox' in c.path_in_schema else '')
