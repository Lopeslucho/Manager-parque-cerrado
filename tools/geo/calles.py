"""Calles, veredas y verde alrededor de cada circuito: public/tracks/<id>/calles.bin (JSON con gzip). Formato en FORMATO.md.
   python tools/geo/calles.py <id> …   Usa la misma caché de Overture que scene_src.py (transportation, land_use, land)."""
from __future__ import annotations
import collections, gzip, json, math, os, sys, time
import numpy as np, shapely
from shapely import wkb
from shapely.geometry import LineString, box
import scene_src as S
from build_track import OUT
from scene import polys

MARGEN = 330
# clase → (tipo, ancho m). tipo: 0 avenida, 1 calle, 2 servicio, 3 peatonal
CL = {'motorway': (0, 14.), 'trunk': (0, 14.), 'primary': (0, 13.), 'secondary': (0, 11.), 'tertiary': (1, 9.), 'residential': (1, 7.), 'unclassified': (1, 7.), 'living_street': (1, 6.), 'service': (2, 4.6), 'track': (2, 3.2),
      'pedestrian': (3, 6.), 'footway': (3, 2.2), 'path': (3, 1.8), 'steps': (3, 2.4), 'cycleway': (3, 2.6)}
VERDE = {'park', 'grass', 'garden', 'pitch', 'golf_course', 'fairway', 'green', 'rough', 'tee', 'recreation_ground', 'village_green', 'cemetery', 'meadow', 'flowerbed', 'forest', 'wood', 'shrub', 'scrub', 'grassland', 'orchard', 'playground', 'dog_park', 'nature_reserve', 'greenfield', 'plant_nursery'}
ARENA = {'sand', 'beach', 'driving_range_', 'bunker', 'desert', 'bare_rock_', 'dune'}
PLAZA = {'plaza', 'pedestrian', 'square'}


def flag(r, f):
    for q in (r.get('road_flags') if isinstance(r.get('road_flags'), (list, tuple, np.ndarray)) else []) or []:
        if f in list(q.get('values') or []): return True
    return False


def ancho(r, w):
    for q in (r.get('width_rules') if isinstance(r.get('width_rules'), (list, tuple, np.ndarray)) else []) or []:
        v = q.get('value')
        if v and 2 <= v <= 40: return float(v)
    return w


def build(cid):
    t0 = time.time(); J, pr = S.load(cid); o = S.overture(cid, pr, S.boxes(J)); x0, z0, x1, z1 = J['bbox']; B = box(x0 - MARGEN, z0 - MARGEN, x1 + MARGEN, z1 + MARGEN)
    def P(g):
        def f(c): e, nn = pr.fwd(c[:, 0], c[:, 1]); return np.stack([np.asarray(e), -np.asarray(nn)], 1)
        return shapely.transform(g, f)
    segs = []
    for r in o['segment']:
        if r['subtype'] != 'road' or r['class'] not in CL or flag(r, 'is_tunnel') or flag(r, 'is_bridge') or flag(r, 'is_covered') or r.get('subclass') in ('sidewalk', 'crosswalk'): continue
        g = P(wkb.loads(r['geometry']))
        if not g.intersects(B): continue
        k, w = CL[r['class']]; w = ancho(r, 3.6 if r.get('subclass') in ('driveway', 'alley', 'parking_aisle') else w)
        for l in ([g] if g.geom_type == 'LineString' else list(getattr(g, 'geoms', []))): segs.append((k, w, np.asarray(l.coords)[:, :2]))
    # cruces: puntos que comparten tres o más tramos
    key = lambda p: (round(p[0] * 2), round(p[1] * 2)); uso = collections.Counter(); hw = collections.defaultdict(list)
    for i, (k, w, p) in enumerate(segs):
        for q, c in enumerate(p):
            if k < 3: uso[key(c)] += 1 if q in (0, len(p) - 1) else 2; hw[key(c)].append((w / 2, i))
    out = []
    for i, (k, w, p) in enumerate(segs):
        cor = [q for q in range(len(p)) if q in (0, len(p) - 1) or (k < 3 and uso[key(p[q])] >= 3)]
        def radio(q):
            if k == 3 or uso[key(p[q])] < 3: return -1
            h = [a for a, j in hw[key(p[q])] if j != i]; return max(h) + .4 if h else -1
        for a, b in zip(cor[:-1], cor[1:]):
            l = LineString(p[a:b + 1])
            if l.length < .6 or not l.intersects(B): continue
            # un tramo largo se corta en el borde de la caja, sin perder el cruce que queda adentro
            c = np.asarray(l.simplify(.25).coords); out.append([k, round(w, 1), round(radio(a), 1), round(radio(b), 1), np.round(c * 5).astype(int).ravel().tolist()])
    ar = {'v': [], 'a': [], 'p': []}
    for src in ('landuse', 'land', 'infra'):
        for r in o[src]:
            c = r['class']; t = 'v' if c in VERDE else 'a' if c in ARENA else 'p' if c in PLAZA else None
            if not t: continue
            for g in polys(P(wkb.loads(r['geometry']))):
                g = g.buffer(0).intersection(B)
                for q in polys(g):
                    if q.area < 25: continue
                    q = q.simplify(.5); ar[t].append([np.round(np.asarray(e.coords)[:-1] * 5).astype(int).ravel().tolist() for e in [q.exterior, *q.interiors] if len(e.coords) > 3])
    d = json.dumps({'v': 1, 'k': 5, 'calles': out, 'verde': ar['v'], 'arena': ar['a'], 'plaza': ar['p']}, separators=(',', ':')).encode(); f = f'{OUT}/{cid}/calles.bin'; open(f, 'wb').write(gzip.compress(d, 9, mtime=0))
    print(cid, 'tramos', len(out), dict(collections.Counter(q[0] for q in out)), 'verde', len(ar['v']), 'arena', len(ar['a']), 'plaza', len(ar['p']), round(os.path.getsize(f) / 1024), 'KB', round(time.time() - t0, 1), 's', flush=True)


if __name__ == '__main__':
    for c in sys.argv[1:]:
        try: build(c)
        except Exception:
            import traceback; print(c, 'ERROR'); traceback.print_exc()
