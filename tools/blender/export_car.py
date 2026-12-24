"""Vuelca el auto (3 LOD) a binario + manifiesto; pack.mjs lo convierte en car.glb.
   python export_car.py <carpeta temporal>"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, f1car, collections
from f1car import *
from atlas import atlas, assign

def to_gl(P):   # (s,l,z) -> glTF x = izquierda, y = arriba, z = adelante
    return np.stack([P[..., 1], P[..., 2], P[..., 0]], -1)

def weld(V, N, U0, U1, F):
    K = np.concatenate([np.round(V / 2e-5), np.round(N * 400), np.round(U0 * 32768), np.round(U1 * 16384)], 1).astype(np.int64)
    _, ix, inv = np.unique(K, axis=0, return_index=True, return_inverse=True)
    F = inv.ravel()[F]
    ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])
    return V[ix], N[ix], U0[ix], U1[ix], F[ok]

def points():
    z = ZO; tip = lambda P: [round(float(v), 4) for v in to_gl(np.array(P, float))]
    return dict(escape=tip([-2.095, 0, .478 + z]), patin=dict(delante=tip([1.27, 0, -.010 + z]), detras=tip([-1.35, 0, -.010 + z])),
                tcam=tip([-.255, 0, .998 + z]), ojos=tip([.155, 0, .712 + z]), alturaPiso=round(z, 4),
                rwPuntas=[tip([-2.44, y, .882 + z]) for y in (.566, -.566)], fwPuntas=[tip([2.13, y, .20 + z]) for y in (.690, -.690)],
                fwFondoPuntas=[tip([2.12, y, .11 + z]) for y in (.898, -.898)], frenos={k: tip([s, y, r]) for k, s, y, r in (('FL', XF, YF, RF), ('FR', XF, -YF, RF), ('RL', XR, YR, RR), ('RR', XR, -YR, RR))},
                camber=dict(del_=CAMF, tras=CAMR), batalla=XF - XR, radio=dict(del_=RF, tras=RR), ancho=1.9)

CAMF, CAMR = 2.6, 1.2
STRAIGHT = dict(fw_flap=-17.0, rw_flap=-21.0)

def main(out):
    os.makedirs(out, exist_ok=True)
    lods = [f1car.build(l) for l in range(3)]
    A0, A1, s0, s1 = atlas(lods[0].parts)
    print('px/m UV0 %.0f UV1 %.0f' % (s0, s1))
    json.dump(dict(uv0=A0, uv1=A1), open(os.path.join(out, 'atlas.json'), 'w'))
    piv = f1car.pivots(); blob = open(os.path.join(out, 'car.bin'), 'wb'); off = 0; man = dict(lods=[], points=points(), camber=[CAMF, CAMR], steerTilt=STILT, straight=STRAIGHT)
    def put(a, t):
        nonlocal off
        b = np.ascontiguousarray(a, t).tobytes(); blob.write(b); r = [off, a.size]; off += len(b); return r
    for l, m in enumerate(lods):
        # cartas que en LOD bajos cambian de tamano: se recortan a la caja del LOD0
        for p in m.parts:
            if p['chart1'] not in A1: raise SystemExit('carta sin lugar: ' + p['chart1'])
        assign(m.parts, A0, A1)
        g = collections.OrderedDict()
        for p in m.parts: g.setdefault((p['node'], p['mat']), []).append(p)
        prims = []
        for (n, mt), ps in g.items():
            o = np.cumsum([0] + [len(p['V']) for p in ps])
            V = np.concatenate([p['V'] for p in ps]); N = np.concatenate([p['N'] for p in ps]); U0 = np.concatenate([p['uv0'] for p in ps]); U1 = np.concatenate([p['uv1'] for p in ps])
            F = np.concatenate([p['F'] + k for p, k in zip(ps, o)])
            V, N, U0, U1, F = weld(V, N, U0, U1, F)
            c = np.array(piv[n][1])
            U0 = np.stack([U0[:, 0], 1 - U0[:, 1]], 1); U1 = np.stack([U1[:, 0], 1 - U1[:, 1]], 1)   # glTF: v hacia abajo
            prims.append(dict(node=n, mat=mt, tris=len(F), pos=put(to_gl(V - c), 'f4'), nor=put(to_gl(N), 'f4'), uv0=put(U0, 'f4'), uv1=put(U1, 'f4'), idx=put(F, 'u4')))
        nodes = {k: dict(parent=v[0], pos=[float(x) for x in to_gl(np.array(v[1], float))]) for k, v in piv.items()}
        man['lods'].append(dict(prims=prims, nodes=nodes))
        c = collections.Counter()
        for p in prims: c[p['node']] += p['tris']
        print('LOD', l, sum(c.values()), dict(c))
    json.dump(man, open(os.path.join(out, 'car.json'), 'w'))
if __name__ == '__main__': main(sys.argv[1])
