"""Vista de pista propia para las pantallas (simulador, transmision). python pistaviva.py <salida.png> [semilla] [ancho] [alto] [muestras]"""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from taller import *
def render(out, sem=11, w=3200, h=900, spp=64):
    sc = reset(HILOS); R = random.Random(sem); cielo('kloofendal_48d_partly_cloudy_puresky', .9, rad(60 + sem * 23)); s = 1 if sem % 2 else -1
    cx_ = lambda y: s * (0 if y < 25 else -.0042 * (y - 25) ** 2); Y = np.concatenate([np.linspace(-12, 60, 90), np.linspace(61, 230, 130)])
    def cinta(a, b, m, z=0, alt=None):
        V = []; F = []; C = []
        for i, y in enumerate(Y):
            dx = (cx_(y + .5) - cx_(y - .5)); n = math.hypot(1, dx); nx, ny = 1 / n, -dx / n; V += [(cx_(y) + a * nx, y + a * ny, z), (cx_(y) + b * nx, y + b * ny, z + (alt or 0))]
        for i in range(len(Y) - 1):
            if m is None or not isinstance(m, tuple): F.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
        return malla(V, F, m, 'cinta', False)
    bl = liso('bl', (.62, .62, .60), .6); ro = liso('ro', (.45, .025, .02), .6); cs = mat('pasto', (.05, .10, .02), .95); nt = cs.node_tree; b = nt.nodes['Principled BSDF']; ns = nodo(nt, 'ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = .35; ns.inputs['Detail'].default_value = 9; g = nodo(nt, 'ShaderNodeNewGeometry'); nt.links.new(g.outputs['Position'], ns.inputs['Vector']); c = nodo(nt, 'ShaderNodeMix', data_type='RGBA'); c.inputs[6].default_value = (.030, .070, .012, 1); c.inputs[7].default_value = (.105, .135, .035, 1); nt.links.new(ns.outputs[0], c.inputs[0]); nt.links.new(c.outputs[2], b.inputs['Base Color'])
    caja((0, 100, -.06), (700, 500, .1), cs); cinta(-6.2, 6.2, tex('asphalt_pit_lane', 5, (.62, .62, .64), (.5, .85), 1.), .0); cinta(-6.0, -5.85, bl, .006); cinta(5.85, 6.0, bl, .006); cinta(6.2, 15, tex('asphalt_pit_lane', 7, (.95, .92, .88), (.6, .9), 1., nm='escape'), -.004); go = liso('huella', (.034, .034, .036), .85, spec=.2); cinta(-2.2, -.9, go, .003).visible_shadow = False; cinta(.6, 1.9, go, .003)
    for i, y in enumerate(np.arange(8, 120, 1.6)):   # pianos
        dx = cx_(y + .5) - cx_(y - .5); a = -math.atan(dx)
        for q, on in ((-6.55, y > 18), (6.55, y < 40 or y > 70)):
            if on: caja((cx_(y) + q, y, .02), (.75, 1.62, .06), bl if i % 2 else ro, a, .01)
    al = liso('guarda', (.42, .43, .44), .4, .9); neu = liso('goma_v', (.02, .02, .022), .8); az = liso('azul_v', (.03, .09, .28), .5)
    for q, k in ((-13, 1), (19, 1)):
        for z in (.35, .72, 1.05): cinta(q, q + .03, al, z, .28)
        for y in np.arange(-8, 200, 4): caja((cx_(y) + q + (.2 if q > 0 else -.2), y, 1.6), (.08, .08, 3.2), al)
    [caja((cx_(y) + 17.8 - (y - 40) * .0, y, .55), (.8, 1.9, 1.1), (neu, az, bl)[int(y / 2) % 3], -math.atan(cx_(y + .5) - cx_(y - .5)), .1) for y in np.arange(46, 150, 2)]
    for k in range(10): caja((40 * s + 6, 118 + k * 1.1, 1 + k * .9), (70, 1.1, .9), liso('grada', (.22, .23, .24), .8))
    P = [liso('pv%d' % i, c, .9) for i, c in enumerate(((.30, .05, .04), (.45, .45, .43), (.05, .10, .28), (.40, .22, .04), (.06, .06, .07)))]; o0 = [esf((0, -50, 0), .3, m, (1, .7, 1.6)) for m in P]
    for k in range(10):
        for i in range(90):
            if R.random() < .75: c = o0[R.randrange(5)].copy(); c.location = (40 * s - 28 + i * .77, 117.6 + k * 1.1, 1.75 + k * .9); sc.collection.objects.link(c)
    caja((40 * s + 6, 126, 14), (72, 14, .4), bl); [caja((40 * s - 28 + i * 9.5, 129, 7), (.4, .4, 14), al) for i in range(8)]
    ho = mat('hoja', (.030, .058, .016), .95); tr = [];
    for j in range(5):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1, location=(0, -60, 0)); o = bpy.context.object; o.data.materials.append(ho); t = bpy.data.textures.new('t%d' % j, 'CLOUDS'); t.noise_scale = .34; t.noise_depth = 4; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = .75; d.texture_coords = 'GLOBAL'; o.location = (j * 7, -60, 0); bpy.ops.object.modifier_apply(modifier='d') if False else None; tr.append(o)
    for i in range(170): y = R.uniform(60, 240); x = R.choice((-1, 1)) * R.uniform(45, 170); c = tr[R.randrange(5)].copy(); f = R.uniform(4, 8); c.location = (x, y + (60 if x * s > 0 else 0), f * .75); c.scale = (f, f, f * R.uniform(.9, 1.4)); sc.collection.objects.link(c)
    for d, y in (('150', 24), ('100', 44), ('50', 64)): caja((cx_(y) - 9.2, y, 1.3), (1.3, .08, .9), bl); texto(d, (cx_(y) - 9.2, y - .06, 1.3), .55, neu)
    for x in (-10.5, 12.5): caja((cx_(88) + x, 88, 3.4), (.7, .7, 6.8), al)
    caja((cx_(88) + 1, 88, 7.0), (24, 1.0, 1.7), liso('puente', (.03, .032, .036), .5)); texto('PARQUE CERRADO', (cx_(88) + 1, 87.45, 7.0), 1.0, bl)
    camara((1.6 * s, -4, 1.02), (-.6 * s, 40, .75), 17 if w / h > 2.5 else 24); ajustes(sc, w, h, spp, False, 5); sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .4; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
if __name__ == '__main__': a = sys.argv; render(a[1], *[int(v) for v in a[2:]])
