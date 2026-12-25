"""Arma la escena de cada circuito: public/tracks/<id>/escena.bin (gzip) + suelo.webp + foto.webp + lejos.webp. Formato en FORMATO.md.
   PYTHONPATH=tools/geo python tools/geo/scene.py monza spa …      (fuentes: scene_src.py)"""
from __future__ import annotations
import gzip, json, math, os, struct, subprocess, sys, time, zlib
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
import shapely, shapely.wkb as wkb
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.strtree import STRtree
import axis, scene_src as S
from build_track import OUT

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RC = {c['id']: c for c in json.load(open(f'{ROOT}/src/core/data/json/circuits.json'))}
BARE = {'cota', 'miami', 'las-vegas', 'red-bull-ring', 'silverstone', 'montreal', 'mexico'}   # terrarium trae suelo sin copas
# alturas típicas (m) de lo que no la trae: casa, manzana céntrica; `mar`: nivel del mar visible
CFG = {'monaco': dict(alto=(9, 24), mar=0.), 'singapore': dict(alto=(12, 30), mar=0.), 'baku': dict(alto=(8, 18), mar=-28.), 'miami': dict(alto=(6, 12), mar=0.), 'jeddah': dict(alto=(9, 18), mar=0.), 'yas-marina': dict(alto=(9, 18), mar=0.),
       'zandvoort': dict(alto=(7, 13), mar=0.), 'las-vegas': dict(alto=(6, 26)), 'albert-park': dict(alto=(7, 14), mar=0.), 'montreal': dict(alto=(9, 18)), 'suzuka': dict(mar=0.), 'lusail': dict(mar=0., alto=(8, 14)), 'bahrain': dict(mar=0.)}
ROAD_W = dict(motorway=22, trunk=16, primary=12, secondary=9.5, tertiary=8, residential=7, unclassified=6.5, living_street=6, service=4.6, pedestrian=7, track=3, path=1.8, footway=2, cycleway=2.6, steps=2, unknown=4.5, bridleway=2, motorway_link=8)


def sentinel(cid, pr, h, n):
    """Color real del suelo: Sentinel-2 L2A (Copernicus, libre), mes de la carrera, sin nubes. Devuelve albedo lineal n×n×3 (fila 0 = norte)."""
    fn = f'{axis.CACHE}/s2-{cid}-{int(h)}-{n}.npy'
    if os.path.exists(fn): return np.load(fn)
    import rasterio
    from rasterio.env import Env
    from rasterio.warp import transform
    from rasterio.windows import Window
    c = (np.arange(n) + .5) / n * 2 * h - h; E, N = np.meshgrid(c, -c); lon, lat = pr.inv(E.ravel(), N.ravel()); lon, lat = np.asarray(lon), np.asarray(lat); bb = [float(lon.min()), float(lat.min()), float(lon.max()), float(lat.max())]
    m = RC.get(cid, {}).get('month', 7); m = {12: 11, 1: 12, 2: 3}.get(m, m); fs = []
    for y, a, b, top in [(y, max(1, m - 1), min(12, m + 1), 12) for y in (2025, 2024, 2023, 2022)] + [(y, 1, 12, 25) for y in (2025, 2024, 2023, 2022, 2021)]:
        if top == 25 and len(fs) > 3: break  # trópico: casi siempre nublado, se busca en todo el año
        q = dict(collections=['sentinel-2-l2a'], bbox=bb, datetime=f'{y}-{a:02d}-01T00:00:00Z/{y}-{b:02d}-28T00:00:00Z', query={'eo:cloud_cover': {'lt': top}}, limit=20, sortby=[dict(field='properties.eo:cloud_cover', direction='asc')])
        r = subprocess.run(['curl', '-s', '-m', '60', '-H', 'Content-Type: application/json', '-d', json.dumps(q), 'https://earth-search.aws.element84.com/v1/search'], capture_output=True)
        try: fs += json.loads(r.stdout)['features']
        except Exception: pass
    fs.sort(key=lambda f: f['properties']['eo:cloud_cover'] + .25 * f['properties'].get('s2:nodata_pixel_percentage', 0)); out = np.zeros((n * n, 3), np.float32); done = np.zeros(n * n, bool)
    for f in fs[:14]:
        if done.mean() > .999: break
        url = f['assets']['visual']['href']
        if not url.startswith('https://sentinel-cogs.s3.us-west-2.amazonaws.com/'): continue
        try:
            with Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MAX_RETRY=4, CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt'), rasterio.open('/vsicurl/' + url) as d:
                x, y = map(np.asarray, transform('EPSG:4326', d.crs, lon, lat)); cc, rr = ~d.transform * (x, y); k = max(1, int(2 * h / n / 10)); w = Window(int(cc.min()) - 4, int(rr.min()) - 4, int(np.ptp(cc)) + 9, int(np.ptp(rr)) + 9)
                A = d.read(window=w, boundless=True, fill_value=0, out_shape=(3, int(w.height) // k, int(w.width) // k)).astype(np.float32); u, v = (cc - w.col_off) / k - .5, (rr - w.row_off) / k - .5
                P = np.stack([ndi.map_coordinates(A[i], [v, u], order=1, mode='nearest') for i in range(3)], 1); ok = (P.min(1) > 0) & ~done & (np.minimum(cc, d.width - cc) > 6) & (np.minimum(rr, d.height - rr) > 6) & (cc > 6) & (rr > 6)
                if ok.mean() < .02: continue
                if done.any():   # iguala el tono con lo ya puesto
                    P = P * np.clip(np.median(out[done], 0) / np.maximum(1, np.median(P[ok], 0)), .7, 1.4)
                out[ok] = P[ok]; done |= ok; print('   s2', f['id'], round(f['properties']['eo:cloud_cover'], 1), round(done.mean(), 3), flush=True)
        except Exception as ex: print('   s2 falla', str(ex)[:90])
    out = (out / 255 * .3558).reshape(n, n, 3); done.any() and np.save(fn, out); return out


def srgb(a): a = np.clip(a, 0, 1); return (np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055) * 255 + .5).astype(np.uint8)


def polys(g):
    if g is None or g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for p in getattr(g, 'geoms', []) if p.geom_type == 'Polygon']


def build(cid):
    t0 = time.time(); J, pr = S.load(cid); h = S.boxes(J); o = S.overture(cid, pr, h); osm = S.osm_near(cid, pr, J); cfg = CFG.get(cid, {}); y0 = J['geo']['y0']; tx, ty, tz = (np.array(J[k], float) for k in 'xyz'); n = J['n']
    def P(g):
        def f(c): e, nn = pr.fwd(c[:, 0], c[:, 1]); return np.stack([np.asarray(e), -np.asarray(nn)], 1)
        return shapely.transform(g, f)
    def geom(r): return P(wkb.loads(r['geometry']))
    def way(e):
        gs = [np.array([(p['lon'], p['lat']) for p in q.get('geometry', []) if p]) for q in ([e] if e['type'] == 'way' else [m for m in e.get('members', []) if m.get('role') in ('outer', '')])]; out = []
        for a in gs:
            if len(a) >= 2: E, N = pr.fwd(a[:, 0], a[:, 1]); out.append(np.stack([np.asarray(E), -np.asarray(N)], 1))
        return out
    sq = box(-h, -h, h, h); X = np.gradient(np.r_[tx[-1], tx, tx[0]])[1:-1]; Z = np.gradient(np.r_[tz[-1], tz, tz[0]])[1:-1]; L = np.hypot(X, Z); X /= L; Z /= L; lx, lz = Z, -X
    # ── corredor: pista + escapatoria + barrera ──
    ro = J['runoff']; wl, wr = np.array(J['wl']), np.array(J['wr']); dl, dr = np.array(ro['dl'], float), np.array(ro['dr'], float); bl, br = wl + dl + 1., wr + dr + 1.
    quads = [Polygon([(tx[i] + lx[i] * bl[i], tz[i] + lz[i] * bl[i]), (tx[j] + lx[j] * bl[j], tz[j] + lz[j] * bl[j]), (tx[j] - lx[j] * br[j], tz[j] - lz[j] * br[j]), (tx[i] - lx[i] * br[i], tz[i] - lz[i] * br[i])]) for i in range(0, n) for j in [(i + 1) % n]]
    ring = LineString(np.r_[np.stack([tx, tz], 1), [[tx[0], tz[0]]]]); lane = shapely.union_all([q.buffer(.3) for q in quads if q.is_valid]).union(ring.buffer(8)); pit = J['pit']; pl = LineString(np.stack([pit['x'], pit['z']], 1)); sgn = 1 if pit['garageSide'] == 'L' else -1
    bs = pit['boxS']; qp = np.stack([pit['x'], pit['z']], 1); u = np.r_[0, np.cumsum(np.hypot(*np.diff(qp, axis=0).T))]; u *= pit['lengthM'] / u[-1]; qt = np.gradient(qp, axis=0); qt /= np.hypot(*qt.T)[:, None]; m_ = (u > min(bs) - 14) & (u < max(bs) + 14); q0 = qp[m_]; q1 = q0 + np.stack([qt[m_, 1], -qt[m_, 0]], 1) * sgn * 32; gar = Polygon(np.r_[q0, q1[::-1]]).buffer(0)
    keep = lane.union(pl.buffer(9)).buffer(0); T = cKDTree(np.stack([tx, tz], 1))
    # ── suelo ──
    nn, nf = 257, 257; G = S.dem_grid(pr, h, nn); F = S.dem_grid(pr, S.FAR, nf)
    if cid in BARE:
        import dem as D
        for A, H, zz in ((G, h, 14), (F, S.FAR, 11)):
            c = np.linspace(-H, H, A.shape[0]); E, N = np.meshgrid(c, -c); lo, la = pr.inv(E.ravel(), N.ravel()); q = D.terrarium(np.asarray(lo), np.asarray(la), axis.CACHE, zz).reshape(A.shape); A[:] = np.where(np.isnan(q), A, q)
    wc = S.worldcover(pr, h, 1024); step = 2 * h / (nn - 1); fmask = ndi.zoom(ndi.gaussian_filter((wc == 10).astype(float), 3), nn / 1024, order=1)[:nn, :nn]
    if cid not in BARE:
        k = 7; op = ndi.grey_opening(ndi.gaussian_filter(G, .6), (k, k)); bump = np.clip(G - op, 0, 40); G = G - ndi.gaussian_filter(bump, 1.) - 9 * ndi.gaussian_filter(fmask, 1.2) * (bump < 6); G = ndi.gaussian_filter(G, 1.0)
        F = ndi.gaussian_filter(F, .5)
    fx = lambda A, H, x, z: ndi.map_coordinates(A, [(np.asarray(z) + H) / (2 * H) * (A.shape[0] - 1), (np.asarray(x) + H) / (2 * H) * (A.shape[1] - 1)], order=1, mode='nearest')
    off = float(np.median(fx(G, h, tx, tz) - y0 - ty)); G = G - y0 - off; F = F - y0 - off; mar = None if cfg.get('mar') is None else min(cfg['mar'] - y0 - off, float(np.min(ty)) - 1.3); print(cid, 'h', h, 'ajuste de cota', round(off, 1), 'mar', mar, flush=True)
    # ── agua ──
    wat = [];
    for r in o['water']:
        if r['subtype'] in ('physical', 'spring') and r['class'] not in ('bay', 'strait', 'lagoon'): continue
        g = geom(r); cl = r['class'] or ''
        if g.geom_type in ('LineString', 'MultiLineString'):
            w = dict(river=14, canal=10, stream=3, ditch=1.5, drain=1.5).get(cl, 3)
            if w < 3: continue
            g = g.buffer(w / 2, cap_style='flat')
        if g.geom_type == 'Point': continue
        for p in polys(shapely.make_valid(g).intersection(sq)):
            if p.area > 60: wat.append((p, 2 if cl == 'swimming_pool' else 1 if r['subtype'] in ('ocean', 'physical') or cl in ('ocean', 'bay', 'sea') else 0))
    W = shapely.union_all([p for p, k in wat if k != 2]).difference(keep.buffer(-.5)) if wat else Polygon(); pools = [p for p, k in wat if k == 2 and not p.intersects(keep) and T.query([p.centroid.x, p.centroid.y])[0] < 1200]
    sea = shapely.union_all([p for p, k in wat if k == 1]) if any(k == 1 for _, k in wat) else Polygon()
    # ── clases de suelo ──
    SS, NP = 4096, 2048; sc = SS / (2 * h); im = {k: Image.new('L', (SS, SS), 0) for k in 'bpsw'}; dw = {k: ImageDraw.Draw(v) for k, v in im.items()}
    px = lambda a: [((x + h) * sc, (z + h) * sc) for x, z in a]
    def fill(k, g, v=255):
        for p in polys(g):
            dw[k].polygon(px(p.exterior.coords), fill=v)
            for i in p.interiors: dw[k].polygon(px(i.coords), fill=0)
    def line(k, g, w, v=255):
        for q in ([g] if g.geom_type == 'LineString' else getattr(g, 'geoms', [])):
            if q.geom_type == 'LineString' and len(q.coords) > 1: dw[k].line(px(q.coords), fill=v, width=max(1, round(w * sc)), joint='curve')
    for r in o['landuse']:
        s, c = r['subtype'], r['class']; g = None
        if s in ('residential',): g = ('p', 90 if cid not in CFG else 150)
        elif s in ('developed', 'transportation', 'military', 'construction', 'port') or c in ('commercial', 'retail', 'industrial', 'railway'): g = ('p', 150)
        elif c in ('pedestrian', 'plaza', 'schoolyard'): g = ('p', 235)
        elif s == 'agriculture' and c == 'farmland': g = ('s', 60 + (zlib.crc32(r['id'].encode()) % 100))
        elif c in ('bunker', 'beach_resort', 'quarry', 'landfill'): g = ('s', 235)
        elif c in ('park', 'grass', 'fairway', 'green', 'meadow', 'pitch', 'garden', 'golf_course', 'cemetery'): g = ('0', 0)
        if g is None: continue
        q = geom(r)
        if q.geom_type not in ('Polygon', 'MultiPolygon'): continue
        if g[0] == '0': fill('p', q, 0); fill('s', q, 0)
        else: fill(g[0], q, g[1])
    for r in o['land']:
        s, c = r['subtype'], r['class']; q = geom(r)
        if q.geom_type not in ('Polygon', 'MultiPolygon'): continue
        if s == 'forest': fill('b', q)
        elif s == 'shrub': fill('b', q, 120)
        elif s in ('sand', 'rock'): fill('s', q, 240)
        elif s == 'grass': fill('p', q, 0)
    for r in o['infra']:
        if r['class'] in ('parking', 'apron', 'runway', 'taxiway', 'helipad', 'platform', 'pier', 'quay'):
            q = geom(r)
            if q.geom_type in ('Polygon', 'MultiPolygon'): fill('p', q, 245)
            elif q.geom_type == 'LineString': line('p', q, dict(runway=45, taxiway=18, pier=4).get(r['class'], 4), 250)
    for r in o['segment']:
        if r['subtype'] == 'road' and r['class'] not in ('raceway',):
            w = ROAD_W.get(r['class'], 5); q = geom(r).intersection(sq); line('b', q, w + 2, 0); line('s' if r['class'] in ('track', 'path') else 'p', q, w, 255 if w > 3 else 200)
        elif r['subtype'] == 'rail': line('s', geom(r).intersection(sq), 6, 190)
    fill('b', keep, 0)
    if not W.is_empty: fill('w', W)
    down = lambda k: np.asarray(im[k].resize((NP, NP), Image.BOX)).astype(np.float32); up = lambda m, s=2.: ndi.zoom(ndi.gaussian_filter(m.astype(np.float32), s), 2, order=1)
    B = np.maximum(down('b'), 255 * np.clip((up(wc == 10) - .45) * 3, 0, 1) * (down('p') < 200)); Pv = np.maximum(down('p'), 255 * np.clip((up(wc == 50, 3.) - .5) * 1.4, 0, .7)); Sd = np.maximum(down('s'), 255 * np.clip((up(wc == 60, 3.) - .4) * 1.6, 0, .9)); Wa = down('w'); B *= Pv < 235
    os.makedirs(f'{OUT}/{cid}', exist_ok=True); Image.fromarray(np.dstack([B, Pv, Sd, 255 - Wa]).astype(np.uint8), 'RGBA').save(f'{OUT}/{cid}/suelo.webp', quality=62, alpha_quality=88, method=6, exact=True)
    # ── fotos ──
    a = sentinel(cid, pr, h, 768); f = sentinel(cid, pr, S.FAR, 1024); a = ndi.zoom(a, (4 / 3, 4 / 3, 1), order=1); Image.fromarray(srgb(a * 1.12)).save(f'{OUT}/{cid}/foto.webp', quality=78, method=6)
    wf = Image.new('L', (1024, 1024), 0); d = ImageDraw.Draw(wf); k = 512 / S.FAR
    for r in o['waterfar']:
        g = geom(r)
        if g.geom_type in ('Polygon', 'MultiPolygon') and r['subtype'] not in ('human_made',):
            for p in polys(g):
                d.polygon([((x + S.FAR) * k, (z + S.FAR) * k) for x, z in p.exterior.coords], fill=255)
                for i in p.interiors: d.polygon([((x + S.FAR) * k, (z + S.FAR) * k) for x, z in i.coords], fill=0)
    Image.fromarray(np.dstack([srgb(f * 1.12), 255 - np.asarray(wf)]), 'RGBA').save(f'{OUT}/{cid}/lejos.webp', quality=74, alpha_quality=80, method=6, exact=True)
    # ── tribunas ──
    st, raw = [], [];
    for r in o['building']:
        if r['class'] in ('grandstand', 'bleachers', 'stadium') and r['subtype'] != 'x':
            for p in polys(geom(r)): raw.append((p, (r['names'] or {}).get('primary') if isinstance(r['names'], dict) else None, r['height']))
    for e in osm:
        g = e.get('tags', {})
        if g.get('building') in ('grandstand', 'bleachers') or g.get('leisure') == 'bleachers' or g.get('man_made') == 'grandstand' or g.get('tourism') == 'grandstand':
            for a in way(e):
                if len(a) > 3 and np.hypot(*(a[0] - a[-1])) < 1: raw.append((Polygon(a).buffer(0), g.get('name'), float(g['height']) if g.get('height', '').replace('.', '').isdigit() else None))
    used = []
    for p, nm, H in raw:
        if p.is_empty or p.geom_type != 'Polygon' or p.area < 60 or any(p.intersection(u).area > .3 * min(p.area, u.area) for u in used): continue
        d0, i = T.query([p.centroid.x, p.centroid.y])
        if d0 > 160 or p.area > 9000: continue
        used.append(p); R = p.minimum_rotated_rectangle
        if R.geom_type != 'Polygon': continue
        c = np.array(R.exterior.coords)[:4]; e0, e1 = c[1] - c[0], c[2] - c[1]
        ax = e0 if np.hypot(*e0) > np.hypot(*e1) else e1; ln = np.hypot(*ax); ax = ax / ln; nr = np.array([-ax[1], ax[0]]); m = np.array(R.centroid.coords[0]); to = np.array([tx[i], tz[i]]) - m; nr = nr if nr @ to > 0 else -nr   # nr mira a la pista
        k = max(1, round(ln / 24)) if p.area < .86 * R.area else max(1, round(ln / 60)); cuts = []
        for u in np.linspace(-ln / 2 + .3, ln / 2 - .3, k + 1):
            q = m + ax * u; x = LineString([q - nr * 200, q + nr * 200]).intersection(p)
            if x.is_empty: cuts.append(None); continue
            v = [float((np.array(z) - q) @ nr) for w in ([x] if x.geom_type == 'LineString' else getattr(x, 'geoms', [])) if w.geom_type == 'LineString' for z in w.coords]
            cuts.append((q, max(v), min(v)) if v else None)
        for a, b in zip(cuts, cuts[1:]):
            if not a or not b: continue
            A, Bq = a[0] + nr * a[1], b[0] + nr * b[1]; dep = ((a[1] - a[2]) + (b[1] - b[2])) / 2
            if np.hypot(*(Bq - A)) < 5 or dep < 3.5: continue
            t = Bq - A
            if (t[1] * nr[0] - t[0] * nr[1]) > 0: A, Bq = Bq, A   # a→b con el fondo en (tz, −tx)
            if Point((A + Bq) / 2).within(keep.buffer(-2)): continue
            st.append([round(float(v), 2) for v in (*A, *Bq, dep, H or 0)] + [nm or ''])
    solid = shapely.union_all(used + [gar]) if used else gar
    # ── edificios ──
    lo, hi = cfg.get('alto', (6.5, 10)); bd = [];
    for r in o['building']:
        if r['is_underground'] or r['class'] in ('grandstand', 'bleachers'): continue
        for p in polys(geom(r)):
            p = p.simplify(.35)
            if p.is_empty or p.geom_type != 'Polygon' or p.area < 14: continue
            c = p.centroid
            if abs(c.x) > h - 20 or abs(c.y) > h - 20: continue
            d = T.query([c.x, c.y])[0]
            if d < 260 and p.intersection(solid).area > .25 * p.area: continue
            if d < 260 and p.intersects(keep):   # en la ciudad se recorta la parte que pisa la pista, sin perder el edificio
                q = [g for g in polys(p.difference(keep.buffer(.6)).buffer(-.4, join_style=2).buffer(.4, join_style=2).simplify(.35)) if g.area > max(45, .3 * p.area)] if J.get('street') else []
                if not q: continue
                p = max(q, key=lambda g: g.area); c = p.centroid
            A, cl, s = p.area, r['class'] or '', r['subtype'] or ''; rv = (zlib.crc32(r['id'].encode()) % 1000) / 1000
            H = r['height'] or (r['num_floors'] or 0) * 3.15 + (1.2 if r['num_floors'] else 0)
            if not H: H = 2.8 if cl in ('garage', 'garages', 'shed', 'carport') or A < 32 else 4.2 if cl in ('service', 'kiosk', 'roof') else 9 if s == 'industrial' or cl in ('industrial', 'warehouse', 'hangar') else lo * (.8 + .5 * rv) if A < 170 else lo + (hi - lo) * min(1, (A - 170) / 500 + .25) * (.6 + .7 * rv)
            k = 7 if cl == 'roof' else 3 if cl in ('garage', 'garages', 'shed', 'carport', 'service') or A < 32 else 2 if s == 'industrial' or cl in ('industrial', 'warehouse', 'hangar', 'retail', 'supermarket') and A > 500 else 4 if H > 62 else 5 if s == 'religious' or cl in ('church', 'cathedral', 'chapel') else 1 if H > 12 or cl in ('apartments', 'office', 'hotel', 'commercial') else 0
            sc_ = d / (1 + min(4, H / 14)) / (1 + min(1.5, A / 1200))
            if d > 900 and A < 90 and H < 9: continue
            bd.append((sc_, np.array(p.exterior.coords)[:-1], H, k))
    bd.sort(key=lambda b: b[0]); bd = bd[:5600]
    # ── árboles sueltos ──
    tr = [];
    for r in o['land']:
        if r['subtype'] == 'tree':
            g = geom(r)
            if g.geom_type == 'Point': tr.append((g.x, g.y))
            elif g.geom_type == 'LineString': tr += [(q.x, q.y) for q in (g.interpolate(v) for v in np.arange(4, g.length, 8.5))]
    for e in osm:
        if e.get('tags', {}).get('natural') == 'tree' and 'lat' in e: E, N = pr.fwd(np.array([e['lon']]), np.array([e['lat']])); tr.append((float(E[0]), -float(N[0])))
    if tr:
        A = np.array(tr); A = A[(np.abs(A) < h - 10).all(1)]; q = np.unique(np.round(A / 2.5).astype(int), axis=0, return_index=True)[1]; A = A[np.sort(q)]; ok = ~shapely.contains_xy(shapely.union_all([keep, solid]), A[:, 0], A[:, 1])
        near = STRtree([Polygon(b[1]) for b in bd if len(b[1]) > 2]); hit = np.zeros(len(A), bool); idx = near.query(shapely.points(A), predicate='within')[0]; hit[idx] = True; A = A[ok & ~hit]; A = A[np.argsort(T.query(A)[0])][:9000]
    else: A = np.zeros((0, 2))
    # ── puentes por encima de la pista ──
    br_ = []
    for e in osm:
        g = e.get('tags', {})
        if g.get('bridge') and g.get('highway') and g['highway'] != 'raceway':
            for a in way(e):
                x = LineString(a).intersection(ring)
                for q in ([x] if x.geom_type == 'Point' else getattr(x, 'geoms', [])):
                    if q.geom_type != 'Point': continue
                    i = int(T.query([q.x, q.y])[1]); j = max(1, min(len(a) - 1, int(np.argmin(np.hypot(*(a - [q.x, q.y]).T))))); v = a[j] - a[j - 1]; v = v / np.hypot(*v); s = abs(v[0] * lx[i] + v[1] * lz[i])
                    if s > .35 and not any(abs(b[0] - i * J['ds']) < 9 for b in br_): br_.append([round(i * J['ds'], 1), round(ROAD_W.get(g['highway'], 5) + 1.5, 1), round(float(v[0]), 3), round(float(v[1]), 3), g['highway']])
    # ── autos de los estacionamientos y muelles ──
    pk = [p for r in o['infra'] if r['class'] == 'parking' for p in polys(geom(r)) if p.area > 250 and T.query([p.centroid.x, p.centroid.y])[0] < 1100]; cars = []
    for p in pk:
        if p.intersects(keep): p = p.difference(keep)
        for q in polys(p):
            R = q.minimum_rotated_rectangle
            if R.geom_type != 'Polygon': continue
            c = np.array(R.exterior.coords); e0, e1 = c[1] - c[0], c[2] - c[1]; ax, L0, L1 = (e0, np.hypot(*e0), np.hypot(*e1)) if np.hypot(*e0) > np.hypot(*e1) else (e1, np.hypot(*e1), np.hypot(*e0)); ax = ax / L0; no = np.array([-ax[1], ax[0]]); m = np.array(R.centroid.coords[0]); ang = math.atan2(no[0], no[1]); inn = q.buffer(-2.4)
            if inn.is_empty: continue
            g = np.array([m + ax * u + no * (v + s * 2.6) for v in np.arange(-L1 / 2 + 5, L1 / 2, 16.5) for s in (-1, 1) for u in np.arange(-L0 / 2 + 2, L0 / 2, 2.65)])
            if len(g): g = g[shapely.contains_xy(inn, g[:, 0], g[:, 1])]; cars += [(x, z, ang) for x, z in g]
    cars = np.array(cars) if cars else np.zeros((0, 3)); cars = cars[np.argsort(T.query(cars[:, :2])[0])][:3500] if len(cars) else cars
    pier = [];
    for r in o['infra']:
        if r['class'] in ('pier', 'quay', 'breakwater') or (r['subtype'] == 'pier'):
            g = geom(r); g = g.buffer(1.6, cap_style='flat') if g.geom_type == 'LineString' else g
            for p in polys(g.intersection(sq)):
                if p.area > 12: pier.append(np.array(p.simplify(.3).exterior.coords)[:-1])
    # ── guardar ──
    sec, blob = {}, bytearray()
    def put(nm, a, ty):
        while len(blob) % 4: blob.append(0)
        a = np.ascontiguousarray(a, ty); sec[nm] = [ty, len(blob), int(a.size)]; blob.extend(a.tobytes())
    def grid(nm, A): q = np.round(A * 10).astype(np.int64).clip(-32000, 32000); dq = q.copy(); dq[:, 1:] -= q[:, :-1]; put(nm, dq.astype(np.int16), '<i2')
    grid('cerca', G); grid('lejos', F)
    def rings(nm, R): put(nm + 'N', [len(r) for r in R], '<u2'); put(nm + 'V', np.concatenate([np.round(np.asarray(r) * 4) for r in R]).clip(-32000, 32000) if R else np.zeros((0, 2)), '<i2')
    rings('edif', [b[1] for b in bd]); put('edifH', [min(6500, round(b[2] * 10)) for b in bd], '<u2'); put('edifC', [b[3] for b in bd], 'u1')
    WP = [p for p in polys(W) if p.area > 60]; WP.sort(key=lambda p: -p.area); WP = WP[:120]; rg, lv = [], []
    for p in WP:
        p = p.simplify(.6)
        if p.geom_type != 'Polygon': continue
        s_ = mar is not None and (p.intersects(sea) or float(np.min(fx(G, h, *np.array(p.exterior.coords).T))) < mar + 1.5); rg.append(np.array(p.exterior.coords)[:-1]); lv.append((1 if s_ else 0, 0)); hs_ = sorted(p.interiors, key=lambda i: -Polygon(i).area)[:60]
        for i in hs_:
            if Polygon(i).area > 25: rg.append(np.array(i.coords)[:-1]); lv.append((lv[-1][0] | 2, 0))
    rings('agua', rg); put('aguaT', [a for a, _ in lv], 'u1'); rings('pile', [np.array(p.simplify(.3).exterior.coords)[:-1] for p in pools][:260]); rings('muelle', pier[:260])
    put('arbol', np.round(A * 4), '<i2'); put('autos', np.round(np.c_[cars[:, 0] * 4, cars[:, 1] * 4, (cars[:, 2] % (2 * math.pi)) * 1000]) if len(cars) else np.zeros((0, 3)), '<i2')
    head = json.dumps(dict(v=1, id=cid, h=h, far=S.FAR, nn=nn, nf=nf, mar=None if mar is None else round(mar, 2), tribunas=st, puentes=br_, sec=sec), ensure_ascii=False, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    raw_ = b'PCE1' + struct.pack('<I', len(head)) + head + bytes(blob); open(f'{OUT}/{cid}/escena.bin', 'wb').write(gzip.compress(raw_, 9, mtime=0)); sz = {f: round(os.path.getsize(f'{OUT}/{cid}/{f}') / 1024) for f in ('escena.bin', 'suelo.webp', 'foto.webp', 'lejos.webp')}
    print(cid, 'edificios', len(bd), 'árboles', len(A), 'tribunas', len(st), 'puentes', len(br_), 'agua', len(rg), 'piletas', len(pools), 'autos', len(cars), 'muelles', len(pier), 'KB', sz, 'alturas', round(G.min(), 1), round(G.max(), 1), round(time.time() - t0), 's', flush=True)


if __name__ == '__main__':
    for c in sys.argv[1:]:
        try: build(c)
        except Exception:
            import traceback; print(c, 'ERROR'); traceback.print_exc()
