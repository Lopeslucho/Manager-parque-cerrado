"""Geometría de pista: registro, suavizado, curvatura, línea de carrera y vuelta teórica.

Trabaja en metros con (e, n) = (este, norte). La conversión a (x, z) = (e, -n) se hace al escribir.
"""
from __future__ import annotations
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as spl
from scipy.interpolate import CubicSpline
from scipy.optimize import lsq_linear
from scipy.spatial import cKDTree


def arclen(P):
    d = np.hypot(*np.diff(np.vstack([P, P[:1]]), axis=0).T)
    return np.r_[0, np.cumsum(d)]


def resample_poly(P, ds):
    """Polilínea cerrada -> puntos cada ~ds por interpolación lineal."""
    s = arclen(P)
    n = max(8, int(round(s[-1] / ds)))
    t = np.arange(n) * s[-1] / n
    Q = np.vstack([P, P[:1]])
    return np.c_[np.interp(t, s, Q[:, 0]), np.interp(t, s, Q[:, 1])]


def resample_spline(P, n):
    """Curva cerrada densa -> n puntos a longitud de arco constante (spline cúbico periódico)."""
    for _ in range(3):
        s = arclen(P)
        cs = CubicSpline(s, np.vstack([P, P[:1]]), bc_type='periodic')
        # longitud real sobre una muestra 8x más fina
        t = np.linspace(0, s[-1], len(P) * 8 + 1)
        F = cs(t)
        a = np.r_[0, np.cumsum(np.hypot(*np.diff(F, axis=0).T))]
        P = cs(np.interp(np.arange(n) * a[-1] / n, a, t))
    return P, a[-1]


def register(T, B, iters=80):
    """ICP rígido (rotación + traslación) robusto de T (curva TUMFTM) sobre B (densa)."""
    tr = cKDTree(B)
    c0 = (T.min(0) + T.max(0)) / 2
    Q = T - c0 + (B.min(0) + B.max(0)) / 2
    for _ in range(iters):
        d, j = tr.query(Q)
        w = 1 / (1 + (d / 6) ** 2) ** 2
        mx, my = np.average(Q, axis=0, weights=w), np.average(B[j], axis=0, weights=w)
        U, _, V = np.linalg.svd(((Q - mx) * w[:, None]).T @ (B[j] - my))
        R = V.T @ np.diag([1, np.sign(np.linalg.det(V.T @ U.T))]) @ U.T
        Q = (Q - mx) @ R.T + my
    return Q


def _D(m, order):
    D = sp.identity(m, format='csr')
    S = sp.csr_matrix((np.ones(m), (np.arange(m), (np.arange(m) + 1) % m)), shape=(m, m)) - sp.identity(m)
    for _ in range(order):
        D = S @ D
    return D


def fair(data, w, P0, lam, h=3.0, iters=8):
    """Curva cerrada que minimiza Σ w |dist al dato|² + ∫ lam |p'''|² ds.

    `data` (k,2) con pesos w (k,) y `lam` escalar o función por punto de P0. P0 curva inicial cerrada.
    """
    P = resample_poly(P0, h)
    lamv = np.asarray(lam, float)
    for it in range(iters):
        m = len(P)
        # cada dato se asocia a su proyección en la curva actual, sin saltar de tramo
        fine = resample_poly(P, .5)
        tr = cKDTree(fine)
        _, j = tr.query(data)
        u = j * m / len(fine)
        i0 = np.floor(u).astype(int) % m
        f = u - np.floor(u)
        k = np.arange(len(data))
        A = sp.csr_matrix((np.r_[1 - f, f], (np.r_[k, k], np.r_[i0, (i0 + 1) % m])), shape=(len(data), m))
        D3 = _D(m, 3) / h ** 2.5
        lv = lamv if lamv.ndim == 0 else np.interp(np.arange(m) / m, np.arange(len(lamv)) / len(lamv), lamv)
        W = sp.diags(w)
        R = D3.T @ sp.diags(np.full(m, lv) if np.ndim(lv) == 0 else lv) @ D3
        N = (A.T @ W @ A + R + 1e-9 * sp.identity(m)).tocsc()
        lu = spl.splu(N)
        P = np.c_[lu.solve(A.T @ (w * data[:, 0])), lu.solve(A.T @ (w * data[:, 1]))]
        P = resample_poly(P, h)
    return P


def frame(P):
    """tangente, normal izquierda y curvatura (+ izquierda) de una curva cerrada a paso uniforme."""
    s = arclen(P)
    cs = CubicSpline(s, np.vstack([P, P[:1]]), bc_type='periodic')
    t = s[:-1]
    d1, d2 = cs(t, 1), cs(t, 2)
    v = np.hypot(*d1.T)
    T = d1 / v[:, None]
    N = np.c_[-T[:, 1], T[:, 0]]
    k = (d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]) / v ** 3
    return T, N, k


def smooth(a, sig):
    """Gauss periódico, sig en muestras."""
    n = len(a)
    f = np.fft.rfftfreq(n)
    return np.fft.irfft(np.fft.rfft(a) * np.exp(-2 * (np.pi * f * sig) ** 2), n)


def raceline(P, wl, wr, margin=1.0, short=0.0, iters=3, reg=2e-6):
    """Desplazamiento lateral (+izq.) de mínima curvatura dentro del ancho. `short` mezcla camino corto."""
    n = len(P)
    h = arclen(P)[-1] / n
    _, N, _ = frame(P)
    lo0, hi0 = -(wr - margin), wl - margin
    e = np.zeros(n)
    D2, D1 = _D(n, 2) / h ** 2, _D(n, 1) / h
    # centrar la 2a diferencia
    D2 = D2[(np.arange(n) - 1) % n]
    for _ in range(iters):
        Q = P + N * e[:, None]
        # la normal local y el paso cambian poco: linealización alrededor de la curva original
        A = sp.vstack([D2 @ sp.diags(N[:, 0]), D2 @ sp.diags(N[:, 1]),
                       short * D1 @ sp.diags(N[:, 0]), short * D1 @ sp.diags(N[:, 1]),
                       np.sqrt(reg) * D1])
        # peso por el paso real de la línea (curvatura geométrica, no paramétrica)
        st = np.hypot(*(np.roll(Q, -1, 0) - np.roll(Q, 1, 0)).T) / (2 * h)
        wt = np.r_[1 / st ** 1.5, 1 / st ** 1.5, np.ones(3 * n)]
        b = -np.r_[D2 @ P[:, 0], D2 @ P[:, 1], short * (D1 @ P[:, 0]), short * (D1 @ P[:, 1]), np.zeros(n)]
        r = lsq_linear(sp.diags(wt) @ A, wt * b, bounds=(lo0, hi0), method='trf', lsq_solver='lsmr',
                       lsmr_tol='auto', max_iter=60, tol=1e-9)
        e = r.x
    return e


def raceline_qp(P, wl, wr, margin=1.0, iters=3, short=0.0):
    """Igual que raceline pero con un método de puntos interiores propio (rápido y preciso)."""
    n = len(P)
    h = arclen(P)[-1] / n
    _, N, _ = frame(P)
    lo, hi = -(wr - margin), wl - margin
    D2, D1 = (_D(n, 2) / h ** 2)[(np.arange(n) - 1) % n], _D(n, 1) / h
    e = np.zeros(n)
    for _ in range(iters):
        Q = P + N * e[:, None]
        st = np.hypot(*(np.roll(Q, -1, 0) - np.roll(Q, 1, 0)).T) / (2 * h)
        W = sp.diags(1 / st ** 3)
        H = 1e-9 * sp.identity(n)
        g = np.zeros(n)
        for c in (0, 1):
            A2 = D2 @ sp.diags(N[:, c])
            A1 = D1 @ sp.diags(N[:, c])
            H = H + A2.T @ W @ A2 + short * A1.T @ A1
            g += A2.T @ (W @ (D2 @ P[:, c])) + short * (A1.T @ (D1 @ P[:, c]))
        H = (H + 2e-7 * D1.T @ D1).tocsc()
        sc = 1e4
        H, g = H * sc, g * sc
        # primal-dual
        x = np.clip(e, lo + .05, hi - .05)
        zl = np.ones(n) * .1; zu = np.ones(n) * .1
        for it in range(60):
            sl, su = x - lo, hi - x
            mu = (sl @ zl + su @ zu) / (2 * n)
            if mu < 1e-9:
                break
            sg = .15 * mu
            K = (H + sp.diags(zl / sl + zu / su)).tocsc()
            rhs = -(H @ x + g) + sg / sl - sg / su
            dx = spl.splu(K).solve(rhs)
            dzl = sg / sl - zl - zl / sl * dx
            dzu = sg / su - zu + zu / su * dx
            a = 1.0
            for s_, d_ in ((sl, dx), (su, -dx), (zl, dzl), (zu, dzu)):
                m = d_ < 0
                if m.any():
                    a = min(a, .98 * np.min(-s_[m] / d_[m]))
            x = x + a * dx; zl = zl + a * dzl; zu = zu + a * dzu
        e = x
    return e


# ---- vuelta teórica cuasiestacionaria (sólo para controlar geometría y ubicar sectores) ----
def lap(kline, step, y=None, bank=None, mu=1.86, cla=4.6, cda=1.22, m=810., P=735e3, vmax=97.):
    g, rho = 9.81, 1.19
    n = len(kline)
    step = np.broadcast_to(step, n)
    kk = np.abs(kline) + 1e-6
    b = np.zeros(n) if bank is None else np.radians(np.where(np.sign(kline) < 0, bank, -bank))
    gg = g * (1 + mu * 0 + np.tan(b) / mu)      # aporte del peralte
    q = .5 * rho * cla / m
    den = kk - mu * q
    v = np.where(den > 1e-6, np.sqrt(np.maximum(mu * gg / np.maximum(den, 1e-6), 1)), vmax)
    v = np.minimum(v, vmax)
    slope = np.zeros(n) if y is None else (np.roll(y, -1) - np.roll(y, 1)) / (2 * step)
    vv = v.copy()

    def lat(vi, ki):
        cap = mu * (g + q * vi * vi)
        return np.sqrt(max(0., 1 - min(1., (vi * vi * ki / cap)) ** 2)), cap
    for _ in range(2):
        for i in range(n):
            j = (i + 1) % n
            f, cap = lat(vv[i], kk[i])
            a = min(P * .93 / (m * max(vv[i], 15)), .62 * cap * f, 14.) - .5 * rho * cda * vv[i] ** 2 / m - g * slope[i]
            vv[j] = min(vv[j], np.sqrt(max(25., vv[i] ** 2 + 2 * a * step[i])))
        for i in range(n - 1, -1, -1):
            j = (i + 1) % n
            f, cap = lat(vv[j], kk[j])
            a = min(.95 * cap * f, 52.) + .5 * rho * cda * vv[j] ** 2 / m + g * slope[i]
            vv[i] = min(vv[i], np.sqrt(vv[j] ** 2 + 2 * max(a, 1) * step[i]))
    t = np.r_[0, np.cumsum(step / ((vv + np.roll(vv, -1)) / 2))]
    return vv, t


def fit_height(s, h, L, n, lam, tau=.35, ctrl=(), wctrl=60., iters=40, mask=None):
    """Perfil de altura periódico: mínimos cuadrados asimétricos (tau<.5 ignora copas y techos),
    penalizando la 2a derivada, con puntos de control (s, altura) de peso alto."""
    ds = L / n
    A = sp.csr_matrix((np.ones(len(s)), (np.arange(len(s)), np.round(s / ds).astype(int) % n)), shape=(len(s), n))
    D = (_D(n, 2) / ds ** 1.5)[(np.arange(n) - 1) % n]
    R = lam * D.T @ D
    w0 = np.ones(len(s)) if mask is None else mask.astype(float)
    w = w0.copy()
    C = Wc = None
    if len(ctrl):
        cs = np.array([c[0] for c in ctrl]); ch = np.array([c[1] for c in ctrl])
        C = sp.csr_matrix((np.ones(len(cs)), (np.arange(len(cs)), np.round(cs / ds).astype(int) % n)), shape=(len(cs), n))
    for _ in range(iters):
        N = A.T @ sp.diags(w) @ A + R + 1e-6 * sp.identity(n)
        b = A.T @ (w * h)
        if C is not None:
            N = N + wctrl * C.T @ C
            b = b + wctrl * (C.T @ ch)
        z = spl.splu(N.tocsc()).solve(b)
        r = h - A @ z
        w = w0 * np.where(r > 0, tau, 1 - tau) / np.sqrt(1 + (r / 3.) ** 2)
    return z
