"""Patrón de medida a partir de OpenF1: línea real, altura, meta, sectores, grilla, calle de boxes."""
from __future__ import annotations
import numpy as np
from scipy.spatial import cKDTree
import geom, of1


def _rot(P, deg):
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    return P @ np.array([[c, -s], [s, c]]).T


def rigid(src, dst, w=None):
    mx, my = np.average(src, axis=0, weights=w), np.average(dst, axis=0, weights=w)
    W = np.ones(len(src)) if w is None else w
    U, _, V = np.linalg.svd(((src - mx) * W[:, None]).T @ (dst - my))
    R = V.T @ np.diag([1, np.sign(np.linalg.det(V.T @ U.T))]) @ U.T
    return R, my - R @ mx


LAT = .25        # s: retraso medido entre los tiempos de vuelta y la posición (contra la grilla)


class Ref:
    def __init__(self, cid, cache, axis_pts, nq=6):
        o = of1.fetch(cid, cache, nq)
        self.o = o
        self.year = o['q'][0]['year'] if o['q'] else None
        laps = []
        for q in o['q']:
            A = q['loc']
            for l in q['laps']:
                m = (A[:, 0] >= l[0] - .6) & (A[:, 0] <= l[0] + l[1] + .6)
                if m.sum() > 100:
                    laps.append((A[m], l))
        self.laps = laps
        Bd = geom.resample_poly(axis_pts, 1.0)
        one = laps[0][0][:, 1:3]
        best = None
        for r0 in (0, 90, 180, 270):
            Q = geom.register(_rot(one, r0), Bd, 60)
            d = np.median(cKDTree(Bd).query(Q)[0])
            if best is None or d < best[0]:
                best = (d, Q)
        R, t = rigid(one, best[1])
        # afinar con todas las vueltas
        allp = np.vstack([l[0][:, 1:3] for l in laps])
        tr = cKDTree(Bd)
        for _ in range(40):
            Q = allp @ R.T + t
            d, j = tr.query(Q)
            R, t = rigid(allp, Bd[j], 1 / (1 + (d / 4) ** 2) ** 2)
        self.R, self.t = R, t
        self.err = float(np.median(tr.query(allp @ R.T + t)[0]))
        self.rot = float(np.degrees(np.arctan2(R[1, 0], R[0, 0])))

    def to(self, xy):
        return np.asarray(xy) @ self.R.T + self.t

    def cloud(self):
        P = np.vstack([self.to(l[0][:, 1:3]) for l in self.laps])
        z = np.concatenate([l[0][:, 3] for l in self.laps])
        return P, z

    def line(self, axis_pts, lam=1500.):
        """Línea real promediada y suavizada."""
        P, _ = self.cloud()
        Bd = geom.resample_poly(axis_pts, 1.0)
        d, _ = cKDTree(Bd).query(P)
        ok = d < max(16, 4 * np.median(d))
        return geom.fair(P[ok], np.full(ok.sum(), .35), axis_pts, lam, h=3.0, iters=8)

    def at_time(self, lap_i, t):
        A = self.laps[lap_i][0]
        return self.to(np.c_[np.interp(t, A[:, 0], A[:, 1]), np.interp(t, A[:, 0], A[:, 2])])

    def marks(self, X, ds):
        """s de meta, fin de S1, fin de S2 (medianas y dispersión) sobre el eje X."""
        tr = cKDTree(X)
        n = len(X)
        out = {}
        for name, f in (('start', lambda l: l[0]), ('end', lambda l: l[0] + l[1]),
                        ('s1', lambda l: l[0] + l[2] if l[2] else None),
                        ('s2', lambda l: l[0] + l[1] - l[4] if l[4] else None)):
            v = []
            for i, (_, l) in enumerate(self.laps):
                t = f(l)
                if t is not None:
                    v.append(tr.query(self.at_time(i, t - LAT))[1][0])
            if v:
                a = np.angle(np.exp(2j * np.pi * np.array(v) / n))
                c = np.angle(np.mean(np.exp(1j * a)))
                r = np.angle(np.exp(1j * (a - c)))
                out[name] = (float(((c + np.median(r)) / (2 * np.pi) % 1) * n * ds), float(np.std(r) / (2 * np.pi) * n * ds))
        return out
