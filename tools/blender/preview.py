"""Renders de control rapidos: python preview.py salida.png vista[,vista...] [lod] [ancho] [muestras]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, importlib, f1car
from f1scene import *

VIEWS = {  # posicion y objetivo en marco del auto (s,l,z), lente
    'fl': ((5.6, 4.2, 1.9), (.25, 0, .42), 62), 'side': ((0.15, 9.5, .75), (.15, 0, .47), 62), 'rl': ((-5.4, 3.6, 1.9), (-.25, 0, .45), 60),
    'front': ((9, 0, .95), (0, 0, .47), 100), 'back': ((-9, 0, .95), (0, 0, .47), 100), 'top': ((0.2, .001, 9.5), (.2, 0, 0), 62),
    'nose': ((4.6, 1.7, 1.0), (2.2, .25, .22), 60), 'pod': ((2.6, 3.2, 1.05), (.35, .45, .38), 60), 'cock': ((1.7, 1.5, 1.75), (.2, 0, .72), 60),
    'tail': ((-4.4, 1.6, 1.0), (-1.9, .1, .45), 60), 'wheel': ((2.7, 2.6, .6), (1.7, .85, .33), 75), 'under': ((3.0, 2.5, -1.6), (0, 0, .2), 40),
    'low': ((4.2, 2.6, .45), (.6, .1, .38), 45), 'boca': ((2.3, 1.9, .82), (.32, .50, .50), 85), 'cola2': ((-3.6, 2.4, .9), (-1.75, .3, .5), 60), 'low2': ((3.6, 3.6, .75), (.2, .2, .42), 48), 'fw': ((4.2, 0.6, 1.4), (2.45, .30, .15), 70), 'rtop': ((-3.2, 1.8, 2.6), (-.9, 0, .5), 50)}

def setup(lod=0, clay=False):
    sc = reset(3); M = materials()
    m = f1car.build(lod)
    for (mt,), ps in merge_parts(m.parts, lambda p: (p['mat'],)).items():
        mesh_obj(mt, ps, M[mt])
    print('tris', lod, m.tris())
    world((.55, .58, .62), .35)
    area('key', (4, -5, 5.5), (0, 0, .3), 3.5, 420, sizey=6)
    area('fill', (-6, 1, 3), (0, 0, .4), 4, 160, (.85, .92, 1))
    area('fill2', (6, 3, 2.0), (0, 0, .4), 4, 130, (.9, .95, 1))
    area('top', (0, 0, 6), (0, 0, 0), 2.2, 260, sizey=7)
    bpy.ops.mesh.primitive_plane_add(size=60)
    g = bpy.context.object; g.data.materials.append(mat('piso', (.16, .16, .17), .55))
    return sc, g

def shot(sc, out, view, w=1200, h=None, spp=20, g=None):
    loc, tgt, lens = VIEWS[view]
    for o in [o for o in bpy.data.objects if o.type == 'CAMERA']: bpy.data.objects.remove(o)
    camera(car_dir(*loc), car_dir(*tgt), lens)
    if view == 'top': bpy.context.scene.camera.rotation_euler = (0, 0, 3.14159265 / 2)
    if g: g.hide_render = view == 'under'
    sc.render.resolution_x = w; sc.render.resolution_y = h or int(w * .56); sc.cycles.samples = spp
    sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.max_bounces = 4; sc.render.use_persistent_data = True
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = .25
    sc.render.filepath = out; sc.render.image_settings.file_format = 'PNG'
    bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    out, views = sys.argv[1], sys.argv[2].split(',')
    lod = int(sys.argv[3]) if len(sys.argv) > 3 else 0
    w = int(sys.argv[4]) if len(sys.argv) > 4 else 1100; spp = int(sys.argv[5]) if len(sys.argv) > 5 else 16
    sc, g = setup(lod)
    fs = []
    for v in views:
        f = out.replace('.png', '_%s.png' % v); shot(sc, f, v, w, spp=spp, g=g); fs.append(f)
    if len(fs) > 1:
        from PIL import Image
        ims = [Image.open(f).convert('RGB') for f in fs]; c = 2; W, H = ims[0].size; r = (len(ims) + 1) // 2
        S = Image.new('RGB', (W * c, H * r))
        for i, im in enumerate(ims): S.paste(im, ((i % c) * W, (i // c) * H))
        S.save(out)
