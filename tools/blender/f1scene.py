"""Paso de la malla numpy a Blender: objetos, materiales, luces y camara."""
import bpy, numpy as np, math
from mathutils import Vector

def to_bl(P):
    """marco del auto (s,l,z) -> Blender (x=l, y=-s, z)"""
    P = np.asarray(P, float)
    return np.stack([P[..., 1], -P[..., 0], P[..., 2]], -1)

def reset(threads=3):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.render.threads_mode = 'FIXED'; sc.render.threads = threads
    return sc

def merge_parts(parts, key):
    out = {}
    for p in parts: out.setdefault(key(p), []).append(p)
    return out

def mesh_obj(name, parts, mat=None, uv0='C', uv1='C1', pivot=(0, 0, 0), link=True):
    V = np.concatenate([p['V'] for p in parts]) - np.asarray(pivot, float)
    N = np.concatenate([p['N'] for p in parts])
    o = np.cumsum([0] + [len(p['V']) for p in parts])
    F = np.concatenate([p['F'] + k for p, k in zip(parts, o)])
    U0 = np.concatenate([p[uv0] for p in parts]); U1 = np.concatenate([p[uv1] for p in parts])
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(V)); me.vertices.foreach_set('co', to_bl(V).ravel())
    me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel())
    me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 3))
    for nm, U in (('UVMap', U0), ('AO', U1)):
        l = me.uv_layers.new(name=nm); l.data.foreach_set('uv', U[F.ravel()].ravel().astype(np.float32))
    me.update(calc_edges=True); me.validate(clean_customdata=False)
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    if len(me.vertices) == len(V): me.normals_split_custom_set_from_vertices([tuple(n) for n in to_bl(N)])
    ob = bpy.data.objects.new(name, me)
    if mat is not None: me.materials.append(mat)
    if link: bpy.context.scene.collection.objects.link(ob)
    return ob

def mat(name, col, rough=.4, metal=0., coat=0., emit=None, spec=.5, coatr=.03, alpha=None):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = coatr
    b.inputs['Specular IOR Level'].default_value = spec
    if emit: b.inputs['Emission Color'].default_value = (*emit[:3], 1); b.inputs['Emission Strength'].default_value = emit[3]
    if alpha is not None: b.inputs['Alpha'].default_value = alpha
    return m

def materials():
    return dict(
        livery=mat('livery', (.62, .62, .64), .32, 0, 1.0), carbon=mat('carbon', (.018, .019, .021), .38, 0, .35, coatr=.15),
        tyre=mat('tyre', (.016, .016, .017), .72, spec=.35), tyre_band=mat('tyre_band', (.85, .02, .02), .55), rim=mat('rim', (.045, .046, .05), .34, .6, .3),
        metal=mat('metal', (.55, .55, .56), .3, 1), halo=mat('halo', (.02, .021, .023), .3, 0, .8), glass=mat('glass', (.02, .025, .03), .05, 0, 1),
        visor=mat('visor', (.02, .02, .03), .06, .3, 1), helmet=mat('helmet', (.75, .75, .72), .25, 0, 1), suit=mat('suit', (.05, .06, .10), .85),
        rain_light=mat('rain_light', (.6, .02, .02), .3, 0, .5, (1, .02, .02, 1.5)), endplate_light=mat('endplate_light', (.6, .02, .02), .3, 0, .5, (1, .02, .02, 1.2)),
        glow_brake=mat('glow_brake', (.10, .05, .04), .5, 0, 0, (1, .22, .03, .0)))

def area(name, loc, target, size, power, col=(1, 1, 1), sizey=None):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = power; l.color = col; l.size = size
    if sizey: l.shape = 'RECTANGLE'; l.size_y = sizey
    o = bpy.data.objects.new(name, l); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o

def camera(loc, target, lens=50, ortho=None, shift=(0, 0)):
    sc = bpy.context.scene
    c = bpy.data.cameras.new('cam'); c.lens = lens; c.clip_end = 200
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    c.shift_x, c.shift_y = shift
    o = bpy.data.objects.new('cam', c); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = o
    return o

def world(col=(.5, .5, .52), power=.4):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = power
    return w

def car_dir(s, l, z): return (l, -s, z)
