"""Renders del auto: transparentes, de estudio, por capas (para tenir el equipo propio) y portada.
   Lo usa cola.py; suelto: python autos.py <salida.png> <equipo|patron:N|muletto> <side|34|title|title-m> [studio] [ancho] [muestras]"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, f1car, librea
from f1scene import *
from atlas import atlas, assign
_h = os.path.join(os.environ.get('ARTE_TMP', '/tmp/claude-0/s/446207330628/scratchpad/arte'), 'hilos')   # si existe, manda: cambia los hilos sin frenar la cola
HILOS = int(open(_h).read()) if os.path.exists(_h) else int(os.environ.get('HILOS', '2'))

def armar(lod=0, filtro=None):
    """el auto con UV de atlas; devuelve {material: objeto}. filtro(parte) -> mascara de triangulos que quedan (o None = todos)"""
    m0 = f1car.build(0); A0, A1, _, _ = atlas(m0.parts); m = m0 if lod == 0 else f1car.build(lod); assign(m.parts, A0, A1)
    if filtro:
        for p in m.parts:
            q = filtro(p)
            if q is not None: p['F'] = p['F'][q]
        m.parts = [p for p in m.parts if len(p['F'])]
    M = materials(); out = {}
    for mt, ps in merge_parts(m.parts, lambda p: p['mat']).items(): out[mt] = mesh_obj('auto_' + mt, ps, M[mt], 'uv0', 'uv1')
    afinar(M); return out, M

def nodo(nt, tipo, **kw):
    n = nt.nodes.new(tipo)
    for k, v in kw.items(): setattr(n, k, v)
    return n
def afinar(M):
    """fibra con trama, goma con grano, llanta y metales mas creibles"""
    for nm, e in (('carbon', 1.), ('halo', .6)):
        nt = M[nm].node_tree; b = nt.nodes['Principled BSDF']; tc = nodo(nt, 'ShaderNodeTexCoord'); mp = nodo(nt, 'ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (.4, .3, .785); nt.links.new(tc.outputs['Object'], mp.inputs[0])
        ck = nodo(nt, 'ShaderNodeTexChecker'); ck.inputs['Scale'].default_value = 260; nt.links.new(mp.outputs[0], ck.inputs[0]); r = nodo(nt, 'ShaderNodeMapRange'); r.inputs[3].default_value = .26; r.inputs[4].default_value = .26 + .2 * e; nt.links.new(ck.outputs['Fac'], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Roughness'])
        c = nodo(nt, 'ShaderNodeMix', data_type='RGBA'); c.inputs[6].default_value = (.016, .017, .019, 1); c.inputs[7].default_value = (.030, .032, .035, 1); nt.links.new(ck.outputs['Fac'], c.inputs[0]); nt.links.new(c.outputs[2], b.inputs['Base Color'])
    nt = M['tyre'].node_tree; b = nt.nodes['Principled BSDF']; ns = nodo(nt, 'ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 420; tc = nodo(nt, 'ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], ns.inputs['Vector']); bu = nodo(nt, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = .25; bu.inputs['Distance'].default_value = .0008; nt.links.new(ns.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])
    b.inputs['Base Color'].default_value = (.020, .020, .021, 1); b.inputs['Roughness'].default_value = .62

def imagen(nt, f, nc=False):
    i = nodo(nt, 'ShaderNodeTexImage'); i.image = bpy.data.images.load(f, check_existing=True); i.interpolation = 'Cubic'
    if nc: i.image.colorspace_settings.name = 'Non-Color'
    u = nodo(nt, 'ShaderNodeUVMap'); u.uv_map = 'UVMap'; nt.links.new(u.outputs[0], i.inputs[0]); return i
def pintar_auto(M, color, fibra=None, acab=(0, .3, 1.), nor=None):
    m = M['livery']; nt = m.node_tree; b = nt.nodes['Principled BSDF']; i = imagen(nt, color); nt.links.new(i.outputs[0], b.inputs['Base Color']); b.inputs['Metallic'].default_value = acab[0]; b.inputs['Roughness'].default_value = acab[1]; b.inputs['Coat Weight'].default_value = acab[2]; b.inputs['Coat Roughness'].default_value = .035
    if fibra:
        k = imagen(nt, fibra, True); r = nodo(nt, 'ShaderNodeMapRange'); r.inputs[3].default_value = acab[0]; r.inputs[4].default_value = 0; nt.links.new(k.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Metallic'])
    if nor:
        n = imagen(nt, nor, True); q = nodo(nt, 'ShaderNodeNormalMap'); q.uv_map = 'UVMap'; q.inputs[0].default_value = .8; nt.links.new(n.outputs[0], q.inputs[1]); nt.links.new(q.outputs[0], b.inputs['Normal']); nt.links.new(q.outputs[0], b.inputs['Coat Normal'])

def placa(nm, loc, tgt, sx, sy, fuerza, col=(1, 1, 1), camara=False):
    """panel luminoso visible en los reflejos (y no en camara)"""
    o = area(nm, loc, tgt, sx, fuerza * sx * sy * math.pi, col, sizey=sy); o.visible_camera = camara; return o

def luces(estudio):
    world((.60, .66, .74), .05 if estudio else .16)
    placa('techo', (0, 0, 4.6), (0, 0, 0), 1.0, 7.5, 11 if not estudio else 8)
    placa('techo2', (-2.3, 0, 4.0), (0, 0, .3), .45, 7.0, 14)
    placa('frente', (6.2, -2.4, 2.3), (.2, 0, .5), 3.6, 1.7, 5.0 if not estudio else 2.6, (1, .985, .96))
    placa('trasera', (-5.0, 2.6, 2.6), (0, .6, .5), 3.8, .8, 14, (.86, .92, 1))
    placa('morro', (1.4, -6.8, 1.9), (0, -1.5, .4), 2.6, 1.3, 5.0, (.95, .97, 1))
    placa('baja', (4.6, .8, .38), (0, .3, .35), .35, 5.4, 3.0)

CAM = {'side': ((0.19, 17, 1.02), (0.19, 0, .560), 105, 1120 / 276), '34': ((6.9, 4.9, 1.66), (.24, .02, .40), 56, 16 / 9),
       'title': ((5.5, 3.05, .62), (.62, .62, .72), 33, 16 / 9), 'title-m': ((6.6, 3.0, .95), (.3, .05, 1.15), 42, 1080 / 1600), 'titulo': ((.15, 13, .92), (.15, 0, .92), 40, 16 / 9)}

def ajustes(sc, w, h, spp, transp, rebotes=8):
    sc.render.resolution_x = w; sc.render.resolution_y = h; c = sc.cycles; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .012; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = rebotes; c.diffuse_bounces = 3; c.glossy_bounces = 5
    c.sample_clamp_indirect = 6; c.caustics_reflective = False; c.caustics_refractive = False; c.blur_glossy = .6; sc.render.film_transparent = transp; sc.render.threads_mode = 'FIXED'; sc.render.threads = HILOS
    sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA' if transp else 'RGB'; sc.render.use_persistent_data = False

def piso_estudio():
    bpy.ops.mesh.primitive_plane_add(size=80); g = bpy.context.object; m = mat('epoxi', (.010, .0105, .011), .22, 0, .6, coatr=.10); g.data.materials.append(m); nt = m.node_tree; b = nt.nodes['Principled BSDF']
    n = nodo(nt, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3; n.inputs['Detail'].default_value = 6; r = nodo(nt, 'ShaderNodeMapRange'); r.inputs[3].default_value = .16; r.inputs[4].default_value = .30; nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Roughness'])
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0)); w = bpy.context.object; w.scale = (60, 30, 1); return g, w

def muletto():
    """auto de pruebas: fibra a la vista con filetes claros (portada, sin equipo)"""
    f = os.path.join(librea.TMP, 'cache', 'lib_muletto_4096.png'); k = f.replace('lib_', 'fib_')
    if not os.path.exists(k):
        from PIL import Image
        P, N, no, ok, pxm = librea.posmap(4096); b, c, kk = librea.patron(2, P, N, no); im, kk = librea.pintar([b * 0 + np.maximum(c, 0), c * 0, 1 - c], dict(primary='#0E0F10', secondary='#F1F2EF', accent='#F1F2EF', text='#F1F2EF'), [l for l in librea.leyendas('Parque Cerrado', 'PC', ['Parque Cerrado', '2026', ' ', ' ']) if l[0].strip() and l[0] != '2026'], 4096); Image.fromarray(im).save(f); Image.fromarray((kk * 255).astype(np.uint8)).save(k)
    return f, k

def color_de(quien):
    if quien == 'muletto': return (*muletto(), (0, .42, .5))
    if quien in ('negro', 'resina'):
        from PIL import Image
        f = os.path.join(librea.TMP, 'cache', quien + '.png'); Image.new('RGB', (64, 64), dict(negro=(0, 0, 0), resina=(176, 180, 182))[quien]).save(f); return f, None, dict(negro=(0, .30, 1.), resina=(0, .42, .25))[quien]
    if quien.startswith('patron:'):   # mascara: canal R = primario, G = secundario, B = acento
        from PIL import Image
        i = int(quien[7:]); f = os.path.join(librea.TMP, 'cache', 'mas_%d_4096.png' % i)
        if not os.path.exists(f):
            P, N, no, ok, _ = librea.posmap(4096); b, c, k = librea.patron(i, P, N, no); L = np.stack([(1 - b) * (1 - c), b * (1 - c), c], -1) * (1 - k[..., None]); Image.fromarray((librea.srgb(L) * 255 + .5).astype(np.uint8)).save(f)
        return f, None, (0, .30, 1.)
    return (*librea.textura(quien), librea.ACABADO.get(quien, (0, .3, 1.)))

def render(out, quien, vista, estudio=False, w=None, spp=160, capa=False):
    sc = reset(HILOS); obj, M = armar(0); f, k, ac = color_de(quien); pintar_auto(M, f, k, ac, librea.mapa_normal()); loc, tgt, lens, rel = CAM[vista]
    if vista.startswith('tit'): import portada; portada.escena(sc, obj, M, vista)
    else:
        luces(estudio)
        if estudio: piso_estudio()
        else: bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.is_shadow_catcher = True
    cam = camera(car_dir(*loc), car_dir(*tgt), lens, shift=(0, .115) if vista == 'titulo' else (0, 0))
    if vista == 'titulo':   # solo el lugar: el auto en 3D va encima, en la interfaz
        for o in obj.values(): o.hide_render = True
    if vista.startswith('tit'): cam.data.dof.use_dof = True; cam.data.dof.focus_distance = 12.5 if vista == 'titulo' else 4.6; cam.data.dof.aperture_fstop = .25 if vista == 'titulo' else 1.4
    w = w or {'side': 1680, '34': 1760, 'title': 2400, 'title-m': 1080, 'titulo': 2400}[vista]; ajustes(sc, w, int(round(w / rel)), spp, not (estudio or vista.startswith('tit')))
    sc.view_settings.exposure = .1
    if capa: sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = -1   # lineal a la mitad: la mezcla y el revelado los hace la interfaz
    sc.render.filepath = out; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    a = sys.argv; st = 'studio' in a; r = [x for x in a[4:] if x not in ('studio', 'capa')]; render(a[1], a[2], a[3], st, int(r[0]) if r else None, int(r[1]) if len(r) > 1 else 160, 'capa' in a)
