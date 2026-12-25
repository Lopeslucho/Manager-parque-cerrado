"""Piezas comunes para armar ambientes: materiales, cajas con bisel, muebles, pantallas, objetos CC0."""
import bpy, os, math, random, numpy as np
from mathutils import Vector, Matrix
from f1scene import mat, area, reset, world
from autos import nodo, placa, armar, pintar_auto, color_de, ajustes, HILOS
import librea
TMP = librea.TMP; PH = os.path.join(TMP, 'ph'); rad = math.radians
# ---------------- materiales
def liso(nm, col, r=.5, met=0., coat=0., **k): return mat(nm, col, r, met, coat, **k)
def luz(nm, col, f): return mat(nm, (0, 0, 0), .5, emit=(*col, f))
def tex(a, esc=1., tinte=None, rug=None, rel=1., rot=0., nm=None, coat=0.):
    """textura CC0 proyectada en caja; esc = metros que cubre una repeticion"""
    nm = nm or 'tx_%s_%s_%s' % (a, esc, tinte); m = bpy.data.materials.get(nm)
    if m: return m
    m = mat(nm, (.5, .5, .5), .5, coat=coat, coatr=.12); nt = m.node_tree; b = nt.nodes['Principled BSDF']; g = nodo(nt, 'ShaderNodeNewGeometry'); mp = nodo(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / esc,) * 3; mp.inputs['Rotation'].default_value = (0, 0, rot); nt.links.new(g.outputs['Position'], mp.inputs[0])
    def im(c, nc):
        i = nodo(nt, 'ShaderNodeTexImage', projection='BOX'); i.projection_blend = .1; i.image = bpy.data.images.load(os.path.join(PH, 'tex', a, c + '.jpg'), check_existing=True); nt.links.new(mp.outputs[0], i.inputs[0])
        if nc: i.image.colorspace_settings.name = 'Non-Color'
        return i
    c = im('c', False); s = c.outputs[0]
    if tinte:
        h = nodo(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); h.inputs[0].default_value = 1; h.inputs[7].default_value = (*tinte, 1); nt.links.new(s, h.inputs[6]); s = h.outputs[2]
    nt.links.new(s, b.inputs['Base Color']); r = im('r', True)
    if rug: q = nodo(nt, 'ShaderNodeMapRange'); q.inputs[3].default_value, q.inputs[4].default_value = rug; nt.links.new(r.outputs[0], q.inputs[0]); nt.links.new(q.outputs[0], b.inputs['Roughness'])
    else: nt.links.new(r.outputs[0], b.inputs['Roughness'])
    n = im('n', True); bw = nodo(nt, 'ShaderNodeRGBToBW'); nt.links.new(c.outputs[0], bw.inputs[0]); bu = nodo(nt, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = .25 * rel; bu.inputs['Distance'].default_value = .004; nt.links.new(bw.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal']); return m
def epoxi(col=(.36, .37, .38), nm='epoxi_c', r=(.10, .26)):
    """piso industrial pintado: brillo desparejo y manchas muy leves"""
    m = bpy.data.materials.get(nm)
    if m: return m
    m = mat(nm, col, .2, 0, .25, coatr=.08); nt = m.node_tree; b = nt.nodes['Principled BSDF']; g = nodo(nt, 'ShaderNodeNewGeometry'); n = nodo(nt, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .9; n.inputs['Detail'].default_value = 8; n.inputs['Roughness'].default_value = .65; nt.links.new(g.outputs['Position'], n.inputs['Vector']); q = nodo(nt, 'ShaderNodeMapRange'); q.inputs[1].default_value = .35; q.inputs[2].default_value = .65; q.inputs[3].default_value, q.inputs[4].default_value = r; nt.links.new(n.outputs[0], q.inputs[0]); nt.links.new(q.outputs[0], b.inputs['Roughness'])
    c = nodo(nt, 'ShaderNodeMix', data_type='RGBA'); c.inputs[6].default_value = (*[v * .86 for v in col], 1); c.inputs[7].default_value = (*[v * 1.06 for v in col], 1); nt.links.new(n.outputs[0], c.inputs[0]); nt.links.new(c.outputs[2], b.inputs['Base Color']); return m
def vidrio(nm='vidrio', tinte=(.93, .97, .96)):
    """vidrio fino que deja pasar la luz sin ruido"""
    m = bpy.data.materials.get(nm)
    if m: return m
    m = bpy.data.materials.new(nm); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nodo(nt, 'ShaderNodeOutputMaterial'); t = nodo(nt, 'ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (*tinte, 1); g = nodo(nt, 'ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .01; lw = nodo(nt, 'ShaderNodeLayerWeight'); lw.inputs[0].default_value = .5; pw = nodo(nt, 'ShaderNodeMath', operation='POWER'); pw.inputs[1].default_value = 5; nt.links.new(lw.outputs['Facing'], pw.inputs[0]); f = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); f.inputs[1].default_value = .85; f.inputs[2].default_value = .035; nt.links.new(pw.outputs[0], f.inputs[0]); x = nodo(nt, 'ShaderNodeMixShader')
    nt.links.new(f.outputs[0], x.inputs[0]); nt.links.new(t.outputs[0], x.inputs[1]); nt.links.new(g.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], o.inputs[0]); return m
# ---------------- formas
def _fin(o, nm, m, bisel=0, liso_=False):
    o.name = nm; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if bisel: b = o.modifiers.new('b', 'BEVEL'); b.width = bisel; b.segments = 3; b.limit_method = 'ANGLE'
    if liso_: bpy.ops.object.shade_auto_smooth(angle=rad(35))
    return o
def caja(loc, dim, m, rot=(0, 0, 0), bisel=0, nm='caja'):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot if isinstance(rot, tuple) else (0, 0, rot)); o = bpy.context.object; o.scale = dim; return _fin(o, nm, m, bisel)
def cil(loc, r, h, m, rot=(0, 0, 0), v=40, r2=None, bisel=0, nm='cil'):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=v, location=loc, rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=h, vertices=v, location=loc, rotation=rot)
    return _fin(bpy.context.object, nm, m, bisel, True)
def esf(loc, r, m, esc=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=48, ring_count=24); o = bpy.context.object; o.scale = esc; return _fin(o, 'esf', m, 0, True)
def tubo(a, b, r, m, v=16):
    a, b = Vector(a), Vector(b); d = b - a; return cil((a + b) / 2, r, d.length, m, tuple(d.to_track_quat('Z', 'Y').to_euler()), v)
def curva(pts, r, m, cerrada=False, nm='curva'):
    c = bpy.data.curves.new(nm, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1); s.use_cyclic_u = cerrada
    for p, q in zip(s.bezier_points, pts): p.co = q; p.handle_left_type = p.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(nm, c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); return o
def malla(V, F, m, nm='malla', suave=True, uv=None):
    me = bpy.data.meshes.new(nm); me.from_pydata([tuple(v) for v in V], [], F); me.materials.append(m); o = bpy.data.objects.new(nm, me); bpy.context.scene.collection.objects.link(o)
    if uv is not None:
        l = me.uv_layers.new(name='UVMap')
        for p in me.polygons:
            for li, vi in zip(p.loop_indices, p.vertices): l.data[li].uv = uv[vi]
    if suave: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o
def revol(perfil, m, loc=(0, 0, 0), n=96):
    """solido de revolucion: perfil [(r, z)]"""
    V = []; F = []; k = len(perfil)
    for i in range(n):
        a = 2 * math.pi * i / n
        V += [(loc[0] + r * math.cos(a), loc[1] + r * math.sin(a), loc[2] + z) for r, z in perfil]
    for i in range(n):
        for j in range(k - 1): F.append((i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + j + 1, i * k + j + 1))
    return malla(V, F, m, 'revol')
def grupo(objs, loc=(0, 0, 0), rot=0, esc=1.):
    """mueve en bloque lo recien creado"""
    M = Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Scale(esc, 4)
    bpy.context.view_layer.update()
    for o in objs:
        if o.parent is None: o.matrix_world = M @ o.matrix_world
    return objs
def nuevos(f, *a, **k):
    antes = set(bpy.data.objects); f(*a, **k); return [o for o in bpy.data.objects if o not in antes]
def copiar(objs, loc, rot=0):
    """copia instanciada (comparte malla) respecto del origen"""
    M = Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, 'Z'); r = {}; bpy.context.view_layer.update()
    for o in objs:
        c = o.copy(); bpy.context.scene.collection.objects.link(c); r[o] = c
    for o, c in r.items():
        if o.parent in r: c.parent = r[o.parent]; c.matrix_parent_inverse = o.matrix_parent_inverse
        else: c.matrix_world = M @ o.matrix_world
    return list(r.values())
def objeto(a, loc=(0, 0, 0), rot=0, esc=1., tinte=None):
    """objeto CC0 de Poly Haven apoyado en su origen"""
    f = os.path.join(PH, 'mod', a, a + '.gltf')
    n = nuevos(bpy.ops.import_scene.gltf, filepath=f); return grupo(n, loc, rot, esc)
def texto(t, loc, alto, m, rot=(rad(90), 0, 0), prof=.004, peso='normal', alin='CENTER'):
    c = bpy.data.curves.new('txt', 'FONT'); c.body = t; c.size = alto; c.extrude = prof; c.align_x = alin; c.align_y = 'CENTER'; c.font = bpy.data.fonts.load(fuente_ttf(), check_existing=True); o = bpy.data.objects.new('txt', c); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; c.materials.append(m); return o
def fuente_ttf():
    f = os.path.join(TMP, 'cache', 'archivo-exp.ttf')
    if not os.path.exists(f):
        from fontTools.ttLib import TTFont; from fontTools.varLib.instancer import instantiateVariableFont
        instantiateVariableFont(TTFont(os.path.join(TMP, 'cache', 'archivo-normal.ttf')), dict(wght=780, wdth=125)).save(f)
    return f
# ---------------- pantallas con contenido creible
def pantalla_img(tipo, sem=0, w=960, h=540):
    from PIL import Image, ImageDraw
    f = os.path.join(TMP, 'cache', 'pan_%s_%d_%d.png' % (tipo, sem, w)); R = random.Random(sem * 97 + len(tipo))
    if os.path.exists(f): return f
    if tipo == 'via':
        import subprocess, sys
        subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pistaviva.py'), f, str(sem), str(w), str(h), '64'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); return f
    im = Image.new('RGB', (w, h), (8, 10, 12)); d = ImageDraw.Draw(im); F = lambda p, g=600, a=100: librea.fuente(p, g, a); G = (52, 58, 62); T = (220, 224, 222); T2 = (120, 128, 132); C = [(230, 232, 228), (74, 168, 255), (255, 209, 46), (56, 210, 122), (255, 90, 60)]
    def traza(x0, y0, x1, y1, col, n=260, tipo_='vel', g=2):
        p = R.uniform(0, 9); v = .7; q = []
        for i in range(n):
            u = i / n; s = .5 + .32 * math.sin(u * 23 + p) + .16 * math.sin(u * 51 + p * 2)
            if tipo_ == 'esc': s = 1. if s > .45 else max(0, s * .6)
            v += (s - v) * .22; q.append((x0 + (x1 - x0) * u, y1 - (y1 - y0) * min(1, max(0, v))))
        d.line(q, fill=col, width=g, joint='curve')
    if tipo == 'telemetria':
        d.rectangle((0, 0, w, 30), fill=(20, 24, 27)); d.text((12, 6), 'STINT 2  V%d' % R.randint(8, 48), font=F(17), fill=T); d.text((w - 150, 6), '1:%02d.%03d' % (R.randint(17, 33), R.randint(0, 999)), font=F(17), fill=C[3]); y = 40; hs = [170, 100, 80, 110]
        for k, a in enumerate(hs):
            a = a * h // 540
            for j in range(9): d.line((60 + j * (w - 70) / 8, y, 60 + j * (w - 70) / 8, y + a), fill=(24, 28, 31))
            for j in range(4): d.line((60, y + j * a / 3, w - 10, y + j * a / 3), fill=(24, 28, 31))
            traza(60, y + 4, w - 10, y + a - 4, T, tipo_='vel' if k in (0, 3) else 'esc'); traza(60, y + 4, w - 10, y + a - 4, C[1 + k % 3], tipo_='vel' if k in (0, 3) else 'esc'); d.text((8, y + a / 2 - 8), ('km/h', 'acel', 'fren', 'dif')[k], font=F(15), fill=T2); y += a + 14
    elif tipo == 'tiempos':
        cod = ['NOR', 'VER', 'LEC', 'RUS', 'PIA', 'HAM', 'ANT', 'ALO', 'SAI', 'GAS', 'HUL', 'ALB', 'LAW', 'OCO', 'BEA', 'STR', 'COL', 'BOR', 'PER', 'BOT', 'HAD', 'LIN']; R.shuffle(cod); n = 20; a = (h - 34) / n; d.rectangle((0, 0, w, 30), fill=(20, 24, 27)); d.text((12, 6), 'VUELTA %d / 57' % R.randint(6, 50), font=F(17), fill=T); g = 0.
        for i in range(n):
            y = 34 + i * a; d.rectangle((0, y, w, y + a - 1), fill=(14, 17, 19) if i % 2 else (10, 12, 14)); f_ = F(int(a * .74), 640, 88); d.text((10, y), str(i + 1), font=f_, fill=T2); d.rectangle((w * .06, y + 3, w * .068, y + a - 4), fill=C[(i * 3) % 5]); d.text((w * .085, y), cod[i], font=f_, fill=T); g += R.uniform(.3, 4.2)
            for j, v in enumerate(('+%.3f' % g if i else 'LIDER', '1:%02d.%03d' % (R.randint(19, 21), R.randint(0, 999)), '%.1f' % R.uniform(24, 29), '%.1f' % R.uniform(33, 38), '%.1f' % R.uniform(18, 22), str(R.randint(1, 28)))): d.text((w * (.20 + .135 * j), y), v, font=f_, fill=T if j != 1 else ((184, 107, 255) if i == 4 else (56, 210, 122) if R.random() < .2 else (225, 205, 110)))
    elif tipo == 'pista':
        P = [(w * .5 + math.cos(t) * w * (.30 + .07 * math.sin(3 * t + sem) + .05 * math.cos(5 * t)), h * .52 + math.sin(t) * h * (.34 + .08 * math.cos(2 * t + sem) + .05 * math.sin(7 * t))) for t in np.linspace(0, 2 * math.pi, 240)]; d.line(P + [P[0]], fill=(80, 88, 93), width=11, joint='curve'); d.line(P + [P[0]], fill=(200, 204, 202), width=5, joint='curve')
        for i in range(20): x, y = P[(i * 11 + R.randint(0, 5)) % 240]; d.ellipse((x - 9, y - 9, x + 9, y + 9), fill=C[i % 5], outline=(8, 10, 12), width=2)
        d.text((16, 12), 'SECTOR 2  25,8 °C', font=F(18), fill=T2)
    elif tipo == 'cfd':
        a = np.zeros((h, w, 3), np.float32); X, Y = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h)); v = .55 + .4 * np.exp(-((Y - .62 - .05 * np.sin(X * 7)) / .16) ** 2) * np.sin(X * 6 + 1) + .22 * np.sin((Y * 34 + 2.2 * np.sin(X * 9))) * np.exp(-((Y - .55) / .3) ** 2) * X; v = np.clip(v, 0, 1); a[..., 0] = np.clip(1.6 * v - .6, 0, 1); a[..., 1] = np.clip(1.2 - np.abs(v - .55) * 2.6, 0, 1); a[..., 2] = np.clip(1.25 - 1.8 * v, 0, 1); im = Image.fromarray((a * 190 + 8).astype(np.uint8)); d = ImageDraw.Draw(im); d.rectangle((w - 34, 40, w - 18, h - 40), outline=T)
    elif tipo == 'barras':
        d.text((14, 10), ('Ritmo por stint', 'Degradación', 'Gasto por área', 'Puntos por carrera')[sem % 4], font=F(26), fill=T)
        for i in range(12): b = R.uniform(.25, .95) * (h - 130); x = 40 + i * (w - 80) / 12; d.rectangle((x, h - 40 - b, x + (w - 80) / 12 - 14, h - 40), fill=C[1] if i % 4 == 2 else (110, 118, 122))
        d.line((36, h - 40, w - 36, h - 40), fill=G, width=2)
    elif tipo == 'cad':
        import glob
        d.rectangle((0, 0, w, 26), fill=(30, 34, 37)); d.rectangle((0, 26, 150, h), fill=(20, 23, 25))
        for i in range(16): d.rectangle((14 + (i % 3) * 8, 42 + i * 26, 60 + R.randint(20, 70), 48 + i * 26), fill=(70, 77, 81))
        for i in range(26): y = 90 + i * 14; d.line([(170 + t * 26, y + 60 * math.sin(t * .22 + i * .05) * (1 - i / 30)) for t in range(30)], fill=(90, 130, 160) if i % 5 else (190, 200, 205), width=1)
    im.save(f); return f
def mat_pantalla(tipo, sem=0, f=1.6, w=960, h=540):
    nm = 'pan_%s_%d_%d' % (tipo, sem, w); m = bpy.data.materials.get(nm)
    if m: return m
    m = mat(nm, (.004, .004, .005), .16); nt = m.node_tree; b = nt.nodes['Principled BSDF']; i = nodo(nt, 'ShaderNodeTexImage'); i.image = bpy.data.images.load(pantalla_img(tipo, sem, w, h), check_existing=True); nt.links.new(i.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = f; return m
def monitor(loc, w=.62, tipo='telemetria', sem=0, rot=0, inc=0., f=1.6, pie=True, marco=None, alto=None):
    """loc = centro de la pantalla, mira hacia -Y (girar con rot)"""
    h = alto or w * 9 / 16; neg = marco or liso('plastico_neg', (.012, .012, .013), .42); O = []
    def arma():
        caja((0, .017, 0), (w + .018, .026, h + .018), neg, bisel=.004); caja((0, .036, -h * .1), (w * .45, .03, h * .4), neg, bisel=.01); V = [(-w / 2, .0035, -h / 2), (w / 2, .0035, -h / 2), (w / 2, .0035, h / 2), (-w / 2, .0035, h / 2)]; malla(V, [(0, 1, 2, 3)], mat_pantalla(tipo, sem, f), 'pant', False, [(0, 0), (1, 0), (1, 1), (0, 1)])
    O = nuevos(arma)
    for o in O: o.matrix_world = Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Rotation(inc, 4, 'X') @ Matrix.Translation(o.location) @ o.rotation_euler.to_matrix().to_4x4()
    if pie: d = Vector((0, .07, 0)); d.rotate(Matrix.Rotation(rot, 3, 'Z')); z0 = loc[2] - h / 2 - .10; cil((loc[0] + d.x, loc[1] + d.y, (z0 + loc[2]) / 2), .016, loc[2] - z0, neg); caja((loc[0] + d.x, loc[1] + d.y, z0 + .006), (.24, .18, .012), neg, rot, .003)
    return O
# ---------------- muebles propios
def silla(m=None, brazos=True):
    """silla de oficina de malla, mira a -Y, en el origen"""
    t = m or liso('malla_neg', (.016, .017, .018), .8); a = liso('alu', (.32, .33, .34), .32, 1.); n = liso('plastico_neg', (.012, .012, .013), .42)
    for i in range(5):
        g = 2 * math.pi * i / 5 + .3; e = (.31 * math.cos(g), .31 * math.sin(g), .075); tubo((0, 0, .11), e, .017, a); cil((e[0], e[1], .032), .032, .045, n, (rad(90), 0, g), 20)
    cil((0, 0, .26), .024, .32, a); caja((0, 0, .425), (.24, .26, .035), n, bisel=.01); s = caja((0, 0, .475), (.50, .49, .07), t, bisel=.032)
    b = caja((0, .275, .83), (.46, .045, .62), t, (rad(-9), 0, 0), .022); tubo((0, .19, .43), (0, .30, .62), .02, a); curva([(-.23, .26, .55), (-.245, .30, .85), (-.20, .33, 1.13), (0, .345, 1.155), (.20, .33, 1.13), (.245, .30, .85), (.23, .26, .55)], .013, n)
    if brazos:
        for x in (-.29, .29): tubo((x * .9, .06, .43), (x, .06, .665), .013, n); caja((x, .0, .675), (.075, .27, .028), n, bisel=.012)
def mesa(l, p, h=.74, tapa=None, pata=None, esp=.032):
    tapa = tapa or liso('melamina', (.62, .62, .60), .4); pata = pata or liso('pata_neg', (.02, .021, .022), .4, .5); caja((0, 0, h - esp / 2), (l, p, esp), tapa, bisel=.004)
    for x in (-l / 2 + .12, l / 2 - .12):
        for y in (-p / 2 + .08, p / 2 - .08): caja((x, y, (h - esp) / 2), (.05, .05, h - esp), pata, bisel=.004)
        caja((x, 0, h - esp - .03), (.05, p - .16, .05), pata)
def teclado(loc, rot=0):
    n = liso('tecl', (.02, .021, .022), .5); k = liso('tecla', (.045, .047, .049), .6)
    def a():
        caja((0, 0, .008), (.43, .13, .014), n, bisel=.004)
        for j in range(5): caja((0, -.048 + j * .024, .018), (.41, .019, .007), k, bisel=.002)
        caja((.30, 0, .014), (.062, .105, .026), n, bisel=.012)
    grupo(nuevos(a), loc, rot)
def auricular(loc, rot=0):
    n = liso('auri', (.014, .014, .015), .4); g = liso('auri2', (.10, .10, .11), .7)
    def a():
        curva([(-.085, 0, .035), (-.08, 0, .12), (0, 0, .175), (.08, 0, .12), (.085, 0, .035)], .009, n)
        for s in (-1, 1): cil((s * .088, 0, .04), .043, .04, n, (0, rad(90), 0), bisel=.01); cil((s * .066, 0, .04), .038, .018, g, (0, rad(90), 0))
        curva([(-.095, -.02, .02), (-.075, -.10, -.0), (-.02, -.125, .005)], .003, n)
    grupo(nuevos(a), loc, rot)
def bloque(cajas, nm='bloque'):
    """muchas cajas en una sola malla (rapido): [(centro, medidas, material)]"""
    M = []; V = []; F = []; I = []
    for c, d, m in cajas:
        if m not in M: M.append(m)
        o = len(V); V += [(c[0] + sx * d[0] / 2, c[1] + sy * d[1] / 2, c[2] + sz * d[2] / 2) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]; F += [tuple(o + i for i in q) for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))]; I += [M.index(m)] * 6
    me = bpy.data.meshes.new(nm); me.from_pydata(V, [], F); [me.materials.append(m) for m in M]; me.polygons.foreach_set('material_index', I); o = bpy.data.objects.new(nm, me); bpy.context.scene.collection.objects.link(o); return o
def rack(alto=2.1, sem=0, leds=True):
    """gabinete de servidores mirando a -Y, en una sola malla"""
    R = random.Random(sem); n = liso('rack', (.016, .017, .019), .42, .4); q = liso('rack2', (.045, .047, .05), .45, .6); B = [((0, .5, alto / 2), (.60, 1.0, alto), n)]
    for i in range(int((alto - .2) / .09)):
        z = .12 + i * .09; B.append(((0, -.004, z + .04), (.50, .012, .078), q))
        if leds: B += [((-.20 + k * .022, -.0125, z + .058), (.008, .004, .006), luz('led%d' % (k % 3), ((.2, 1, .45), (.25, .6, 1), (1, .55, .1))[k % 3], 20)) for k in range(R.randint(1, 5))]
        B += [((.02 + k * .028, -.0105, z + .035), (.016, .003, .045), n) for k in range(8)]
    return bloque(B, 'rack')
def extintor(loc): objeto('korean_fire_extinguisher_01', loc)
def tubos_techo(x0, x1, y0, y1, z, nx, ny, f=6., col=(1, .97, .93), ancho=.12, largo=1.5, cuelga=0):
    m = luz('tubo%.1f' % f, col, f); c = liso('carc', (.05, .05, .055), .5, .6)
    for i in range(nx):
        for j in range(ny):
            x = x0 + (x1 - x0) * (i + .5) / nx; y = y0 + (y1 - y0) * (j + .5) / ny; caja((x, y, z), (ancho, largo, .02), m); caja((x, y, z + .035), (ancho + .03, largo + .04, .05), c)
            if cuelga:
                for s in (-.4, .4): tubo((x, y + s * largo, z + .05), (x, y + s * largo, z + cuelga), .003, c, 6)
def casco(loc, rot=0, col=((.8, .8, .78), (.02, .02, .02), (.7, .05, .03)), esc=1.):
    """casco simple para apoyar en repisas"""
    a = liso('cas%s' % (col[0],), col[0], .25, 0, 1.); v = liso('visor_c', (.012, .013, .016), .06, .3, 1.)
    def f():
        esf((0, 0, .135), .135, a, (.92, 1.06, 1.0)); esf((0, -.012, .150), .131, v, (.93, 1.05, .52)); caja((0, .10, .05), (.20, .10, .1), a, bisel=.03); cil((0, -.02, .02), .115, .05, liso('goma_c', (.02, .02, .02), .8))
    grupo(nuevos(f), loc, rot, esc)
def cielo(hdr, f=1., rot=0, camara=True):
    w = bpy.data.worlds.new('cielo'); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; b = nt.nodes['Background']; e = nodo(nt, 'ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(os.path.join(PH, 'hdr', hdr + '.hdr')); mp = nodo(nt, 'ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, rot); tc = nodo(nt, 'ShaderNodeTexCoord'); nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], b.inputs[0]); b.inputs[1].default_value = f; return w
def camara(loc, tgt, lente=28, foco=None, f=2.8, shift=(0, 0)):
    c = bpy.data.cameras.new('cam'); c.lens = lente; c.clip_end = 400; c.clip_start = .02; c.shift_x, c.shift_y = shift; o = bpy.data.objects.new('cam', c); s = bpy.context.scene; s.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); s.camera = o
    if foco: c.dof.use_dof = True; c.dof.focus_distance = foco; c.dof.aperture_fstop = f
    return o
def auto_en(loc, rot=0, equipo='muletto', filtro=None, nor=True, esc=1.):
    """el auto del juego dentro de una escena. rot: 0 = trompa a -Y"""
    obj, M = armar(0, filtro); f, k, a = color_de(equipo); pintar_auto(M, f, k, a, librea.mapa_normal() if nor else None); return grupo(list(obj.values()), loc, rot, esc), M
