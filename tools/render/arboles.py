"""Hornea árboles CC0 de Poly Haven (glTF) a vistas planas: color+transparencia y normal+oclusión, 8 giros × 2 alturas.
Uso (venv con bpy): python arboles.py <carpeta con */m.gltf> <salida> <px> especie[,especie…] [vistas] [elevaciones]
Cada vista sale en <salida>/<especie>/{c,n}-<elev>-<giro>.png y las medidas en <salida>/<especie>/info.json. Después, arboles_atlas.py arma el atlas."""
import json, math, os, sys
import bpy
import numpy as np
from mathutils import Vector

SRC, OUT, PX, LIST = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4].split(',')
VIEWS = int(sys.argv[5]) if len(sys.argv) > 5 else 8
ELEV = [float(v) for v in (sys.argv[6] if len(sys.argv) > 6 else '5,48').split(',')]


def palmera():
    """Palmera de tronco alto hecha a mano: tronco con anillos y 46 hojas pinnadas."""
    import random
    R = random.Random(4); V, F, C = [], [], []
    H = 9.5
    def add(vs, fs, c):
        o = len(V); V.extend(vs); F.extend([tuple(i + o for i in f) for f in fs]); C.extend([c] * len(fs))
    seg, ring = 40, 12
    for i in range(seg + 1):
        t = i / seg; r = (.17 + .10 * (1 - t) ** 3) * (1 + .07 * (i % 2)); x = .35 * t * t
        V.extend([(x + r * math.cos(a), r * math.sin(a), H * t) for a in [2 * math.pi * k / ring for k in range(ring)]])
    for i in range(seg):
        for k in range(ring):
            F.append((i * ring + k, i * ring + (k + 1) % ring, (i + 1) * ring + (k + 1) % ring, (i + 1) * ring + k)); C.append(0)
    top = Vector((.35, 0, H))
    for n in range(54):
        az = n * 2.39996; up = 1.25 - 2.15 * (n / 54) ** 1.15; L = 2.7 + R.random() * .6
        d = Vector((math.cos(az), math.sin(az), 0)); s = Vector((-math.sin(az), math.cos(az), 0)); p = top.copy(); an = up; pts = []
        for j in range(19):
            pts.append((p.copy(), an)); p = p + (d * math.cos(an) + Vector((0, 0, 1)) * math.sin(an)) * (L / 18); an -= .085 + .03 * R.random()
        dead = n > 45
        for j in range(1, 19):
            q, a = pts[j]; t = j / 18; ln = .62 * math.sin(math.pi * min(1, .12 + t * .86)) ** .6; tn = d * math.cos(a) + Vector((0, 0, 1)) * math.sin(a); nn = d * -math.sin(a) + Vector((0, 0, 1)) * math.cos(a)
            for sg in (-1, 1):
                for h in (0, .33, .66):
                    b = q + tn * (h * L / 18); e = b + (s * sg * .82 + tn * .55 - nn * (.12 + .35 * R.random())) * ln * (.9 + .2 * R.random()); w = tn * .026
                    add([b - w, b + w, e], [(0, 1, 2)], 2 if dead else 1)
        for j in range(18):
            q, _ = pts[j]; q2, _ = pts[j + 1]; add([q - s * .02, q + s * .02, q2 + s * .012, q2 - s * .012], [(0, 1, 2, 3)], 3)
    me = bpy.data.meshes.new('palma'); me.from_pydata([tuple(v) for v in V], [], F)
    for nm, c in (('tronco', (.21, .165, .12)), ('hoja', (.085, .135, .035)), ('seca', (.24, .17, .08)), ('nervio', (.16, .19, .07))):
        m = bpy.data.materials.new(nm); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*c, 1); me.materials.append(m)
    me.polygons.foreach_set('material_index', C); ob = bpy.data.objects.new('palma', me); bpy.context.scene.collection.objects.link(ob)


# forma de cada especie propia: alto, inicio de copa, radio(t) con t 0-1 dentro de la copa, puntos de atracción, tamaño y cantidad de hojas, colores (lineal)
ESP = {
    'roble': dict(h=15., base=.20, rad=lambda t: 7.4 * math.sqrt(max(0, 1 - (2 * t - .86) ** 2 / 1.32)), n=3600, leaf=.21, per=17, blobs=(46, 1.75), col=[(.075, .115, .022), (.095, .14, .028), (.06, .095, .02), (.13, .165, .04)], bark=(.13, .105, .08), seed=1),
    'platano': dict(h=24., base=.24, rad=lambda t: 7.8 * max(0, math.sin(math.pi * (.10 + .86 * t))) ** .62, n=4200, leaf=.25, per=16, blobs=(62, 1.95), flat=.8, col=[(.085, .13, .03), (.11, .155, .038), (.07, .108, .026), (.145, .18, .05)], bark=(.24, .21, .16), seed=5),
    'alamo': dict(h=23., base=.06, rad=lambda t: 2.7 * max(0, math.sin(math.pi * (.09 + .88 * t))) ** .7, n=3000, leaf=.19, per=18, blobs=(44, 1.0), flat=1.5, tr=.3, col=[(.07, .115, .025), (.09, .14, .032), (.058, .092, .022), (.12, .16, .045)], bark=(.17, .15, .12), seed=9),
    'pinonero': dict(h=14., base=.66, rad=lambda t: 6.6 * max(0, 1 - t ** 2.4) ** .5 * (.55 + .45 * min(1, t * 6)), n=3000, leaf=.19, per=22, blobs=(40, 1.5), flat=.5, tr=.3, col=[(.045, .085, .025), (.06, .105, .03), (.036, .068, .02), (.08, .12, .036)], bark=(.17, .10, .065), seed=3, thin=.35),
    'cipres': dict(h=13., base=.03, rad=lambda t: 1.25 * max(0, math.sin(math.pi * (.13 + .84 * t))) ** .75, n=2200, leaf=.15, per=30, blobs=(46, .5), flat=1.7, tr=.17, col=[(.03, .058, .02), (.04, .072, .024), (.024, .046, .017), (.05, .08, .03)], bark=(.12, .095, .07), seed=7, thin=.4),
    'arbusto': dict(h=2.6, base=.05, rad=lambda t: 1.75 * math.sqrt(max(0, 1 - (1.55 * t - .5) ** 2)), n=800, leaf=.09, per=26, blobs=(16, .62), tr=.09, col=[(.07, .105, .028), (.09, .125, .035), (.055, .085, .022), (.12, .14, .05)], bark=(.13, .11, .08), seed=11),
}


def propio(sp):
    """colonización del espacio: las ramas crecen hacia puntos repartidos en la copa; hojas sueltas en las puntas"""
    from scipy.spatial import cKDTree
    E = ESP[sp]; R = np.random.default_rng(E['seed']); H, b = E['h'], E['base'] * E['h']; pts = []; blo = []
    # la copa es un racimo de bochas: entre bocha y bocha queda aire, como en un árbol de verdad
    nb, rb = E.get('blobs', (52, 1.75)); tries = 0
    while len(blo) < nb and tries < 6000:
        tries += 1; t = R.random(); r = E['rad'](t); a = R.random() * 6.283; q = R.random() ** .42; c = np.array([math.cos(a) * r * q * .88, math.sin(a) * r * q * .88, b + (H - b) * (t * .94 + .02)]); s0 = rb * (.7 + .6 * R.random())
        if all(np.linalg.norm(c - o) > (s0 + u) * .62 for o, u in blo): blo.append((c, s0))
    vol = np.array([u ** 2.6 for _, u in blo]); vol /= vol.sum(); K = R.choice(len(blo), E['n'], p=vol)
    for k in K:
        c, u = blo[k]; v = R.normal(size=3); v /= np.linalg.norm(v); pts.append(c + v * u * R.random() ** .4 * [1, 1, E.get('flat', .72)])
    BC = np.array([c for c, _ in blo])
    A = np.array(pts); stp = H * .018 if H > 5 else .07; kill, inf = stp * 2.1, H * .24 if H > 5 else 1.2
    P = [np.zeros(3)]; par = [-1]; dr = np.array([.02, .01, 1.]); z = 0
    while z < b * .92 + stp: dr = dr + R.normal(0, .06, 3) * [1, 1, 0]; dr /= np.linalg.norm(dr); P.append(P[-1] + dr * stp); par.append(len(P) - 2); z = P[-1][2]
    for it in range(260):
        T = cKDTree(np.array(P)); d, i = T.query(A); ok = d < inf * (2.2 if it < 25 else 1); 
        if not ok.any(): break
        acc = {}
        for k in np.nonzero(ok)[0]: v = A[k] - P[i[k]]; acc.setdefault(i[k], []).append(v / (np.linalg.norm(v) + 1e-9))
        new = []
        for j, vs in acc.items():
            v = np.mean(vs, 0); n = np.linalg.norm(v); v = v / n if n > .12 else R.normal(size=3); v = v + R.normal(0, .16, 3) + [0, 0, -.06]; v /= np.linalg.norm(v); new.append((P[j] + v * stp, j))
        c0 = len(P)
        for q, j in new: P.append(q); par.append(int(j))
        d, _ = cKDTree(np.array(P)[c0:]).query(A); A = A[d > kill]
        if len(A) < 6 or len(P) > 60000: break
    P = np.array(P); n = len(P); rad = np.zeros(n); ch = np.zeros(n, int); th = E.get('thin', 1.) * .008 * max(.4, H / 15)
    for j in range(n - 1, -1, -1):
        rad[j] = max(th, rad[j]) if ch[j] == 0 else rad[j] ** (1 / 2.35)
        if par[j] >= 0: rad[par[j]] += rad[j] ** 2.35; ch[par[j]] += 1
    tgt = E.get('tr', H * .021); rad = th + (rad - th) * (tgt / rad[0])
    V, F, C = [], [], []
    for j in range(1, n):
        i = par[j]; a, c = P[i], P[j]; ax = c - a; ln = np.linalg.norm(ax); ax = ax / ln; u = np.cross(ax, [.3, .9, .1]); u /= np.linalg.norm(u); w = np.cross(ax, u); k = 9 if rad[j] > .06 else 5 if rad[j] > .02 else 3; o = len(V); r0 = min(rad[i], rad[j] * 1.6) * (1.7 if i == 0 else 1); r1 = rad[j]
        for e in range(k): t = 6.2832 * e / k; V.append(a + (u * math.cos(t) + w * math.sin(t)) * r0); V.append(c + (u * math.cos(t) + w * math.sin(t)) * r1)
        for e in range(k): f = (e + 1) % k; F.append((o + 2 * e, o + 2 * f, o + 2 * f + 1, o + 2 * e + 1)); C.append(0)
    tips = np.nonzero(rad < th * 2.6)[0]; per, sz = E['per'], E['leaf']; TB = cKDTree(BC)
    for j in tips:
        ib = TB.query(P[j])[1]; cen = BC[ib]; shade = ((ib * 7919) % 97) / 97
        for _ in range(per):
            c = P[j] + R.normal(0, stp * .85, 3); out = c - cen; out /= np.linalg.norm(out) + 1e-6; nn = R.normal(0, .5, 3) + out * 1.15 + [0, 0, .5]; nn /= np.linalg.norm(nn); u = np.cross(nn, R.normal(size=3)); u /= np.linalg.norm(u) + 1e-9; w = np.cross(nn, u); s = sz * (.7 + .6 * R.random()); o = len(V); V.extend([c - u * s * .5, c + w * s * .3, c + u * s * .55, c - w * s * .3]); F.append((o, o + 1, o + 2, o + 3)); C.append(1 + int(min(3, abs(R.normal(0, .55) + shade * 2.6))))
    print(sp, 'ramas', n, 'hojas', len(tips) * per, flush=True); me = bpy.data.meshes.new(sp); me.from_pydata([tuple(map(float, v)) for v in V], [], F)
    for nm, c in [('corteza', E['bark'])] + [(f'hoja{i}', c) for i, c in enumerate(E['col'])]:
        m = bpy.data.materials.new(nm); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*c, 1); me.materials.append(m)
    me.polygons.foreach_set('material_index', C); ob = bpy.data.objects.new(sp, me); bpy.context.scene.collection.objects.link(ob)


def mode_mats(kind):
    """cambia la salida de cada material: 'c' color, 'n' normal en marco de cámara, 'a' oclusión"""
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        nt = m.node_tree; out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None); pr = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not out or not pr: continue
        for n in [n for n in nt.nodes if n.name.startswith('H_')]: nt.nodes.remove(n)
        def N(t, nm): n = nt.nodes.new(t); n.name = 'H_' + nm; return n
        em = N('ShaderNodeEmission', 'em'); tr = N('ShaderNodeBsdfTransparent', 'tr'); mx = N('ShaderNodeMixShader', 'mx'); al = pr.inputs['Alpha']
        if al.is_linked:
            g = N('ShaderNodeMath', 'gt'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .42; nt.links.new(al.links[0].from_socket, g.inputs[0]); nt.links.new(g.outputs[0], mx.inputs[0])
        else: mx.inputs[0].default_value = 1
        bc = pr.inputs['Base Color']
        if kind == 'c':
            if bc.is_linked: nt.links.new(bc.links[0].from_socket, em.inputs[0])
            else: em.inputs[0].default_value = bc.default_value
        elif kind == 'n':
            ge = N('ShaderNodeNewGeometry', 'ge'); vt = N('ShaderNodeVectorTransform', 'vt'); vt.vector_type = 'NORMAL'; vt.convert_from = 'WORLD'; vt.convert_to = 'CAMERA'; ma = N('ShaderNodeVectorMath', 'ma'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = (.5, .5, -.5); ma.inputs[2].default_value = (.5, .5, .5)
            nt.links.new(ge.outputs['Normal'], vt.inputs[0]); nt.links.new(vt.outputs[0], ma.inputs[0]); nt.links.new(ma.outputs[0], em.inputs[0])
        else:
            ao = N('ShaderNodeAmbientOcclusion', 'ao'); ao.samples = 6; ao.inputs['Distance'].default_value = 2.6; nt.links.new(ao.outputs['AO'], em.inputs[0])
        nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs['Surface'])


for sp in LIST:
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    if sp == 'palmera': palmera()
    elif sp in ESP: propio(sp)
    else: bpy.ops.import_scene.gltf(filepath=f'{SRC}/{sp}/m.gltf')
    obs = [o for o in sc.objects if o.type == 'MESH']; pts = []; bpy.context.view_layer.update()
    for o in obs:
        a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); a = a.reshape(-1, 3)[::7]; M = np.array(o.matrix_world); pts.append(a @ M[:3, :3].T + M[:3, 3])
    P = np.concatenate(pts); z0 = float(P[:, 2].min()); top = float(np.quantile(P[:, 2], .9999)); low = P[P[:, 2] < z0 + .06 * (top - z0)]; cx, cy = float(np.median(low[:, 0])), float(np.median(low[:, 1])); rad = float(np.quantile(np.hypot(P[:, 0] - cx, P[:, 1] - cy), .999)); H = top - z0
    half = max(H / 2 * 1.02, rad * 1.02); print(sp, 'alto', round(H, 2), 'radio', round(rad, 2), 'vertices', sum(len(o.data.vertices) for o in obs), flush=True)
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.cycles.transparent_max_bounces = 24; sc.cycles.max_bounces = 0; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.render.film_transparent = True; sc.render.use_persistent_data = True; sc.render.resolution_x = sc.render.resolution_y = PX; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '8'; sc.view_settings.view_transform = 'Raw' if 'Raw' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'; sc.cycles.pixel_filter_type = 'BOX'
    sc.world = sc.world or bpy.data.worlds.new('w')
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = half * 2; cam.data.clip_end = 1000
    os.makedirs(f'{OUT}/{sp}', exist_ok=True); json.dump({'alto': H, 'radio': rad, 'medio': half, 'elev': ELEV, 'vistas': VIEWS}, open(f'{OUT}/{sp}/info.json', 'w'))
    for kind in 'cna':
        mode_mats(kind); sc.cycles.samples = {'c': 24, 'n': 16, 'a': 12}[kind]
        for e in ELEV:
            for k in range(VIEWS):
                a = 2 * math.pi * k / VIEWS; el = math.radians(e); d = Vector((math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el))); cen = Vector((cx, cy, z0 + H / 2)); cam.location = cen + d * 200; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{OUT}/{sp}/{kind}-{int(e)}-{k}.png'; bpy.ops.render.render(write_still=True)
        print(sp, kind, 'listo', flush=True)
