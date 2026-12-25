"""Mapas para car.glb: AO sobre UV1, relieve de juntas sobre UV0 y mascaras de librea por equipo.
   python hornear.py <salida.png> ao|normal|mascara:<equipo> [tamano]    (v hacia arriba en la imagen = 1 - v de glTF, igual que car.glb)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, librea
from PIL import Image
def ao(out, n):
    import bpy; from f1scene import reset, mat; from autos import armar, HILOS
    sc = reset(HILOS); obj, _ = armar(0); im = bpy.data.images.new('ao', n, n, alpha=False, float_buffer=False); im.colorspace_settings.name = 'Non-Color'; m = mat('horno', (1, 1, 1), 1.); nt = m.node_tree; i = nt.nodes.new('ShaderNodeTexImage'); i.image = im; nt.nodes.active = i
    bpy.ops.mesh.primitive_plane_add(size=30); g = bpy.context.object; g.data.materials.append(mat('piso_h', (1, 1, 1), 1.)); g.location.z = -.02
    bpy.ops.object.select_all(action='DESELECT')
    for o in obj.values(): o.data.materials.clear(); o.data.materials.append(m); o.data.uv_layers.active = o.data.uv_layers['AO']; o.data.uv_layers['AO'].active_render = True; o.select_set(True)
    bpy.context.view_layer.objects.active = list(obj.values())[0]; bpy.ops.object.join(); sc.cycles.samples = 96; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .9
    bpy.ops.object.bake(type='AO', margin=6, use_clear=True); im.filepath_raw = out; im.file_format = 'PNG'; im.save(); a = Image.open(out).convert('L'); a.save(out)
def main(out, que, n):
    if que == 'ao': return ao(out, n)
    if que == 'normal': Image.open(librea.mapa_normal()).resize((n, n), Image.LANCZOS).save(out); return
    t = que.split(':')[1]; P, N, no, ok, _ = librea.posmap(4096); b, c, k = librea.equipo(t, P, N, no); L = np.stack([b, c, k], -1); L[~ok] = 0; Image.fromarray((L * 255 + .5).astype(np.uint8)).resize((n, n), Image.BOX).save(out)
if __name__ == '__main__': a = sys.argv; main(a[1], a[2], int(a[3]) if len(a) > 3 else 2048)
