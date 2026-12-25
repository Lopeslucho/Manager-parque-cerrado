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
def escena(sc, obj, M):
    R = random.Random(7); world((.10, .16, .30), .035)
    bpy.ops.mesh.primitive_plane_add(size=160); bpy.context.object.data.materials.append(asfalto())
    bl = mat('linea', (.62, .62, .60), .45); ng = mat('muro', (.018, .019, .021), .5); gr = mat('hormigon', (.10, .10, .10), .8)
    # box pintado alrededor del auto (x izquierda, -y adelante)
    for x in (-1.75, 1.75): caja('raya', (x, 0, .0015), (.10, 7.2, .003), bl)
    caja('raya', (0, -3.6, .0015), (3.6, .10, .003), bl)
    # fila de boxes al fondo: portones con luz calida y uno frio
    for i in range(9):
        y = 9 - i * 5.2; x = -9.5; calido = i % 3 != 1
        caja('pilar', (x, y + 2.6, 2.2), (.6, .7, 4.4), ng); caja('interior', (x - 3.2, y, 1.9), (.1, 4.4, 3.6), luz('box%d' % i, (1, .80, .58) if calido else (.72, .85, 1), 1.1 if i in (3, 4) else .55))
        for k in range(3): caja('tubo', (x - 1.0 - k * .8, y, 3.75), (.10, 3.6, .05), luz('tubo', (1, .97, .92), 9))
    caja('visera', (-9.4, -10, 4.7), (1.3, 60, .9), ng); caja('franja', (-8.74, -10, 4.45), (.03, 60, .05), luz('fr', (1, .30, .06), 5))
    # muro y mas luces lejos, detras de la cola
    for i in range(26): caja('foco', (R.uniform(-22, 16), R.uniform(24, 46), R.uniform(3.5, 13)), (.35, .05, .35), luz('foco%d' % (i % 4), ((1, .93, .82), (.80, .90, 1), (1, .72, .42), (1, .22, .12))[i % 4], (60, 50, 34, 22)[i % 4]))
    caja('tribuna', (-2, 50, 4), (90, 2, 9), ng); caja('murete', (-1, 21, .55), (60, .4, 1.1), gr)
    # conos y cinta del comisario
    nj = mat('naranja', (.85, .11, .01), .45)
    for x, y in ((2.35, 2.6), (2.35, -.6 + 5.6)):
        bpy.ops.mesh.primitive_cone_add(radius1=.15, radius2=.03, depth=.62, location=(x, y, .33), vertices=32); bpy.context.object.data.materials.append(nj); caja('base', (x, y, .02), (.38, .38, .04), nj)
    # contraluz, luz principal y reflejos en la carroceria
    placa('contra', (-4.6, 6.2, 4.6), (0, .6, .5), 2.4, 1.0, 46, (1, .88, .72)); placa('contra2', (4.0, 7.5, 3.4), (0, 1, .5), 1.6, .8, 26, (.62, .78, 1))
    placa('techo', (-.4, 0, 4.4), (0, 0, 0), .5, 7.5, 9, (.92, .96, 1)); placa('llave', (5.8, -3.8, 2.8), (0, -.6, .5), 2.6, 1.0, 3.6, (1, .95, .88)); placa('filo', (4.2, 1.4, .30), (0, .2, .35), .16, 5, 5, (1, .55, .25))
