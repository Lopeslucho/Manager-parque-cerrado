import sys,time,collections
sys.path.insert(0,'/home/user/manager-parque-cerrado/tools/geo')
import overture as ov, shapely
C='/tmp/claude-0/s/446207330628/scratchpad/circuitos/cache'
bb=(9.27,45.605,9.305,45.635)
for t,cols in [('theme=base/type=land_use',['id','subtype','class','names','surface','source_tags','geometry']),('theme=transportation/type=segment',['id','subtype','class','subclass','names','geometry','width_rules','level_rules']),('theme=base/type=infrastructure',['id','subtype','class','names','height','source_tags','geometry']),('theme=base/type=land',['id','subtype','class','source_tags','geometry']),('theme=base/type=water',['id','subtype','class','names','geometry'])]:
    t0=time.time(); r=ov.query(t,bb,cols,C); print(t,len(r),time.time()-t0)
    print(collections.Counter((x['subtype'],x['class']) for x in r).most_common(40))
    if 'land_use' in t or 'segment' in t:
        for x in r:
            if 'race' in str(x['class']) or x['class']=='track' and 'land_use' in t: print(x['class'],x.get('names') and x['names'].get('primary'),x.get('source_tags'),shapely.from_wkb(x['geometry']).geom_type,len(shapely.from_wkb(x['geometry']).wkt))
