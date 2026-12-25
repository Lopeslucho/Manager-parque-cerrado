"""Coche de seguridad propio (cupe deportivo sin marca) y su textura. python safetycar.py <carpeta>  -> safetycar.glb + control
   Marco del juego: +Y arriba, trompa +Z, izquierda +X, origen en el piso al medio de los ejes. Nodos: cuerpo, wheel_FL/FR/RL/RR, luz_0..5, tail, head."""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy
from PIL import Image, ImageDraw
from librea import aa, band, sst, fuente
W = 1024
def pch(xs, ys, x):
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(xs, ys)(x)
Z0, Z1 = -2.27, 2.30; EJ = (1.36, -1.30); RR = .352; AR = .398
# (z, semiancho, piso, hombro, techo de carroceria)
B = np.array([[-2.27, .80, .47, .80, .915], [-2.18, .885, .36, .84, .960], [-1.95, .955, .24, .86, .985], [-1.30, .992, .17, .87, .985], [-.75, .965, .15, .82, .955], [0., .935, .14, .77, .915], [.60, .930, .14, .76, .900], [1.00, .950, .14, .77, .880], [1.36, .975, .14, .785, .855], [1.75, .955, .15, .73, .800], [2.05, .895, .17, .64, .725], [2.22, .79, .21, .56, .640], [2.30, .66, .27, .49, .560]])
# cabina: (z, semiancho abajo, semiancho arriba, techo)
C = np.array([[-1.98, .50, .40, .975], [-1.60, .66, .46, 1.105], [-1.20, .735, .505, 1.205], [-.70, .770, .535, 1.275], [-.25, .780, .545, 1.300], [.15, .780, .540, 1.288], [.50, .770, .515, 1.205], [.85, .745, .48, 1.045], [1.12, .70, .44, .905]])
def cuerpo(nz=150, nu=72):
    z = np.concatenate([np.linspace(Z0, -2.0, 14)[:-1], np.linspace(-2.0, 2.0, nz - 28), np.linspace(2.0, Z1, 15)[1:]]); f = lambda k: pch(B[:, 0], B[:, k], z); w, lo, sh, hi = (f(k) for k in range(1, 5)); V = []
    for i, zz in enumerate(z):
        # aletas: el guardabarros sobresale alrededor de cada rueda
        al = sum(np.exp(-((zz - e) / .42) ** 2) for e in EJ); q = []
        for j in range(nu + 1):
            t = j / nu * math.pi; c, s = math.cos(t), math.sin(t); ex = 3.6; x = w[i] * np.sign(c) * abs(c) ** (2 / ex); u = s ** (2 / 2.4)
            y = lo[i] + (hi[i] - lo[i]) * u; lado = abs(x) / w[i]; y -= .030 * (1 - al) * sst(.55, .95, lado) * sst(.6, 1, u); y += .035 * al * np.exp(-((lado - .80) / .20) ** 2) * sst(.55, .9, u)
            x *= 1 - .055 * np.exp(-((y - .47) / .13) ** 2) * (1 - al) - .10 * (1 - sst(0, .35, u)) + .012 * al
            y -= .018 * np.exp(-((abs(x) - .30) / .10) ** 2) * sst(.75, 1.2, zz) * sst(.9, 1, u)
            q.append((x, y, zz))
        V.append(q)
    return np.array(V)
def cabina(nz=56, nu=44):
    z = np.linspace(C[0, 0], C[-1, 0], nz); g = lambda k: pch(C[:, 0], C[:, k], z); wb, wt, hi = (g(k) for k in (1, 2, 3)); V = []
    for i, zz in enumerate(z):
        lo = pch(B[:, 0], B[:, 4], zz) - .10; q = []
        for j in range(nu + 1):
            t = j / nu * math.pi; c, s = math.cos(t), math.sin(t); u = s ** (2 / 3.2); y = lo + (hi[i] - lo) * u; a = wb[i] + (wt[i] - wb[i]) * u ** 1.15; x = a * np.sign(c) * abs(c) ** (2 / 3.4); q.append((x, y, zz))
        V.append(q)
    return np.array(V)
def a_malla(V, nm, mt, tapas=True):
    n, m = V.shape[:2]; P = V.reshape(-1, 3); F = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(n - 1) for j in range(m - 1)]; F += [(i * m + m - 1, i * m, (i + 1) * m, (i + 1) * m + m - 1) for i in range(n - 1)]
    if tapas: F += [tuple(range(m)), tuple(reversed(range((n - 1) * m, n * m)))]
    me = bpy.data.meshes.new(nm); me.from_pydata([(x, -z, y) for x, y, z in P], [], F); me.materials.append(mt); o = bpy.data.objects.new(nm, me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False); return o
def resta(o, c, op='DIFFERENCE'):
    m = o.modifiers.new('b', 'BOOLEAN'); m.operation = op; m.object = c; m.solver = 'EXACT'; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(c)
# ---------------- pintura por proyeccion: lado, arriba, frente y cola en una sola textura
Q = dict(lado=(0, 0, 4.7, 1.45), otro=(0, 1.45, 4.7, 1.45), arriba=(0, 2.90, 4.7, 2.1), frente=(4.7, 0, 2.1, 1.45), cola=(4.7, 1.45, 2.1, 1.45)); TOT = 6.85; PX = 2048 / TOT
def uv(p, n):
    x, y, z = p; a = np.abs(n)
    if a[1] > .74 and y > .3: c = 'arriba'; s, t = z + 2.35, x + 1.05
    elif a[2] > .72 or (abs(z) > 2.12 and a[2] > .45): c = 'frente' if n[2] > 0 else 'cola'; s, t = (x + 1.05) if n[2] > 0 else (1.05 - x), y
    elif n[0] >= 0: c = 'lado'; s, t = 2.35 - z, y
    else: c = 'otro'; s, t = z + 2.35, y
    q = Q[c]; return ((q[0] + s) / TOT, 1 - (q[1] + (q[3] - t if c != 'arriba' else t)) / TOT)
PLATA = (.60, .62, .64); ROJO = (.50, .018, .014); NEG = (.012, .013, .015)
def textura(d):
    n = 2048; Y, X = np.mgrid[0:n, 0:n].astype(np.float32); X = (X + .5) / PX; Y = (Y + .5) / PX; A = np.zeros((n, n, 3), np.float32); A[:] = PLATA; Rg = np.full((n, n), .24, np.float32); M = np.full((n, n), .55, np.float32); E = .0022
    def pone(m, col, r=None, me=None):
        A[:] = A * (1 - m[..., None]) + np.array(col) * m[..., None]
        if r is not None: Rg[:] = Rg * (1 - m) + r * m
        if me is not None: M[:] = M * (1 - m) + me * m
    k = lambda v: aa(v, E); g = lambda v, h=.0018: band(v, h) * 1.
    for c in ('lado', 'otro'):
        q = Q[c]; s = X - q[0]; y = q[3] - (Y - q[1]); en = ((s >= 0) & (s < q[2]) & (Y >= q[1]) & (Y < q[1] + q[3])).astype(np.float32); z = 2.35 - s if c == 'lado' else s - 2.35
        # franja roja que sube hacia atras y taloneras negras
        f = y - (.40 + .055 * (.9 - z)); pone(en * k(f) * k(.085 - .012 * (z + .5) * 0 - f) * k(z + 2.0) * k(1.02 - z), ROJO); pone(en * k(f - .098) * k(.108 - f) * k(z + 2.0) * k(1.02 - z), (.75, .75, .75)); pone(en * k(.262 - y), NEG, .45, 0)
        # vidrios laterales
        t = pch(C[:, 0], C[:, 3], np.clip(z, C[0, 0], C[-1, 0])) - .055; b = pch(B[:, 0], B[:, 4], np.clip(z, Z0, Z1)) + .012; gl = np.minimum(np.minimum(t - y, y - b), np.minimum(.92 - z - .55 * (y - .9), z + 1.42 + .35 * (y - .95))); pone(en * k(gl + .018) * (y > .85), NEG, .35, 0); pone(en * k(gl), (.010, .012, .015), .05, 0); pone(en * band(z + .52 + .12 * (y - 1), .022) * k(gl + .01), NEG, .35, 0)
        ju = (.10, .10, .11); [pone(en * m_, ju, .6, .2) for m_ in (g(z - .80 - .10 * (y - .5)) * k(y - .28) * k(.90 - y), g(z + .55 + .12 * np.maximum(y - .62, 0) * 2) * k(y - .28) * k(.95 - y), g(y - .285) * k(z + .55) * k(.80 - z), g(z - 1.93) * k(y - .3) * k(.70 - y), g(z + 1.96) * k(y - .3) * k(.86 - y))]; pone(en * k(.011 - np.abs(y - .735)) * k(.075 - np.abs(z + .37)), (.30, .31, .32), .3, .8)
        pone(en * k(np.minimum(np.minimum(y - .52, .66 - y - .3 * (z + 1.0) * 0), np.minimum(-.62 - z, z + .84 + .35 * (y - .52)))), NEG, .5, 0)
    q = Q['arriba']; s = X - q[0]; x = (Y - q[1]) - 1.05; z = s - 2.35; en = ((s >= 0) & (s < q[2]) & (np.abs(x) < 1.05)).astype(np.float32); pone(en * k(.20 - np.abs(np.abs(x) - 0) ) * 0, ROJO)
    pone(en * k(np.abs(x) - .10) * k(.265 - np.abs(x)) * k(z - .98), ROJO); ws = np.minimum(np.minimum(1.06 - z - .16 * (x / .7) ** 2 * 1.6, z - .30 + .16 * (x / .6) ** 2), .66 - np.abs(x) + .10 * (z - .5) * 0); pone(en * k(ws + .02), NEG, .35, 0); pone(en * k(ws), (.010, .012, .015), .05, 0)
    rs = np.minimum(np.minimum(-1.02 - z - .06 * (x / .5) ** 2, z + 1.86 - .10 * (x / .5) ** 2), .47 - np.abs(x)); pone(en * k(rs + .02), NEG, .35, 0); pone(en * k(rs) , (.010, .012, .015), .06, 0); [pone(en * k(rs - .03) * band(z + 1.16 + i * .10, .014), NEG, .6, 0) for i in range(6)]
    pone(en * k(.50 - np.abs(x)) * k(z + .98) * k(.24 - z), NEG, .22, 0)
    for m_ in (g(np.abs(x) - .70 + .10 * (z - 1.2)) * k(z - 1.06) * k(2.02 - z), g(z - 2.02 + .10 * x * x) * k(.62 - np.abs(x)), g(z + 1.94) * k(.72 - np.abs(x))): pone(en * m_, (.10, .10, .11), .6, .2)
    for sx in (-1, 1): m_ = np.minimum(.085 - np.abs(x - sx * .42), .16 - np.abs(z - 1.42)); pone(en * k(m_), NEG, .6, 0); pone(en * k(m_ - .008) * band((z * 22) % 1 - .5, .16), (.05, .05, .055), .5, .3)
    for c, d_ in (('frente', 1), ('cola', -1)):
        q = Q[c]; s = X - q[0]; y = q[3] - (Y - q[1]); en = ((s >= 0) & (s < q[2]) & (Y >= q[1]) & (Y < q[1] + q[3])).astype(np.float32); x = (s - 1.05) * d_; ax = np.abs(x)
        if d_ > 0: m_ = np.minimum(np.minimum(y - .235, .435 - y - .06 * ax), .50 - ax); pone(en * k(m_), NEG, .5, 0); pone(en * k(m_ - .010) * band(((x + y) * 30) % 1 - .5, .20), (.045, .046, .05), .4, .5); h = np.minimum(np.minimum(y - .505 - .05 * ax, .585 + .02 * ax - y), np.minimum(ax - .46, .86 - ax)); pone(en * k(h + .010), NEG, .2, 0); pone(en * k(np.minimum(np.minimum(y - .22, .42 - y), np.minimum(ax - .58, .80 - ax))), NEG, .5, 0)
        else: pone(en * k(.42 - y), NEG, .5, 0); m_ = np.minimum(np.minimum(y - .70, .80 - y), .82 - ax); pone(en * k(m_), NEG, .2, 0); [pone(en * k(.045 - np.hypot(ax - v, y - .33)), (.35, .34, .33), .25, 1.) for v in (.16, .27)]
    im = Image.fromarray((np.clip(np.where(A <= .0031308, A * 12.92, 1.055 * A ** (1 / 2.4) - .055), 0, 1) * 255).astype(np.uint8)); D = ImageDraw.Draw(im)
    def ley(t, c, s, y, alto, col, it=True): q = Q[c]; f = fuente(int(alto * PX * 1.38), 850, 118, it); bb = D.textbbox((0, 0), t, font=f); D.text(((q[0] + s) * PX - (bb[0] + bb[2]) / 2, (q[1] + q[3] - y) * PX - (bb[1] + bb[3]) / 2), t, font=f, fill=col)
    for c, z in (('lado', .12), ('otro', .12)): ley('SAFETY CAR', c, 2.35 - z if c == 'lado' else z + 2.35, .640, .115, (28, 29, 31))
    ley('SAFETY CAR', 'cola', 1.05, .565, .085, (28, 29, 31))
    im.save(os.path.join(d, 'sc_c.png')); O = np.stack([np.full((n, n), 1.), Rg, M], -1); Image.fromarray((np.clip(O, 0, 1) * 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(os.path.join(d, 'sc_orm.png'))
def poner_uv(o):
    me = o.data
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    l = me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        nn = p.normal; n = np.array((nn.x, nn.z, -nn.y)); ce = p.center; c0 = np.array((ce.x, ce.z, -ce.y))
        for li, vi in zip(p.loop_indices, p.vertices):
            v = me.vertices[vi].co; P = np.array((v.x, v.z, -v.y))
            l.data[li].uv = uv2(P, n, c0)
def uv2(p, n, ce):
    """misma carta para toda la cara: la decide su centro"""
    a = np.abs(n); x, y, z = p
    if a[1] > .74 and ce[1] > .3: c = 'arriba'; s, t = z + 2.35, x + 1.05
    elif a[2] > .72 or (abs(ce[2]) > 2.12 and a[2] > .45): c = 'frente' if n[2] > 0 else 'cola'; s, t = ((x + 1.05) if n[2] > 0 else (1.05 - x)), y
    elif n[0] >= 0: c = 'lado'; s, t = 2.35 - z, y
    else: c = 'otro'; s, t = z + 2.35, y
    q = Q[c]; return ((q[0] + s) / TOT, 1 - (q[1] + (q[3] - t if c != 'arriba' else t)) / TOT)
def rueda(nm, x, z, mt):
    s = 1 if x > 0 else -1; P = [(.10, -.125), (.235, -.120), (.258, -.128), (.300, -.135), (RR - .012, -.125), (RR, -.10), (RR, .10), (RR - .012, .125), (.300, .135), (.262, .128), (.250, .110), (.236, .02), (.236, -.02)]; n = 40; V = []; F = []; m = len(P)
    for i in range(n): a = 2 * math.pi * i / n; V += [(w, r * math.cos(a), r * math.sin(a)) for r, w in P]
    for i in range(n):
        for j in range(m): F.append((i * m + j, i * m + (j + 1) % m, ((i + 1) % n) * m + (j + 1) % m, ((i + 1) % n) * m + j))
    me = bpy.data.meshes.new(nm); me.from_pydata([(a, -c, b) for a, b, c in V], [], F); [me.materials.append(mt[k]) for k in ('goma', 'llanta', 'freno', 'pinza')]
    for i, p in enumerate(me.polygons): p.material_index = 0 if i % m in range(2, 9) else 1
    o = bpy.data.objects.new(nm, me); bpy.context.scene.collection.objects.link(o); L = [o]
    for k in range(10):   # rayos dobles
        a = 2 * math.pi * (k // 2) / 5 + (.17 if k % 2 else -.17); bpy.ops.mesh.primitive_cube_add(size=1); b = bpy.context.object; b.scale = (.030, .026, .205); b.data.materials.append(mt['llanta']); b.matrix_world = __import__('mathutils').Matrix.Rotation(a, 4, 'X') @ __import__('mathutils').Matrix.Translation((.088, 0, .135)) @ __import__('mathutils').Matrix.Rotation(-.12, 4, 'Y') @ __import__('mathutils').Matrix.Diagonal((.030, .026, .215, 1)); L.append(b)
    for r, h, q, m_ in ((.060, .05, .085, 'llanta'), (.185, .030, .02, 'freno')): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=24, rotation=(0, math.pi / 2, 0), location=(q, 0, 0)); b = bpy.context.object; b.data.materials.append(mt[m_]); L.append(b)
    bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in L]; bpy.context.view_layer.objects.active = o; bpy.ops.object.join(); o.data.transform(__import__('mathutils').Matrix.Scale(1, 4)); 
    if s < 0: o.data.transform(__import__('mathutils').Matrix.Rotation(math.pi, 4, 'Z'))
    o.location = (x, -z, RR); return o
def main(d):
    from f1scene import reset, mat; from taller import caja, cil, liso, tubo
    os.makedirs(d, exist_ok=True); reset(2); textura(d); S = bpy.context.scene
    pt = mat('sc_paint', (.6, .6, .6), .25, .5); nt = pt.node_tree; b = nt.nodes['Principled BSDF']; i = nt.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(os.path.join(d, 'sc_c.png')); nt.links.new(i.outputs[0], b.inputs['Base Color']); r = nt.nodes.new('ShaderNodeTexImage'); r.image = bpy.data.images.load(os.path.join(d, 'sc_orm.png')); r.image.colorspace_settings.name = 'Non-Color'; sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(r.outputs[0], sp.inputs[0]); nt.links.new(sp.outputs[1], b.inputs['Roughness']); nt.links.new(sp.outputs[2], b.inputs['Metallic'])
    ng = liso('sc_black', (.012, .013, .015), .5); mt = dict(goma=liso('sc_tyre', (.018, .018, .019), .8), llanta=liso('sc_rim', (.10, .102, .108), .28, .9), freno=liso('sc_disc', (.22, .22, .23), .4, .9), pinza=liso('sc_cal', (.45, .02, .015), .4))
    c = a_malla(cuerpo(), 'cuerpo', pt); k = a_malla(cabina(), 'cab', pt); resta(c, k, 'UNION')
    for e in EJ:
        for x in (-1, 1): bpy.ops.mesh.primitive_cylinder_add(radius=AR, depth=.62, vertices=48, rotation=(0, math.pi / 2, 0), location=(x * .86, -e, RR + .012)); q = bpy.context.object; q.data.materials.append(ng); resta(c, q)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -2.33, .335)); q = bpy.context.object; q.scale = (.92, .30, .15); bpy.ops.object.transform_apply(scale=True); q.data.materials.append(ng); resta(c, q)
    bpy.context.view_layer.objects.active = c; m = c.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, 11000 / max(1, sum(len(p.vertices) - 2 for p in c.data.polygons))); bpy.ops.object.modifier_apply(modifier='d'); c.data.update(); poner_uv(c); bpy.ops.object.select_all(action='DESELECT'); c.select_set(True); bpy.ops.object.shade_auto_smooth(angle=.6); [bpy.ops.object.modifier_apply(modifier=m.name) for m in list(c.modifiers)]
    X = [caja((0, -2.24, .185), (1.62, .34, .028), ng, bisel=.008), caja((0, 2.20, .235), (1.55, .30, .16), ng, bisel=.02)] + [caja((s * .955, .02, .215), (.075, 1.98, .13), ng, bisel=.02) for s in (-1, 1)] + [caja((s * (.30 + q * .001), 2.33, .25), (.012, .16, .15), ng) for s in (-1, 1) for q in (0,)]
    X += [caja((0, 2.10, 1.215), (1.70, .30, .032), ng, (-.10, 0, 0), .010)] + [caja((s * .855, 2.10, 1.225), (.018, .36, .15), ng, bisel=.006) for s in (-1, 1)] + [caja((s * .46, 2.06, 1.09), (.026, .16, .26), ng, (.18, 0, 0), .006) for s in (-1, 1)]
    for s in (-1, 1): X += [caja((s * .985, -.60, .985), (.20, .11, .115), pt, bisel=.035), caja((s * .865, -.62, .935), (.16, .04, .03), ng, bisel=.008), caja((s * .33, 2.30, .33), (.11, .14, .08), mt['llanta'], bisel=.03)]
    X += [caja((0, .30, 1.330), (1.12, .24, .035), ng, bisel=.012)] + [cil((s * .42, .30, 1.31), .02, .06, ng) for s in (-1, 1)] + [tubo((0, 1.35, 1.17), (0, 1.52, 1.42), .006, ng, 6)]
    for o in X:
        if o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        l = o.data.uv_layers.new(name='UVMap'); u = ((Q['arriba'][0] + 3.9) / TOT, 1 - (Q['arriba'][1] + .12) / TOT); [setattr(q, 'uv', u) for q in l.data]
        bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); [bpy.ops.object.modifier_apply(modifier=m.name) for m in list(o.modifiers)]
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in X + [c]]; bpy.context.view_layer.objects.active = c; bpy.ops.object.join(); c.name = 'cuerpo'
    for nm, x, z in (('wheel_FL', .862, EJ[0]), ('wheel_FR', -.862, EJ[0]), ('wheel_RL', .862, EJ[1]), ('wheel_RR', -.862, EJ[1])): rueda(nm, x, z, mt)
    am = mat('sc_beacon', (.5, .16, .01), .25, emit=(1, .38, .02, .6)); 
    for q in range(6): o = caja(((q - 2.5) * .178, .30, 1.375), (.165, .20, .062), am, bisel=.014); o.name = 'luz_%d' % q
    ta = mat('sc_tail', (.4, .01, .01), .3, emit=(1, .02, .015, 1.4)); o = caja((0, 2.262, .775), (1.46, .035, .028), ta); [None]; o.name = 'tail'; he = mat('sc_head', (.9, .92, 1), .2, emit=(.92, .96, 1, 6)); H = []
    for s in (-1, 1): H += [caja((s * .640, -2.150 + 0, .572), (.30, .10, .020), he, (0, -s * .05, s * .42)), caja((s * .70, -2.105, .548), (.07, .10, .030), he, (0, 0, s * .42))]
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in H]; bpy.context.view_layer.objects.active = H[0]; bpy.ops.object.join(); H[0].name = 'head'
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.modifiers: bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; [bpy.ops.object.modifier_apply(modifier=m.name) for m in list(o.modifiers)]
    print('tris', {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'})
    bpy.ops.export_scene.gltf(filepath=os.path.join(d, 'sc_crudo.glb'), export_format='GLB', export_yup=True, export_image_format='WEBP', export_image_quality=88, export_apply=True); control(d)
def control(d, w=640, spp=12):
    from autos import luces, ajustes, piso_estudio; from f1scene import camera; from mathutils import Vector
    luces(False); bpy.ops.mesh.primitive_plane_add(size=60); from taller import epoxi; bpy.context.object.data.materials.append(epoxi((.10, .10, .105), 'piso_sc')); sc = bpy.context.scene; F = []
    for i, (p, t, l) in enumerate((((4.6, -5.2, 1.5), (0, 0, .55), 50), ((7.6, 0, 1.0), (0, 0, .62), 52), ((-3.9, 5.0, 1.7), (0, .1, .6), 50), ((0, -6.8, 1.0), (0, 0, .6), 60))):
        camera(p, t, l); ajustes(sc, w, int(w * .5), spp, False); sc.view_settings.exposure = .1; f = os.path.join(d, 'sc_%d.png' % i); sc.render.filepath = f; bpy.ops.render.render(write_still=True); F.append(Image.open(f).convert('RGB'))
    S = Image.new('RGB', (w * 2, int(w * .5) * 2)); [S.paste(f, ((i % 2) * w, (i // 2) * f.height)) for i, f in enumerate(F)]; S.save(os.path.join(d, 'sc_hoja.jpg'), quality=88)
if __name__ == '__main__': main(sys.argv[1])
