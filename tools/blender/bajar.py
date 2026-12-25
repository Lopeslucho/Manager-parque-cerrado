"""Baja texturas, objetos y cielos CC0 de Poly Haven a TMP/ph (verifica md5). python bajar.py"""
import json, os, sys, hashlib, urllib.request, concurrent.futures as cf
TMP = os.environ.get('ARTE_TMP', '/tmp/claude-0/s/446207330628/scratchpad/arte'); PH = os.path.join(TMP, 'ph')
TEX = ['asphalt_pit_lane', 'brushed_concrete', 'hangar_concrete_floor', 'dark_wood', 'oak_wood_planks', 'laminate_floor_02', 'fabric_pattern_05', 'concrete_wall_008', 'grey_plaster_02', 'brown_leather', 'concrete_floor_painted', 'dirty_carpet', 'painted_concrete', 'garage_floor', 'denim_fabric', 'fabric_leather_02', 'marble_01']
MOD = ['modern_arm_chair_01', 'mid_century_lounge_chair', 'potted_plant_01', 'potted_plant_02', 'potted_plant_04', 'sofa_02', 'sofa_03', 'modern_coffee_table_01', 'modern_coffee_table_02', 'desk_lamp_arm_01', 'book_encyclopedia_set_01', 'decorative_book_set_01', 'metal_tool_chest', 'tool_cart', 'industrial_storage_cart', 'korean_fire_extinguisher_01', 'worn_metal_rack', 'Camera_01', 'bench_vice_01', 'binder_notebook', 'cardboard_box_01', 'flood_lights', 'security_camera_01', 'industrial_microscope', 'planter_box_01']
HDR = ['industrial_sunset_02_puresky', 'kloofendal_48d_partly_cloudy_puresky', 'qwantani_dusk_2_puresky', 'overcast_industrial_courtyard', 'monochrome_studio_02']
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'blender-asset-fetch/1.0'}), timeout=60).read()
def baja(e, f):
    if os.path.exists(f): return
    d = get(e['url'])
    if hashlib.md5(d).hexdigest() != e['md5']: raise ValueError('md5 ' + f)
    os.makedirs(os.path.dirname(f), exist_ok=True); open(f + '.t', 'wb').write(d); os.replace(f + '.t', f)
def tex(a):
    D = json.loads(get('https://api.polyhaven.com/files/' + a))
    for k, n in (('Diffuse', 'c'), ('Rough', 'r'), ('nor_gl', 'n')): baja(D[k]['2k']['jpg'], os.path.join(PH, 'tex', a, n + '.jpg'))
def mod(a):
    D = json.loads(get('https://api.polyhaven.com/files/' + a)); g = D['gltf']['1k']['gltf']; b = os.path.join(PH, 'mod', a); baja(g, os.path.join(b, a + '.gltf'))
    for k, e in g['include'].items():
        if '..' in k or k.startswith('/'): raise ValueError(k)
        baja(e, os.path.join(b, k))
def hdr(a): D = json.loads(get('https://api.polyhaven.com/files/' + a)); baja(D['hdri']['2k']['hdr'], os.path.join(PH, 'hdr', a + '.hdr'))
if __name__ == '__main__':
    with cf.ThreadPoolExecutor(6) as ex:
        F = {ex.submit(f, a): a for f, L in ((tex, TEX), (mod, MOD), (hdr, HDR)) for a in L}
        for r in cf.as_completed(F):
            try: r.result()
            except Exception as e: print('falla', F[r], e)
    print('bajado')
