"""Eje de pista de un circuito: fuentes, registro, suavizado, escala a la longitud oficial."""
from __future__ import annotations
import json, math, os
import numpy as np
import scipy.sparse as sp
from pyproj import Transformer
from scipy.spatial import cKDTree
import geom, of1, ref

CACHE = os.environ.get('GEO_CACHE', '/tmp/claude-0/s/446207330628/scratchpad/circuitos/cache')
SRC = os.environ.get('GEO_SRC', '/tmp/claude-0/s/446207330628/scratchpad/circuitos/dl')
_bac = None


def bacinger(bid):
    global _bac
    if _bac is None:
        _bac = {f['properties']['id']: f for f in json.load(open(f'{SRC}/bacinger/f1-circuits.geojson'))['features']}
    c = np.array(_bac[bid]['geometry']['coordinates'], float)[:, :2]
    if np.allclose(c[0], c[-1]):
        c = c[:-1]
    return c


class Proj:
    """lon/lat <-> (e,n) metros locales, con escala k (longitud oficial / longitud medida)."""

    def __init__(self, lat0, lon0, k=1.0):
        self.lat0, self.lon0, self.k = lat0, lon0, k
        s = f'+proj=aeqd +lat_0={lat0:.9f} +lon_0={lon0:.9f} +ellps=WGS84 +units=m'
        self._f = Transformer.from_crs('EPSG:4326', s, always_xy=True)
        self._b = Transformer.from_crs(s, 'EPSG:4326', always_xy=True)

    def fwd(self, lon, lat):
        e, n = self._f.transform(np.asarray(lon, float), np.asarray(lat, float))
        return np.asarray(e) * self.k, np.asarray(n) * self.k

    def inv(self, e, n):
        return self._b.transform(np.asarray(e, float) / self.k, np.asarray(n, float) / self.k)


def tum_track(name, ref):
    """(puntos centrados, anchos der/izq) registrados sobre `ref` (polilínea densa)."""
    T = np.loadtxt(f'{SRC}/tumftm/racetrack-database-master/tracks/{name}.csv', delimiter=',')
    P = geom.register(T[:, :2], ref)
    d = np.roll(P, -1, 0) - np.roll(P, 1, 0)
    N = np.c_[-d[:, 1], d[:, 0]] / np.hypot(*d.T)[:, None]
    ms = lambda a: geom.smooth(a, 3)
    wr, wl = ms(T[:, 2]), ms(T[:, 3])
    sh = geom.smooth((wl - wr) / 2, 14)
    return P + N * np.clip(sh, -2.5, 2.5)[:, None] * .7, wr + wl


def osm_lines(cid, pr):
    """Tramos highway=raceway de OSM en metros locales: (lista de polilíneas de pista, de boxes)."""
    fn = f'{CACHE}/osm/{cid}-race.json'
    trk, pit = [], []
    if not os.path.exists(fn):
        return trk, pit
    for e in json.load(open(fn))['elements']:
        if e['type'] != 'way' or len(e.get('geometry', [])) < 2:
            continue
        t = e.get('tags', {})
        nm = (t.get('name', '') + ' ' + t.get('raceway', '') + ' ' + t.get('service', '')).lower()
        g = np.array([(p['lon'], p['lat']) for p in e['geometry']])
        P = np.c_[pr.fwd(g[:, 0], g[:, 1])]
        if any(q in nm for q in ('pit', 'stand', 'box', 'boks')) and 'recta' not in nm and 'ligne droite' not in nm:
            pit.append(P)
        elif not any(q in nm for q in ('kart', 'flat', 'long lap', 'rallycross')):
            trk.append(P)
    return trk, pit


def osm_data(cid, pr, Bd, tol, G=None, gtol=7.5):
    """Nodos OSM próximos y paralelos a la referencia Bd (y a la línea real G si hay): puntos, pesos, cobertura de Bd.
    Donde hay varias calzadas paralelas queda sólo la más próxima a la guía."""
    trk, _ = osm_lines(cid, pr)
    ref_ = Bd if G is None else G
    tr = cKDTree(Bd)
    tg_ = cKDTree(ref_)
    nb = len(Bd)
    m_ = len(ref_)
    tg = np.roll(ref_, -2, 0) - np.roll(ref_, 2, 0)
    tg /= np.hypot(*tg.T)[:, None]
    lim = tol if G is None else gtol
    best = np.full(m_, 1e9)
    segs = []
    for P in trk:
        seg = np.diff(P, axis=0)
        L = np.hypot(*seg.T)
        for i in range(len(seg)):
            if L[i] < .3:
                continue
            u = np.linspace(0, 1, max(2, int(L[i] / 3) + 1))[:, None]
            q = P[i] + u * seg[i]
            d, j = tg_.query(q)
            ok = (d < lim) & (np.abs(tg[j] @ (seg[i] / L[i])) > .88)
            if ok.mean() < .7:
                continue
            for q_ in range(-3, 4):
                np.minimum.at(best, (j[ok] + q_) % m_, d[ok])
            segs.append((P[i], seg[i], L[i], j[ok], d[ok]))
    pts, ws, cov = [], [], np.zeros(nb, bool)
    for p, sg, L, j, d in segs:
        if np.median(d - best[j]) > 1.2:
            continue
        pts.append(np.array([p, p + sg])); ws.append([.5, .5])
        if L > 30:
            f = np.arange(12, L - 11, 10)[:, None] / L
            pts.append(p + f * sg); ws.append(np.full(len(f), .15))
        u = np.linspace(0, 1, max(2, int(L / 3) + 1))[:, None]
        jj = tr.query(p + u * sg)[1]
        for q_ in range(-3, 4):
            cov[(jj + q_) % nb] = True
    if not pts:
        return np.zeros((0, 2)), np.zeros(0), cov
    return np.vstack(pts), np.concatenate(ws), cov


def build(cfg, pr, tol=6.0):
    """Curva cerrada fina (3 m) en metros de `pr` + ancho TUMFTM (o None) por punto + procedencia."""
    cid = cfg['id']
    c = bacinger(cfg['b'])
    B = np.c_[pr.fwd(c[:, 0], c[:, 1])]
    if cfg.get('rev'):
        B = B[::-1]
    lam = cfg.get('lam', 9000.)
    info = {}
    Bd = geom.resample_poly(B, 2)
    # guía: línea real medida, registrada sobre bacinger (y TUMFTM)
    G = None
    if cid in of1.KEY and not cfg.get('noref'):
        P0 = B
        if cfg.get('tum'):
            T, _ = tum_track(cfg['tum'], Bd)
            d, _ = cKDTree(geom.resample_poly(T, 1)).query(Bd)
            jj = cKDTree(Bd).query(T)[1]
            u = d < tol
            iv = np.minimum((geom.arclen(B)[:-1] / geom.arclen(B)[-1] * len(Bd)).astype(int), len(Bd) - 1)
            P0 = geom.fair(np.vstack([T[u[jj]], B[~u[iv]]]), np.ones(u[jj].sum() + (~u[iv]).sum()), B, lam)
        R = ref.Ref(cid, CACHE, P0)
        G = geom.resample_poly(R.line(P0, 2500.), 1.0)
        info['guia'] = R.err
    gt = cfg.get('w', 12) / 2 + cfg.get('gtol', 1.5)
    osmc = 0.0
    od = np.zeros((0, 2)); ow = np.zeros(0); cov = np.zeros(len(Bd), bool)
    if not cfg.get('noosm'):
        od, ow, cov = osm_data(cid, pr, Bd, cfg.get('otol', 14.0), G, gt)
        cov = np.convolve(np.tile(cov, 3).astype(float), np.ones(9), 'same')[len(cov):2 * len(cov)] > 8.5
        osmc = float(cov.mean())
        if osmc < .4:                                    # sólo retazos: mejor no mezclar
            od, ow, cov[:] = od[:0], ow[:0], False
    s = geom.arclen(B)
    iv = np.minimum((s[:-1] / s[-1] * len(Bd)).astype(int), len(Bd) - 1)
    # TUMFTM donde coincide el trazado
    use = np.zeros(len(Bd), bool)
    data, w = [], []
    tw = None
    if cfg.get('tum'):
        T, wt = tum_track(cfg['tum'], Bd)
        Td = geom.resample_poly(T, 1)
        d, j = cKDTree(Td).query(Bd)
        use = d < tol
        if G is not None:                                # y donde contiene a la línea real
            dg, jg = cKDTree(Td).query(G)
            bad = np.zeros(len(Bd), bool); bad[cKDTree(Bd).query(G[dg > gt + 1.5])[1]] = True
            use &= ~bad
        use = np.convolve(np.tile(~use, 3).astype(float), np.ones(31), 'same')[len(use):2 * len(use)] < .5
        dd, jj = cKDTree(Bd).query(T)
        ok = use[jj] & (dd < tol)
        data.append(T[ok]); w.append(np.full(ok.sum(), 1.0))
        tw = (T[ok], wt[ok])
    if len(od):
        ko = ~use[cKDTree(Bd).query(od)[1]]
        data.append(od[ko]); w.append(ow[ko])
    keep = ~use[iv] & ~cov[iv]
    if G is not None:                                    # vértices viejos o corridos: manda la línea medida
        half = cfg.get('w', 12) / 2
        tg = cKDTree(G)
        dB = tg.query(Bd)[0]
        far = np.convolve(np.tile(dB > half + 5.5, 3).astype(float), np.ones(13), 'same')[len(Bd):2 * len(Bd)] > 0
        keep &= ~far[iv]
        jg = cKDTree(Bd).query(G)[1]
        mg = far[jg] & ~use[jg] & ~cov[jg]
        data.append(G[mg][::3]); w.append(np.full(len(G[mg][::3]), .25))
        info['pormedida'] = float(far.mean())
    data.append(B[keep]); w.append(np.full(keep.sum(), cfg.get('wvert', 1.2)))
    L = np.diff(s)
    Bc = np.vstack([B, B[:1]])
    for i in range(len(B)):                              # relleno en rectas sin vértices
        if L[i] > 45 and keep[i]:
            f = np.arange(15, L[i] - 14, 10) / L[i]
            q = Bc[i] + f[:, None] * (Bc[i + 1] - Bc[i])
            if G is not None:
                q = q[tg.query(q)[0] < half + 5.5]
            data.append(q); w.append(np.full(len(q), .12))
    data, w = np.vstack(data), np.concatenate(w)
    P = geom.fair(data, w, B, lam, h=3.0, iters=12)
    d, _ = cKDTree(geom.resample_poly(P, .5)).query(data[w > .3])
    info.update(resid=float(np.sqrt(np.mean(d ** 2))), rmax=float(d.max()), tum=float(use.mean()), osm=osmc)
    # georreferencia fina contra OSM (edificios y calles vienen de ahí)
    if osmc > .5 and cfg.get('tum'):
        dd, jj = cKDTree(geom.resample_poly(P, .5)).query(od)
        m = dd < 5
        if m.sum() > 60:
            R_, t_ = ref.rigid(geom.resample_poly(P, .5)[jj[m]], od[m])
            sh = P @ R_.T + t_ - P
            info['georef'] = float(np.abs(sh).max())
            if np.abs(sh).max() < 6:
                P = P + sh
                if tw:
                    tw = (tw[0] @ R_.T + t_, tw[1])
    return P, tw, info


def contain(A, Ln, w, iters=3, mu=1.0, wave=110.):
    """Corre el eje lo mínimo (corrección suave) para que la línea real quede dentro de la pista."""
    n = len(A)
    fine = geom.resample_poly(Ln, .5)
    tr = cKDTree(fine)
    tot = 0.0
    for it in range(iters):
        _, N, _ = geom.frame(A)
        ds = geom.arclen(A)[-1] / n
        off = ((fine[tr.query(A)[1]] - A) * N).sum(1)
        lim = w / 2 - 1.05
        if np.all(np.abs(off) <= lim + .08):
            break
        D = geom._D(n, 2) / ds ** 2
        H = (mu * (wave / (2 * np.pi)) ** 4) * D.T @ D + mu * sp.identity(n)
        x = geom._box_qp(H.tocsc(), -(H @ off), -lim, lim, np.clip(off, -lim, lim))
        sh = off - x                                     # corrimiento del eje
        tot = max(tot, float(np.abs(sh).max()))
        A = A + N * sh[:, None]
        A, _ = geom.resample_spline(A, n)
    return A, tot


def min_radius(A, w, rmin=6.0, dmax=5.5):
    """Donde el radio del eje es menor que w/2 + rmin (el borde interno se plegaría) lo reemplaza por la
    curva de mínima curvatura dentro de una tolerancia lateral creciente."""
    n = len(A)
    h = geom.arclen(A)[-1] / n
    lim = 1 / (w / 2 + rmin)
    tol = np.full(n, .12)
    B = A
    for it in range(16):
        _, N, k = geom.frame(B)
        bad = np.abs(geom.smooth(k, .8)) > lim * 1.02
        if not bad.any() or tol.max() >= dmax:
            break
        g = np.clip(geom.smooth(bad.astype(float), 22 / h) * 6, 0, 1)
        tol = np.maximum(tol, np.minimum(tol + .45 * g, dmax))
        _, NA, kA = geom.frame(A)
        cap = .8 / np.maximum(np.abs(kA), 1e-3)          # no cruzar el centro de curvatura
        wl = np.minimum(tol, np.where(kA > 0, cap, 99)); wr = np.minimum(tol, np.where(kA < 0, cap, 99))
        e = geom.raceline(A, wl, wr, margin=0., short=0., iters=12)
        B, _ = geom.resample_spline(A + NA * e[:, None], n)
    return B


def from_line(A, Ln, w, n, iters=2, lam=3500.):
    """Eje corregido para que su línea óptima pase por la línea real (para fuentes imprecisas).
    Pocas iteraciones y corrección suave: si se itera de más aparecen ondas."""
    A, _ = geom.resample_spline(A, n)
    fine = geom.resample_poly(Ln, .5)
    tr = cKDTree(fine)
    for _ in range(iters):
        _, N, _ = geom.frame(A)
        h = np.full(n, w / 2)
        e = geom.raceline(A, h, h, margin=1.0, iters=8, short=1e-6)
        off = ((fine[tr.query(A)[1]] - A) * N).sum(1)
        sh = geom.smooth(off - e, 4.0)
        A = geom.fair(A + N * sh[:, None], np.full(n, .4), A, lam, h=3.0, iters=2)
        A, _ = geom.resample_spline(A, n)
    return A


def solve(cfg):
    """Itera centro y escala hasta que el bbox quede centrado y la longitud sea la oficial."""
    c = bacinger(cfg['b'])
    lon0, lat0 = (c[:, 0].min() + c[:, 0].max()) / 2, (c[:, 1].min() + c[:, 1].max()) / 2
    k = 1.0
    raw = None
    for _ in range(3):
        pr = Proj(lat0, lon0, k)
        P, tw, info = build(cfg, pr)
        Q, L = geom.resample_spline(P, len(P))
        if raw is None:
            raw = L
        ce, cn = (Q[:, 0].min() + Q[:, 0].max()) / 2, (Q[:, 1].min() + Q[:, 1].max()) / 2
        lon0, lat0 = map(float, pr.inv(ce, cn))
        k *= cfg['L'] / L
    pr = Proj(lat0, lon0, k)
    P, tw, info = build(cfg, pr)
    info.update(rawL=raw, k=k)
    return P, tw, pr, info
