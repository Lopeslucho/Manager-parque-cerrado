"""Geometria parametrica en numpy para los autos (sin bpy).

Marco del auto: (s, l, z) en metros. s = adelante, l = izquierda, z = arriba.
Origen: suelo, centro de la batalla. Cada superficie se evalua densa y despues
se muestrea segun el LOD, asi las normales y las UV son las mismas en todos.
"""
from __future__ import annotations
import re
import numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline
from scipy.ndimage import gaussian_filter1d, map_coordinates


# ---------------------------------------------------------------- curvas
class Curve:
    """Interpolacion monotona suavizada (sin sobrepicos y con curvatura continua)."""
    def __init__(self, xs, ys, smooth=0.05):
        xs = np.asarray(xs, float); ys = np.asarray(ys, float)
        o = np.argsort(xs); xs, ys = xs[o], ys[o]
        p = PchipInterpolator(xs, ys, axis=0)
        a, b = xs[0], xs[-1]
        g = np.linspace(a, b, 1200); h = g[1] - g[0]
        y = p(g)
        if smooth > 0:
            pad = int(4 * smooth / h) + 2
            k = np.arange(1, pad + 1)
            shp = (-1,) + (1,) * (y.ndim - 1)
            left = y[0] - k[::-1].reshape(shp) * (y[1] - y[0])
            right = y[-1] + k.reshape(shp) * (y[-1] - y[-2])
            y = gaussian_filter1d(np.concatenate([left, y, right]), smooth / h, axis=0, mode='nearest')[pad:-pad]
        self.g, self.y, self.a, self.b = g, y, a, b

    def __call__(self, x):
        x = np.clip(np.asarray(x, float), self.a, self.b)
        if self.y.ndim == 1:
            return np.interp(x, self.g, self.y)
        return np.stack([np.interp(x, self.g, self.y[:, k]) for k in range(self.y.shape[1])], -1)


def table(rows, smooth=0.05):
    """rows: lista [x, y1, y2...] -> funcion x -> [y1, y2...]"""
    a = np.array(rows, float)
    return Curve(a[:, 0], a[:, 1:] if a.shape[1] > 2 else a[:, 1], smooth)


def bez5(Pb, C, Pa, t, a=0.5, b=0.88):
    """esquina con curvatura continua (quintica) entre Pb y Pa con vertice C"""
    q = [Pb, Pb + a * (C - Pb), Pb + b * (C - Pb), Pa + b * (C - Pa), Pa + a * (C - Pa), Pa]
    bc = [1, 5, 10, 10, 5, 1]
    t = t[:, None]
    return sum(bc[k] * (1 - t) ** (5 - k) * t ** k * q[k] for k in range(6))


def _unit(v):
    return v / max(np.linalg.norm(v), 1e-9)


def fillet_poly(corners, radii, kc=14, ke=6, closed=False):
    """Polilinea con esquinas redondeadas. Cantidad de puntos constante.
    Devuelve (N,d) y los indices del medio de cada esquina."""
    C = np.asarray(corners, float); n = len(C)
    r = np.asarray(radii, float).copy()
    d = np.linalg.norm(np.roll(C, -1, 0) - C, axis=1)
    rng = list(range(n)) if closed else list(range(1, n - 1))
    rin = np.zeros(n); rout = np.zeros(n)
    for i in rng:
        rin[i] = r[i]; rout[i] = r[i]
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        tot = rout[i] + rin[j]
        if tot > 0.98 * d[i]:
            f = 0.98 * d[i] / max(tot, 1e-9)
            rout[i] *= f; rin[j] *= f
    te = np.linspace(0, 1, ke + 1); tc = np.linspace(0, 1, kc + 1)
    out, marks, cnt, prev, first = [], [], 0, None, None
    if not closed:
        prev = C[0]; out.append(C[0][None]); cnt = 1
    for i in rng:
        a = C[(i - 1) % n]; b = C[(i + 1) % n]
        Pb = C[i] + _unit(a - C[i]) * rin[i]
        Pa = C[i] + _unit(b - C[i]) * rout[i]
        if prev is None:
            out.append(Pb[None]); cnt += 1; first = Pb
        else:
            out.append(prev + (Pb - prev) * te[1:, None]); cnt += ke
        marks.append(cnt + kc // 2 - 1)
        out.append(bez5(Pb, C[i], Pa, tc)[1:]); cnt += kc
        prev = Pa
    end = first if closed else C[-1]
    out.append(prev + (end - prev) * te[1:, None])
    return np.concatenate(out), marks


# ---------------------------------------------------------------- superficies
def _norm(v):
    l = np.linalg.norm(v, axis=-1, keepdims=True)
    return v / np.maximum(l, 1e-12)


class Surf:
    """Superficie densa P[M,N,3] con normales y coordenadas de despliegue en metros."""
    def __init__(self, P, wrapV=False, wrapU=False, flip=False, jref=None, outward=None, poleU=(False, False)):
        P = np.asarray(P, float)
        self.P = P; M, N, _ = P.shape

        def diff(A, axis, wrap):
            if wrap:
                B = np.moveaxis(A, axis, 0)
                B2 = np.concatenate([B[-2:-1], B, B[1:2]])
                return np.moveaxis(B2[2:] - B2[:-2], 0, axis)
            return np.gradient(A, axis=axis)
        n = np.cross(diff(P, 0, wrapU), diff(P, 1, wrapV))
        ln = np.linalg.norm(n, axis=-1)
        bad = ln < 1e-9 * max(ln.max(), 1e-12) + 1e-15
        n = _norm(n)
        for i, j in zip(*np.nonzero(bad)):
            for r in range(1, max(M, N)):
                c = [n[ii, jj] for ii, jj in ((i - r, j), (i + r, j), (i, j - r), (i, j + r))
                     if 0 <= ii < M and 0 <= jj < N and not bad[ii, jj]]
                if c:
                    n[i, j] = _norm(np.sum(c, 0)); break
        for k, flag in ((0, poleU[0]), (-1, poleU[1])):
            if flag: n[k] = _norm(n[k].mean(0))
        s = 1.0
        if outward is not None:
            o = np.asarray(outward(P) if callable(outward) else P - np.asarray(outward))
            s = 1.0 if np.nansum(n * o) >= 0 else -1.0
        if flip: s = -s
        self.sgn = s
        self.N = n * s
        if jref is None: jref = N // 2
        lu = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[:, jref], axis=0), axis=1))])
        lv = np.concatenate([np.zeros((M, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), axis=1)], 1)
        lv = lv - lv[:, jref:jref + 1]
        self.C = np.stack([np.repeat(lu[:, None], N, 1), lv], -1)
        if s < 0: self.C[..., 0] *= -1   # (dP/da x dP/db).N > 0: el texto no sale espejado

    def pick(self, axis, n, must=(), wc=0.5):
        """n intervalos repartidos segun largo + curvatura, pasando por los indices obligatorios"""
        P = self.P if axis == 0 else np.swapaxes(self.P, 0, 1)
        No = self.N if axis == 0 else np.swapaxes(self.N, 0, 1)
        L = np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1)
        A = np.percentile(np.arccos(np.clip((No[1:] * No[:-1]).sum(-1), -1, 1)), 80, axis=1)
        w = (1 - wc) * L / max(L.sum(), 1e-9) + wc * A / max(A.sum(), 1e-9) + 1e-7
        c = np.concatenate([[0], np.cumsum(w)])
        must = sorted(set([0, len(c) - 1] + [int(m) for m in must]))
        segs = list(zip(must[:-1], must[1:]))
        ideal = np.array([(c[b] - c[a]) / c[-1] * n for a, b in segs])
        cnt = np.maximum(1, np.round(ideal)).astype(int)
        while cnt.sum() > max(n, len(segs)):
            cnt[np.argmax(cnt - ideal - (cnt <= 1) * 1e6)] -= 1
        while cnt.sum() < n:
            cnt[np.argmin(cnt - ideal)] += 1
        res = [0.0]
        for (a, b), m in zip(segs, cnt):
            t = np.linspace(c[a], c[b], m + 1)[1:-1]
            res += list(np.interp(t, c, np.arange(len(c)))) + [float(b)]
        return np.array(res)

    def sample(self, ui, vi):
        uu, vv = np.meshgrid(ui, vi, indexing='ij')
        f = lambda A: np.stack([map_coordinates(A[..., k], [uu, vv], order=1, mode='nearest') for k in range(A.shape[-1])], -1)
        return f(self.P), _norm(f(self.N)), f(self.C)


# ---------------------------------------------------------------- malla
class Mesh:
    """Acumulador de piezas. Cada pieza tiene carta y coordenadas para UV0 (chart, C) y UV1 (chart1, C1)."""
    def __init__(self, lod=0):
        self.parts = []
        self.lod = lod

    def L(self, *n):
        """cantidad segun LOD"""
        return n[min(self.lod, len(n) - 1)]

    def add(self, node, mat, V, N, F, chart, C):
        if len(F) == 0: return
        c = np.asarray(C, float)
        self.parts.append(dict(node=node, mat=mat, V=np.asarray(V, float), N=np.asarray(N, float),
                               F=np.asarray(F, int), chart=chart, C=c, chart1=chart, C1=c))

    def both(self, other):
        """agrega las piezas de otra malla (lado izquierdo) y su espejo derecho.
        _L -> _R en cartas de UV0; UV1 (oclusion) se comparte porque es simetrica."""
        for p in other.parts:
            self.parts.append(p)
            q = dict(p)
            q['V'] = mirror(p['V']); q['N'] = mirror(p['N']); q['F'] = p['F'][:, ::-1]
            q['C'] = p['C'] * [-1, 1]
            q['node'] = p['node'].replace('FL', 'FR').replace('RL', 'RR')
            c = p['chart']
            q['chart'] = re.sub(r'_L(?=_|$)', '_R', c) if re.search(r'_L(?=_|$)', c) else c + '_R'
            self.parts.append(q)

    def extend(self, other):
        self.parts += other.parts

    def tris(self, node=None):
        return sum(len(p['F']) for p in self.parts if node is None or p['node'] == node)


def chart_boxes(parts, k='chart', c='C'):
    out = {}
    for p in parts:
        C = p[c]; bb = [C[:, 0].min(), C[:, 1].min(), C[:, 0].max(), C[:, 1].max()]
        o = out.get(p[k])
        out[p[k]] = bb if o is None else [min(o[0], bb[0]), min(o[1], bb[1]), max(o[2], bb[2]), max(o[3], bb[3])]
    return out


def grid_faces(m, n, flip):
    i, j = np.meshgrid(np.arange(m - 1), np.arange(n - 1), indexing='ij')
    a = (i * n + j).ravel(); b = a + n; c = b + 1; d = a + 1
    q = [(a, b, c), (a, c, d)] if not flip else [(a, c, b), (a, d, c)]
    return np.concatenate([np.stack(t, 1) for t in q])


def clean(V, F):
    A = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    return F[np.linalg.norm(A, axis=1) > 2e-9]


def emit(mesh, surf, node, mat, chart, nu, nv, mustU=(), mustV=(), wc=0.5, ui=None, vi=None):
    if ui is None: ui = surf.pick(0, nu, mustU, wc)
    if vi is None: vi = surf.pick(1, nv, mustV, wc)
    P, N, C = surf.sample(ui, vi)
    V = P.reshape(-1, 3)
    F = clean(V, grid_faces(len(ui), len(vi), surf.sgn < 0))
    mesh.add(node, mat, V, N.reshape(-1, 3), F, chart, C.reshape(-1, 2))
    return ui, vi


def cap_ring(mesh, ring, normal, node, mat, chart, C=None):
    """tapa plana de un anillo cerrado (sin repetir el primero), en tira simetrica"""
    ring = np.asarray(ring); n = len(ring)
    nn = _norm(np.asarray(normal, float))
    F, lo, hi, turn = [], 0, n - 1, True
    while hi - lo >= 2:
        if turn: F.append([lo, lo + 1, hi]); lo += 1
        else: F.append([lo, hi - 1, hi]); hi -= 1
        turn = not turn
    F = np.array(F)
    A = np.cross(ring[F[:, 1]] - ring[F[:, 0]], ring[F[:, 2]] - ring[F[:, 0]])
    if (A @ nn).sum() < 0: F = F[:, ::-1]
    if C is None:
        t1 = _norm(np.cross([0, 0, 1.0], nn) if abs(nn[2]) < 0.9 else np.cross([1.0, 0, 0], nn))
        t2 = np.cross(nn, t1)
        C = np.stack([(ring - ring.mean(0)) @ t1, (ring - ring.mean(0)) @ t2], 1)
    mesh.add(node, mat, ring, np.repeat(nn[None], n, 0), F, chart, C)


# ---------------------------------------------------------------- primitivas
def tube(mesh, rings, node, mat, chart, nu, nv, caps=(True, True), jref=None, wc=0.5, mustV=(), mustU=(),
         poleU=(False, False), inward=False):
    """anillos densos [M,N,3] cerrados (ultimo == primero)"""
    R = np.asarray(rings, float)
    cen = R[:, :-1].mean(1, keepdims=True)
    s = Surf(R, wrapV=True, outward=lambda P: P - cen, jref=jref, poleU=poleU, flip=inward)
    ui, vi = emit(mesh, s, node, mat, chart, nu, nv, wc=wc, mustV=mustV, mustU=mustU)
    P, N, C = s.sample(ui, vi)
    for k, k2 in ((0, 1), (-1, -2)):
        if caps[k]:
            d = cen[k, 0] - cen[k2, 0]
            cap_ring(mesh, P[k][:-1], d, node, mat, chart, C[k][:-1])
    return s


def frame_path(path, up=(0, 0, 1.0)):
    path = np.asarray(path, float)
    T = _norm(np.gradient(path, axis=0)); up = np.asarray(up, float)
    U = np.zeros_like(path)
    a = up - (up @ T[0]) * T[0]
    if np.linalg.norm(a) < 1e-3: a = np.array([1.0, 0, 0]) - T[0][0] * T[0]
    U[0] = _norm(a)
    for i in range(1, len(path)):
        U[i] = _norm(U[i - 1] - (U[i - 1] @ T[i]) * T[i])
    return T, U, np.cross(T, U)


def smooth_path(pts, n=80):
    p = np.asarray(pts, float)
    d = np.concatenate([[0], np.cumsum(np.sqrt(np.linalg.norm(np.diff(p, axis=0), axis=1)))])
    q = CubicSpline(d, p, axis=0, bc_type='natural')(np.linspace(0, d[-1], 800))
    return resample_poly(q, n)


def resample_poly(p, n):
    p = np.asarray(p, float)
    l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    t = np.linspace(0, l[-1], n)
    return np.stack([np.interp(t, l, p[:, k]) for k in range(p.shape[1])], 1)


def ellipse(k=48, a=1.0, b=1.0, e=2.0):
    th = np.linspace(0, 2 * np.pi, k + 1)
    c, s = np.cos(th), np.sin(th)
    return np.stack([a * np.sign(c) * np.abs(c) ** (2 / e), b * np.sign(s) * np.abs(s) ** (2 / e)], 1)


def airfoil(k=40, t=0.12, camber=0.0, te=0.012, pc=0.42):
    """anillo cerrado BF sup -> BA -> BF inf. x: 0 = borde de ataque, 1 = borde de fuga.
    camber > 0 = panza hacia +y"""
    b = np.linspace(0, np.pi, k + 1)
    x = (1 - np.cos(b)) / 2
    yt = 5 * t * (0.2969 * np.sqrt(x) - 0.1260 * x - 0.3516 * x ** 2 + 0.2843 * x ** 3 - 0.1015 * x ** 4)
    yt = np.maximum(yt, te * 0.5 * np.sqrt(x))
    m, p = camber, pc
    yc = np.where(x < p, m / p ** 2 * (2 * p * x - x ** 2), m / (1 - p) ** 2 * ((1 - 2 * p) + 2 * p * x - x ** 2))
    dy = np.where(x < p, 2 * m / p ** 2 * (p - x), 2 * m / (1 - p) ** 2 * (p - x))
    th = np.arctan(dy)
    up = np.stack([x - yt * np.sin(th), yc + yt * np.cos(th)], 1)
    lo = np.stack([x + yt * np.sin(th), yc - yt * np.cos(th)], 1)
    ring = np.concatenate([up[::-1], lo[1:]])
    return np.concatenate([ring, ring[:1]])


def strut(mesh, a, b, node, chord, thick, nseg=1, nv=10, mat='carbon', chart=None, dirc=(1, 0, 0), taper=(1.0, 1.0),
          caps=(False, False), wide=0.0):
    """brazo con perfil aerodinamico; wide = ensanche en los encastres"""
    a, b = np.asarray(a, float), np.asarray(b, float)
    T = _norm(b - a); d = np.asarray(dirc, float); d = _norm(d - (d @ T) * T); w = np.cross(T, d)
    af = airfoil(20, thick / chord, 0, te=0.05)
    t = np.linspace(0, 1, 40)
    sc = taper[0] + (taper[1] - taper[0]) * t
    if wide: sc = sc * (1 + wide * (np.exp(-(t / 0.09) ** 2) + np.exp(-((1 - t) / 0.09) ** 2)))
    R = np.stack([a + (b - a) * ti + (0.5 - af[:, :1]) * chord * k * d + af[:, 1:] * chord * k * w for ti, k in zip(t, sc)])
    tube(mesh, R, node, mat, chart, nseg, nv, caps=caps)


def rod(mesh, pts, r, node, mat, chart, nu=1, nv=8, caps=(True, True), n=30, rb=None, up=(0, 0, 1.0), e=2.0):
    """tubo de seccion eliptica r x rb a lo largo de un camino"""
    p = resample_poly(pts, n) if len(pts) == 2 else smooth_path(pts, n)
    T, U, W = frame_path(p, up)
    el = ellipse(32, 1, 1, e)
    rr = r(np.linspace(0, 1, n)) if callable(r) else np.full(n, r)
    r2 = rb(np.linspace(0, 1, n)) if callable(rb) else (np.full(n, rb) if rb is not None else rr)
    R = p[:, None] + el[None, :, :1] * rr[:, None, None] * W[:, None] + el[None, :, 1:] * r2[:, None, None] * U[:, None]
    return tube(mesh, R, node, mat, chart, nu, nv, caps=caps)


def plate(mesh, mid, h, node, mat, chart, nu, nv, both=True, edge=True, mustU=(), mustV=(), mat2=None, wc=0.5):
    """chapa de espesor 2h alrededor de una superficie media densa [M,N,3].
    chart_a = cara hacia la normal (du x dv), chart_b = la otra. h puede ser matriz [M,N,1]."""
    mid = np.asarray(mid, float)
    s0 = Surf(mid)
    A = Surf(mid + s0.N * h); B = Surf(mid - s0.N * h, flip=True)
    ui = A.pick(0, nu, mustU, wc); vi = A.pick(1, nv, mustV, wc)
    emit(mesh, A, node, mat, chart + '_a', nu, nv, ui=ui, vi=vi)
    if both: emit(mesh, B, node, mat2 or mat, chart + '_b', nu, nv, ui=ui, vi=vi)
    if edge:
        PA, NA, CA = A.sample(ui, vi); PB, _, _ = B.sample(ui, vi)
        nu_, nv_ = len(ui), len(vi)
        per = [(i, 0) for i in range(nu_)] + [(nu_ - 1, j) for j in range(1, nv_)] + \
              [(i, nv_ - 1) for i in range(nu_ - 2, -1, -1)] + [(0, j) for j in range(nv_ - 2, -1, -1)]
        ia = np.array([p[0] for p in per]); ja = np.array([p[1] for p in per])
        a, b, c, nm = PA[ia, ja], PB[ia, ja], CA[ia, ja], NA[ia, ja]
        V, N, F, C = [], [], [], []
        for k in range(len(per) - 1):
            e = a[k + 1] - a[k]
            if np.linalg.norm(e) < 1e-7: continue
            nn = np.cross(nm[k], e) * -1; ln = np.linalg.norm(nn)
            if ln < 1e-12: continue
            nn = nn / ln; q = len(V)
            V += [a[k], a[k + 1], b[k + 1], b[k]]; N += [nn] * 4; C += [c[k], c[k + 1], c[k + 1], c[k]]
            F += [[q, q + 1, q + 2], [q, q + 2, q + 3]]
        V, N, F, C = map(np.array, (V, N, F, C))
        # recorrido antihorario visto desde la normal -> e x n apunta hacia afuera
        fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        bad = (fn * N[F[:, 0]]).sum(-1) < 0
        F[bad] = F[bad][:, ::-1]
        mesh.add(node, mat, V, N, F, chart + '_a', C)
    return A, B


def revolve(prof, n=96, axis='l', center=(0, 0, 0), a0=0.0, a1=2 * np.pi):
    """prof (K,2): (x sobre el eje, radio) -> [K,n+1,3]"""
    prof = np.asarray(prof, float)
    th = np.linspace(a0, a1, n + 1)
    P = np.zeros((len(prof), n + 1, 3))
    x, r = prof[:, :1], prof[:, 1:]
    ax = {'s': (0, 1, 2), 'l': (1, 2, 0), 'z': (2, 0, 1)}[axis]
    P[..., ax[0]] = x; P[..., ax[1]] = r * np.cos(th); P[..., ax[2]] = r * np.sin(th)
    return P + np.asarray(center, float)


def lathe(mesh, prof, node, mat, chart, nu, nv, axis='l', center=(0, 0, 0), flip=False, mustU=(), wc=0.6, n=128, a0=0.0, a1=2 * np.pi):
    """solido de revolucion. El perfil se recorre de modo que la normal (dprof girada) apunte afuera;
    flip la invierte."""
    P = revolve(prof, n, axis, center, a0, a1)
    full = abs(a1 - a0 - 2 * np.pi) < 1e-6
    s = Surf(P, wrapV=full, flip=flip)
    vi = np.linspace(0, n, nv + 1)
    emit(mesh, s, node, mat, chart, nu, nv, vi=vi, mustU=mustU, wc=wc)
    return s


def rbox(mesh, center, size, r, node, mat, chart, axes=None, nu=6, nv=16, taper=None):
    """caja redondeada con ejes propios (el primero es el eje de extrusion)"""
    c = np.asarray(center, float); sx, sy, sz = [x / 2 for x in size]
    r = min(r, sx * 0.95, sy * 0.95, sz * 0.95)
    A = np.eye(3) if axes is None else np.array([_norm(np.asarray(a, float)) for a in axes])
    sq, _ = fillet_poly([[sy, sz], [-sy, sz], [-sy, -sz], [sy, -sz]], [r * 1.6] * 4, kc=10, ke=4, closed=True)
    th = np.linspace(0, np.pi / 2, 9)
    # perfil de cuarto de circulo: en el extremo la seccion se retrae r
    half = [(-sx + r * (1 - np.cos(t)), r * (1 - np.sin(t))) for t in th]
    prof = half + [(-x, q) for x, q in half[::-1]]
    rings = []
    for x, q in prof:
        k = 1.0 if taper is None else 1 + (taper - 1) * (x + sx) / (2 * sx)
        rings.append(np.stack([np.full(len(sq), x), sq[:, 0] * k * (sy - q) / sy, sq[:, 1] * k * (sz - q) / sz], 1))
    R = c + np.array(rings) @ A
    if np.linalg.det(A) < 0: R = R[:, ::-1]
    tube(mesh, R, node, mat, chart, nu, nv, caps=(True, True), wc=0.8)


def mirror(P):
    Q = np.array(P, float); Q[..., 1] *= -1
    return Q


def bolt(mesh, c, n, r, h, node, mat='metal', chart='bulones', nv=6):
    """tornillo corto: anillo y tapa"""
    c = np.asarray(c, float); n = _norm(np.asarray(n, float))
    rod(mesh, [c - n * h * 0.2, c + n * h], r, node, mat, chart, 1, nv, caps=(False, True), n=4)
