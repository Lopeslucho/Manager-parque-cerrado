"""Portada: parque cerrado de noche, asfalto mojado, luces de boxes desenfocadas."""
import bpy, math, random, numpy as np
from f1scene import *
from autos import nodo, placa
def caja(nm, loc, dim, m, rot=0, bisel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=(0, 0, rot)); o = bpy.context.object; o.name = nm; o.scale = dim; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(m)
    if bisel: b = o.modifiers.new('b', 'BEVEL'); b.width = bisel; b.segments = 3
    return o
def luz(nm, col, f): return mat(nm, (0, 0, 0), .5, emit=(*col, f))
def asfalto():
    m = mat('mojado', (.018, .0185, .020), .5); nt = m.node_tree; b = nt.nodes['Principled BSDF']; tc = nodo(nt, 'ShaderNodeTexCoord'); g = nodo(nt, 'ShaderNodeTexNoise'); g.inputs['Scale'].default_value = 1.1; g.inputs['Detail'].default_value = 5; nt.links.new(tc.outputs['Object'], g.inputs['Vector'])
    r = nodo(nt, 'ShaderNodeMapRange'); r.inputs[1].default_value = .42; r.inputs[2].default_value = .62; r.inputs[3].default_value = .045; r.inputs[4].default_value = .34; nt.links.new(g.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Roughness'])
    v = nodo(nt, 'ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 95; nt.links.new(tc.outputs['Object'], v.inputs['Vector']); f = nodo(nt, 'ShaderNodeMapRange'); f.inputs[1].default_value = .42; f.inputs[2].default_value = .62; f.inputs[3].default_value = .05; f.inputs[4].default_value = .9; nt.links.new(g.outputs[0], f.inputs[0])
    bu = nodo(nt, 'ShaderNodeBump'); bu.inputs['Distance'].default_value = .0035; nt.links.new(f.outputs[0], bu.inputs['Strength']); nt.links.new(v.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal']); b.inputs['Specular IOR Level'].default_value = .5; return m
def cilindro(loc, r, h, m):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, vertices=40); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_auto_smooth(); return o
def interior(x, y, calido, w, R):
    """un box abierto: pared, armarios, pilas de gomas y su luz"""
    pa = mat('pared_b', (.34, .34, .35), .6); os_ = mat('mueble_b', (.035, .037, .042), .4); go = mat('goma_b', (.012, .012, .013), .6); ro = mat('rojo_b', (.42, .03, .02), .4); zo = mat('zocalo_b', (.05, .052, .058), .5)
    caja('fondo', (x - 5.2, y, 2.), (.1, 4.6, 4.), pa); caja('zocalo', (x - 5.13, y, .55), (.05, 4.6, 1.1), zo)
    for q in (-1, 1): caja('lado', (x - 2.6, y + q * 2.3, 2.), (5.2, .08, 4.), pa)
    y0 = y - 1.9
    for k in range(R.randint(2, 4)): a = R.choice((1.0, 1.0, 2.05)); caja('armario', (x - 4.75, y0 + k * .86, a / 2), (.6, .82, a), ro if R.random() < .22 else os_, bisel=.015)
    for k in range(R.randint(1, 3)): [cilindro((x - 3.6 - .2 * k, y + 1.7 - k * .8, .19 + j * .37), .355, .36, go) for j in range(R.randint(2, 4))]
    if R.random() < .7: caja('pantalla', (x - 5.05, y + R.uniform(-.8, .9), 2.35), (.05, 1.25, .7), luz('pan_b', (.35, .55, .8), .9))
    o = area('luz_box', (x - 2.4, y, 3.85), (x - 3.0, y, 0), 2.6, w, (1, .84, .64) if calido else (.76, .87, 1), sizey=3.4); o.visible_camera = False
def escena(sc, obj, M, vista='title'):
    R = random.Random(7); world((.10, .16, .30), .035)
    bpy.ops.mesh.primitive_plane_add(size=160); bpy.context.object.data.materials.append(asfalto())
    bl = mat('linea', (.62, .62, .60), .45); ng = mat('muro', (.018, .019, .021), .5); gr = mat('hormigon', (.10, .10, .10), .8)
    # box pintado alrededor del auto (x izquierda, -y adelante)
    for x in (-1.75, 1.75): caja('raya', (x, 0, .0015), (.10, 7.2, .003), bl)
    caja('raya', (0, -3.6, .0015), (3.6, .10, .003), bl)
    # fila de boxes al fondo: portones con luz calida y uno frio
    for i in range(9):
        y = 9 - i * 5.2; x = -9.5; calido = i % 3 != 1
        caja('pilar', (x, y + 2.6, 2.2), (.6, .7, 4.4), ng); interior(x, y, calido, (46 if vista == 'titulo' else 120) * R.uniform(.7, 1.15), R)
        for k in range(3): caja('tubo', (x - 1.0 - k * .8, y, 3.75), (.10, 3.6, .05), luz('tubo', (1, .97, .92), 3 if vista == 'titulo' else 9))
    caja('visera', (-9.4, -10, 4.7), (1.3, 60, .9), ng); caja('franja', (-8.74, -10, 4.45), (.03, 60, .05), luz('fr', (1, .30, .06), 1.6 if vista == 'titulo' else 5))
    # muro y mas luces lejos, detras de la cola
    for i in range(26):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.19, location=(R.uniform(-22, 16), R.uniform(24, 46), R.uniform(3.5, 13)), segments=20, ring_count=12); bpy.context.object.data.materials.append(luz('foco%d' % (i % 4), ((1, .93, .82), (.80, .90, 1), (1, .72, .42), (1, .22, .12))[i % 4], (60, 50, 34, 22)[i % 4]))
    caja('tribuna', (-2, 50, 4), (90, 2, 9), ng); caja('murete', (-1, 21, .55), (60, .4, 1.1), gr)
    # conos y cinta del comisario
    nj = mat('naranja', (.85, .11, .01), .45)
    for x, y in ((2.35, 2.6), (2.35, -.6 + 5.6)):
        bpy.ops.mesh.primitive_cone_add(radius1=.15, radius2=.03, depth=.62, location=(x, y, .33), vertices=32); bpy.context.object.data.materials.append(nj); caja('base', (x, y, .02), (.38, .38, .04), nj)
    # contraluz, luz principal y reflejos en la carroceria
    placa('contra', (-4.6, 6.2, 4.6), (0, .6, .5), 2.4, 1.0, 46, (1, .88, .72)); placa('contra2', (4.0, 7.5, 3.4), (0, 1, .5), 1.6, .8, 26, (.62, .78, 1))
    placa('techo', (-.4, 0, 4.4), (0, 0, 0), .5, 7.5, 9, (.92, .96, 1)); placa('llave', (5.8, -3.8, 2.8), (0, -.6, .5), 2.6, 1.0, 9, (1, .95, .88)); placa('filo', (4.2, 1.4, .30), (0, .2, .35), .16, 5, 5, (1, .55, .25))
