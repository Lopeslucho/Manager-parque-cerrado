"""Cascos tenibles: una base (negra, con visor y reflejos) y una capa RGB por patron; la interfaz los tine (src/ui/kit/tenido.ts).
   python cascos.py <salida.png> <base|patron> <34|frente> [px] [muestras]"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, f1car, librea
from f1scene import *; from f1geom import *; from atlas import pack, to_px
from autos import placa, ajustes, nodo, HILOS
from librea import aa, band, sst
PAT = ['bandas', 'alas', 'mitad', 'sol', 'rayo', 'corona', 'cuartos', 'ola']
def piezas():
    m = f1car.Mesh(0); f1car.build_driver(m); P = [p for p in m.parts if p['node'] == 'helmet']; A, _ = pack(P, 2048, lambda n: 1., 'chart1', 'C1', pad=8)
    for p in P: p['uv0'] = p['uv1'] = np.clip(to_px(A[p['chart1']], p['C1']), 0, 2048) / 2048; p['V'] = p['V'] - f1car.HEL
    return P
def patron(i, P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = np.abs(x); W = .0004; k = lambda d: aa(d, W); bd = lambda d, h: aa(h - np.abs(d), W); b = np.zeros(x.shape); c = b.copy(); s = np.arctan2(-z, a)
    if i == 0: c = k(.016 - a); b = k(.044 - a) * (1 - k(.022 - a)); q = k(-.055 - y); b = np.maximum(b, q); c = c * (1 - q)
    elif i == 1:
        d = y - .012 - .16 * sst(.09, -.15, z) + .05 * sst(.0, .12, z); g = np.minimum(d, .052 + .35 * np.maximum(-z, 0) * .4 - d); b = k(g) * k(.105 - z); c = bd(d + .010, .0045) * k(.09 - z); t = k(.012 - a) * k(y - .06); c = np.maximum(c, t)
    elif i == 2: d = .004 + .10 * z * .5 - y; b = k(d); c = bd(d + .009, .0045); c = np.maximum(c, k(.009 - a) * k(y - .05))
    elif i == 3: r = np.hypot(y - .030, z + .030); b = k(.056 - r) * (1 - k(.040 - r)); c = k(.030 - r); b = np.maximum(b, k(.018 - a) * k(y - .075)); b = np.maximum(b, k(-.070 - y))
    elif i == 4: u = -z * 9 % 1; d = y - .010 - .075 * np.where(u < .5, u * 2, 2 - 2 * u); b = k(np.minimum(d, .115 - y)) * 0 + k(d) * k(.085 - y - .0 * z); c = bd(d + .008, .0045); c = np.maximum(c, k(y - .115))
    elif i == 5: b = k(y - .072 - .10 * np.abs(z) * .3); c = bd(y - .060 - .03 * np.abs(z), .0055); c = np.maximum(c, k(-.080 - y))
    elif i == 6: b = np.where((x > 0) ^ (z + .02 > 0), 1., 0.); m = np.minimum(a, np.abs(z + .02)); c = k(.0055 - m); b = b * (1 - c)
    else:
        for j in range(3): d = y + .035 - .042 * j - .022 * np.sin(-z * 30 + j * .9); (b, c) = (np.maximum(b, bd(d, .0105)), c) if j != 1 else (b, bd(d, .0065))
    return [np.clip(v, 0, 1).astype(np.float32) for v in (b, c)]
def capa(n):
    from PIL import Image
    f = os.path.join(librea.TMP, 'cache', 'casco_%s.png' % n)
    if os.path.exists(f): return f
    if n == 'base': Image.new('RGB', (64, 64), 0).save(f); return f
    q = os.path.join(librea.TMP, 'cache', 'poscasco.npy')
    if os.path.exists(q): P = np.load(q)
    else: P, _, _, _ = librea.raster([p for p in piezas() if p['mat'] == 'helmet'], 2048); np.save(q, P)
    b, c = patron(PAT.index(n), P); L = np.stack([(1 - b) * (1 - c), b * (1 - c), c], -1); Image.fromarray((librea.srgb(L) * 255 + .5).astype(np.uint8)).save(f); return f
def render(out, n, vista, w=640, spp=160):
    sc = reset(HILOS); M = materials(); f = capa(n)
    for mt, ps in merge_parts(piezas(), lambda p: p['mat']).items(): mesh_obj('c_' + mt, ps, M[mt], 'uv0', 'uv1')
    from autos import pintar_auto; M['livery'] = M['helmet']; pintar_auto(M, f, None, (0, .28, 1.))
    v = M['visor'].node_tree.nodes['Principled BSDF']; v.inputs['Base Color'].default_value = (.012, .016, .024, 1); v.inputs['Roughness'].default_value = .05; v.inputs['Metallic'].default_value = .5
    world((.6, .66, .74), .10); L = lambda nm, p, sx, sy, f_, c=(1, 1, 1): placa(nm, tuple(np.array(p) * .55), (0, 0, .01), sx * .55, sy * .55, f_, c)
    L('techo', (.3, .1, 1.6), 1.4, 1.0, 5); L('llave', (-1.1, -1.5, .7), .9, 1.1, 3.6, (1, .98, .95)); L('contra', (1.3, 1.0, .8), .5, 1.4, 11, (.84, .92, 1)); L('contra2', (-1.3, 1.1, .5), .35, 1.2, 8, (.84, .92, 1)); L('bajo', (.2, -1.2, -.9), 1.2, .4, 1.0)
    p = {'34': (-1.05, -1.12, .16), 'frente': (0, -1.55, .10)}[vista]; camera(p, (0, .004, -.006), 165 if vista == '34' else 165)
    ajustes(sc, w, w, spp, True); sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = -1; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
if __name__ == '__main__': a = sys.argv; render(a[1], a[2], a[3], int(a[4]) if len(a) > 4 else 640, int(a[5]) if len(a) > 5 else 160)
