"""Eje de pista de un circuito: fuentes, registro, suavizado, escala a la longitud oficial."""
from __future__ import annotations
import json, math, os
import numpy as np
from pyproj import Transformer
from scipy.spatial import cKDTree
import geom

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
    return P + N * ((wl - wr) / 2)[:, None] * .7, wr + wl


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


def osm_data(cid, pr, Bd, tol):
    """Nodos OSM próximos y paralelos a la referencia: puntos, pesos, tramo cubierto de Bd."""
    trk, _ = osm_lines(cid, pr)
    tr = cKDTree(Bd)
    nb = len(Bd)
    tg = np.roll(Bd, -2, 0) - np.roll(Bd, 2, 0)
    tg /= np.hypot(*tg.T)[:, None]
    pts, ws, cov = [], [], np.zeros(nb, bool)
    for P in trk:
        seg = np.diff(P, axis=0)
        L = np.hypot(*seg.T)
        for i in range(len(seg)):
            if L[i] < .3:
                continue
            m = max(2, int(L[i] / 4) + 1)
            u = np.linspace(0, 1, m)[:, None]
            q = P[i] + u * seg[i]
            d, j = tr.query(q)
            par = np.abs(tg[j] @ (seg[i] / L[i]))
            ok = (d < tol) & (par > .9)
            if ok.mean() < .7:
                continue
            for jj in j[ok]:
                cov[np.arange(jj - 3, jj + 4) % nb] = True
            pts.append(P[i:i + 2]); ws.append([.5, .5])
            if L[i] > 30:                                  # relleno débil en rectas
                f = np.arange(12, L[i] - 11, 10)[:, None] / L[i]
                pts.append(P[i] + f * seg[i]); ws.append(np.full(len(f), .15))
    if not pts:
        return np.zeros((0, 2)), np.zeros(0), cov
    return np.vstack(pts), np.concatenate(ws), cov


def build(cfg, pr, tol=6.0):
    """Curva cerrada fina (3 m) en metros de `pr` + ancho TUMFTM (o None) por punto + procedencia."""
    c = bacinger(cfg['b'])
    for a, b, pts in cfg.get('patch', []):       # reemplazo manual de vértices [a:b] por pts lon/lat
        c = np.vstack([c[:a], np.array(pts), c[b:]]) if a <= b else c
    B = np.c_[pr.fwd(c[:, 0], c[:, 1])]
    if cfg.get('rev'):
        B = B[::-1]
    Bd = geom.resample_poly(B, 2)
    data, w, src = [], [], []
    tw = None
    osmc = 0.0
    if cfg.get('id') and not cfg.get('noosm'):
        od, ow, cov = osm_data(cfg['id'], pr, Bd, cfg.get('otol', 14.0))
        osmc = float(cov.mean())
        if osmc > .4:                                    # referencia nueva: OSM + bacinger donde falte
            cov = np.convolve(np.tile(cov, 3).astype(float), np.ones(9), 'same')[len(cov):2 * len(cov)] > 8.5
            sB = geom.arclen(B)
            kv = ~cov[np.minimum((sB[:-1] / sB[-1] * len(Bd)).astype(int), len(Bd) - 1)]
            B = geom.fair(np.vstack([od, B[kv]]), np.r_[ow, np.full(kv.sum(), .6)], B, cfg.get('lam', 6000.), h=3.0)
            Bd = geom.resample_poly(B, 2)
            od, ow, cov = osm_data(cfg['id'], pr, Bd, 5.0)
            cov = np.convolve(np.tile(cov, 3).astype(float), np.ones(9), 'same')[len(cov):2 * len(cov)] > 8.5
    use = np.zeros(len(Bd), bool)
    if cfg.get('tum'):
        T, wt = tum_track(cfg['tum'], Bd)
        Td = geom.resample_poly(T, 1)
        d, j = cKDTree(Td).query(Bd)
        use = d < tol
        # quitar zonas usables de menos de 60 m y dejar 20 m de transición
        bad = np.convolve(np.tile(~use, 3).astype(float), np.ones(41), 'same')[len(use):2 * len(use)] > 0
        use = ~bad
        tr = cKDTree(Bd)
        dd, jj = tr.query(T)
        ok = use[jj] & (dd < tol)
        data.append(T[ok]); w.append(np.full(ok.sum(), 1.0)); src.append(np.ones(ok.sum()))
        tw = (T[ok], wt[ok])
    # vértices de bacinger fuera de la zona TUMFTM
    s = geom.arclen(B)
    iv = np.minimum((s[:-1] / s[-1] * len(Bd)).astype(int), len(Bd) - 1)
    keep = ~use[iv]
    wb = cfg.get('wvert', 1.6)
    if osmc > .4:
        jo = cKDTree(Bd).query(od)[1]
        ko = ~use[jo]
        data.append(od[ko]); w.append(ow[ko]); src.append(np.full(ko.sum(), 2.))
        keep = keep & ~cov[iv]
    data.append(B[keep]); w.append(np.full(keep.sum(), wb)); src.append(np.zeros(keep.sum()))
    # relleno en tramos largos sin vértices (rectas)
    L = np.diff(s)
    Bc = np.vstack([B, B[:1]])
    for i in range(len(B)):
        if L[i] > 45 and keep[i]:
            f = np.arange(15, L[i] - 14, 10) / L[i]
            data.append(Bc[i] + f[:, None] * (Bc[i + 1] - Bc[i])); w.append(np.full(len(f), .12)); src.append(np.zeros(len(f)))
    data, w = np.vstack(data), np.concatenate(w)
    P = geom.fair(data, w, B, cfg.get('lam', 9000.), h=3.0)
    d, _ = cKDTree(geom.resample_poly(P, .5)).query(data[w > .3] if (w > .3).any() else data)
    return P, tw, dict(resid=float(np.sqrt(np.mean(d ** 2))), rmax=float(d.max()), tum=float(use.mean()), osm=osmc)


def contain(A, Ln, w, sharp=1 / 160., iters=12):
    """Corre el eje lo mínimo para que la línea real quede dentro de la pista y toque los ápices."""
    n = len(A)
    fine = geom.resample_poly(Ln, .5)
    for it in range(iters):
        T, N, k = geom.frame(A)
        X = A
        d, j = cKDTree(fine).query(X)
        off = ((fine[j] - X) * N).sum(1)                # offset de la línea respecto del eje
        lim = w / 2 - 1.0
        sh = np.sign(off) * np.maximum(np.abs(off) - lim, 0)
        kl = geom.smooth(k, 2)
        pk = [i for i in range(n) if abs(kl[i]) > sharp and abs(kl[i]) == np.abs(np.take(kl, range(i - 6, i + 7), mode='wrap')).max()]
        for i in pk:
            sg = np.sign(kl[i])
            g = (lim[i] - 1.1) - sg * off[i]             # falta para rozar el interior
            if g > 0:
                r = (np.arange(n) - i + n / 2) % n - n / 2
                sh = sh - sg * min(g, 2.5) * np.exp(-.5 * (r / 4.5) ** 2)
        sh = geom.smooth(sh, 3.0)
        A = A + N * (.7 * sh)[:, None]
        A = geom.fair(A, np.full(n, .8), A, 2500., h=3.0, iters=1)
        A, _ = geom.resample_spline(A, n)
        if np.abs(sh).max() < .15:
            break
    return A, float(np.abs(sh).max())


def from_line(Ln, w, n, iters=14):
    """Eje tal que su línea de mínima curvatura (dentro de w) pase por la línea real."""
    A, _ = geom.resample_spline(Ln, n)
    fine = geom.resample_poly(Ln, .5)
    tr = cKDTree(fine)
    for _ in range(iters):
        _, N, _ = geom.frame(A)
        h = np.full(n, w / 2)
        e = geom.raceline(A, h, h, margin=.9, iters=6)
        Q = A + N * e[:, None]
        dn = geom.smooth(((fine[tr.query(Q)[1]] - Q) * N).sum(1), 2.0)
        A = geom.fair(A + N * (dn * .6)[:, None], np.full(n, .6), A, 6000., h=3.0, iters=2)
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
