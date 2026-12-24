"""Auto de F1 2026 generico, definido por superficies parametricas.

Cotas tomadas de los volumenes de referencia del Apendice C2 del reglamento
tecnico FIA 2026 (RV-*, RS-*). Marco: s adelante, l izquierda, z arriba.
En este archivo z es la Z del reglamento (0 = plano de referencia); al final
se suma ZO, la altura al suelo.
"""
from __future__ import annotations
import numpy as np
from f1geom import *
from f1geom import _norm

ZO = 0.038            # altura del plano de referencia sobre el suelo
XF, XR = 1.70, -1.70  # ejes
RF, RR = 0.3525, 0.355
WF, WR = 0.300, 0.395      # ancho de seccion del neumatico
YF, YR = 0.95 - WF / 2, 0.95 - WR / 2
ZF, ZR = RF - ZO, RR - ZO  # centro de rueda en z de reglamento
SC = -0.17            # XC = 0 (fondo del habitaculo)

sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))

# ------------------------------------------------------------------ monocasco
#  s: zt | w1 z1 r1 | w2 z2 r2 | w3 z3 r3 | z4
TUB = table([
    [2.88, .222, .066, .218, .035, .098, .190, .040, .076, .156, .035, .152],
    [2.60, .322, .068, .317, .040, .108, .264, .055, .080, .192, .050, .186],
    [2.30, .421, .079, .415, .045, .123, .336, .065, .088, .224, .060, .217],
    [2.00, .505, .097, .498, .050, .141, .402, .080, .098, .250, .070, .243],
    [1.76, .556, .112, .548, .052, .156, .440, .090, .105, .260, .080, .253],
    [1.45, .600, .136, .592, .054, .181, .470, .110, .118, .252, .090, .244],
    [1.15, .625, .162, .617, .054, .209, .490, .130, .135, .222, .090, .212],
    [0.88, .638, .189, .631, .050, .239, .500, .140, .155, .172, .090, .162],
    [0.70, .640, .210, .634, .045, .258, .505, .150, .175, .118, .080, .108],
    [0.42, .642, .232, .638, .040, .278, .520, .150, .205, .060, .060, .050],
    [0.18, .655, .240, .652, .040, .287, .530, .150, .218, .042, .050, .036],
    [0.02, .690, .242, .687, .045, .288, .550, .150, .220, .040, .050, .036],
    [-.12, .722, .241, .719, .048, .286, .575, .150, .220, .040, .050, .036],
    [-.32, .728, .240, .725, .050, .284, .580, .150, .220, .040, .050, .036]], 0.07)

COCK = (0.70, 0.40)   # frente de la abertura / donde ya es paralela

def y_open(s):
    s = np.asarray(s, float)
    t = np.clip((s - COCK[1]) / (COCK[0] - COCK[1]), 0, 1)
    y = 0.188 * np.sqrt(np.maximum(1 - t ** 2.4, 0))
    return np.where(s >= COCK[0], 0, y)

def tub_corners(s, yo=0.0):
    zt, w1, z1, r1, w2, z2, r2, w3, z3, r3, z4 = TUB(s)
    w0 = max(0.45 * w1, yo + 0.012)
    return ([(yo, zt), (w0, zt), (w1, z1), (w2, z2), (w3, z3), (0, z4)],
            [0, 0.10 if yo < 0.01 else 0.02, r1, r2, r3, 0])

# ------------------------------------------------------------------ cubierta + pontones
#  s: F(w z r) B(w z r) S(w z r) H(w z r) g(w z r) c4(w z r) c5(w z r) c6(w z r) c7(w z)
_rear = [
    [-.17, .064, .962, .055, .110, .840, .050, .140, .733, .050, .241, .7185, .050, .262, .650, .050, .662, .574, .055, .688, .430, .080, .395, .195, .115, .352, .045],
    [-.45, .046, .963, .042, .098, .862, .070, .146, .735, .080, .226, .682, .080, .270, .590, .080, .648, .545, .058, .672, .385, .090, .405, .155, .110, .358, .045],
    [-.75, .020, .943, .020, .054, .855, .090, .138, .705, .100, .203, .622, .090, .256, .516, .090, .606, .490, .060, .622, .318, .090, .388, .130, .100, .340, .045],
    [-1.05, .012, .898, .011, .028, .795, .090, .116, .655, .100, .172, .555, .085, .226, .440, .090, .515, .405, .060, .522, .245, .080, .336, .110, .080, .294, .050],
    [-1.30, .010, .862, .009, .020, .735, .080, .096, .602, .080, .146, .500, .070, .192, .385, .070, .392, .328, .055, .394, .200, .065, .272, .110, .055, .238, .070],
    [-1.52, .008, .832, .007, .016, .665, .070, .080, .542, .060, .122, .450, .060, .156, .355, .050, .270, .284, .045, .272, .200, .050, .208, .142, .040, .186, .110],
    [-1.66, .007, .806, .006, .014, .610, .050, .070, .505, .050, .103, .430, .050, .128, .355, .040, .192, .282, .038, .198, .220, .040, .165, .165, .030, .150, .150]]
REAR = table(_rear, 0.10)
#  parte delantera del ponton: c4 c5 c6 c7
PODF = table([
    [0.46, .646, .590, .085, .668, .458, .070, .246, .392, .070, .196, .056],
    [0.20, .672, .587, .065, .690, .448, .068, .312, .310, .095, .258, .046],
    [0.02, .673, .583, .055, .693, .440, .075, .362, .246, .110, .315, .045],
    [-.17, .662, .574, .055, .688, .430, .080, .395, .195, .115, .352, .045],
    [-.30, .656, .560, .056, .681, .408, .085, .401, .175, .112, .356, .045]], 0.05)
SLIP = 0.42  # boca del ponton

def lip_warp(y, z, s):
    """retrasa la boca hacia afuera y hacia abajo (labio superior adelantado)"""
    k = sm(s, -0.30, SLIP)
    f = 0.048 * sm(z, .42, .60) - 0.098 * np.clip((y - .28) / .40, 0, 1.1) ** 2 - 0.050 * sm(-z, -.52, -.36) * sm(y, .24, .42)
    return k * f

def pod_corners(s):
    """tira de ponton: desde el hombro del monocasco hasta el piso"""
    if s >= SC:
        t = TUB(s)
        H = np.array([t[1], t[2]]); T2 = np.array([t[4], t[5]]); T3 = np.array([t[7], t[8]])
        g = H + (T2 - H) * 0.30
        c = PODF(s)
        rg = .045
        P = [H + [0.0008, 0], g + [0.0008, 0], c[0:2], c[3:5], c[6:8], c[9:11]]
        R = [0, rg, c[2], c[5], c[8], 0]
    else:
        q = REAR(s)
        k = sm(s, -0.40, SC)  # empalme con la seccion delantera
        t = TUB(s); H0 = np.array([t[1] + .0008, t[2]]); T2 = np.array([t[4], t[5]])
        g0 = H0 + (T2 - H0) * .30
        H = q[9:11] * (1 - k) + H0 * k; g = q[12:14] * (1 - k) + g0 * k
        rg = q[14] * (1 - k) + .045 * k
        P = [H, g, q[15:17], q[18:20], q[21:23], q[24:26]]
        R = [0, rg, q[17], q[20], q[23], 0]
    return np.array(P), np.array(R)

def cover_corners(s):
    q = REAR(s); P, R = pod_corners(s)
    c = [(0, q[1]), (q[0], q[1]), (q[3], q[4]), (q[6], q[7]), P[0], P[1], P[2]]
    r = [0, q[2], q[5], q[8], q[11], R[1], 0]
    return c, r

def cover_warp(z, s):
    """borde de fuga de la aleta inclinado"""
    return 0.10 * sm(-s, 1.30, 1.66) * np.clip((z - .56) / .25, 0, 1)


def build_body(m):
    L = m.L
    # ---- trompa y monocasco (carta que envuelve de abajo-izq a abajo-der)
    ss = np.concatenate([2.90 - 0.075 * (1 - np.cos(np.linspace(0, np.pi / 2, 26))), np.linspace(2.825, COCK[0], 150)[1:]])
    rows = []
    for s in ss:
        c, r = tub_corners(min(s, 2.88))
        h, _ = fillet_poly(c, r, 14, 7)
        # punta redondeada: contrae hacia el centro
        d = (2.90 - s) / 0.075
        k = np.sqrt(max(1 - (1 - min(d, 1)) ** 2, 0)) ** 0.8 if d < 1 else 1.0
        zc = 0.184
        h = np.stack([h[:, 0] * (0.0 + k), zc + (h[:, 1] - zc) * k], 1)
        full = np.concatenate([(h * [1, 1])[::-1], (h * [-1, 1])[1:]])
        rows.append(np.column_stack([np.full(len(full), s), full]))
    P = np.array(rows)
    N = P.shape[1]
    s0 = Surf(P, outward=lambda P: P - np.stack([P[..., 0], 0 * P[..., 0], P[..., 2].mean(1, keepdims=True) + 0 * P[..., 0]], -1), poleU=(True, False))
    ui, vi = emit(m, s0, 'body', 'livery', 'nariz', L(44, 13, 6), L(44, 12, 8), mustV=[N // 2])
    # ---- costados del habitaculo (izq y der con cartas propias)
    left = Mesh(m.lod)
    ss = np.concatenate([COCK[0] - (COCK[0] - COCK[1]) * (1 - np.cos(np.linspace(0, np.pi / 2, 50))) , np.linspace(COCK[1], -0.32, 90)[1:]])
    rows = []; edge = []
    for s in ss:
        yo = float(y_open(s)); c, r = tub_corners(s, yo)
        h, _ = fillet_poly(c, r, 14, 7)
        rows.append(np.column_stack([np.full(len(h), s), h])); edge.append([s, yo, h[0, 1]])
    P = np.array(rows)
    sb = Surf(P, outward=lambda P: P - np.stack([P[..., 0], 0 * P[..., 0], 0 * P[..., 0] + .35], -1), jref=30)
    emit(left, sb, 'body', 'livery', 'borde_L', L(36, 11, 4), L(26, 7, 4))
    edge = np.array(edge); edge = edge[edge[:, 0] >= SC + .004]
    # labio acolchado y pared interior
    th = np.linspace(0, np.pi, 9)
    cols = [edge + [0, 0, 0]]
    for t in th[1:]:
        cols.append(edge + np.stack([0 * edge[:, 0], -0.006 * (1 - np.cos(t)) * np.sign(edge[:, 1] + 1e-9), 0.006 * np.sin(t) + 0 * edge[:, 0]], 1))
    e2 = cols[-1]
    for d in (0.02, 0.10, 0.22, 0.36):
        q = e2.copy(); q[:, 2] -= d; q[:, 1] = np.where(q[:, 1] > 0.001, q[:, 1] + 0.05 * min(d / .2, 1) * np.clip(q[:, 1] / .12, 0, 1), q[:, 1]); cols.append(q)
    P = np.stack(cols, 1)
    si = Surf(P, outward=lambda P: np.array([.3, 0, .8]) - P)
    emit(left, si, 'body', 'carbon', 'interior_L', L(30, 10, 4), L(9, 3, 2))
    # ---- ponton (con boca) y cubierta motor
    ss = np.concatenate([np.linspace(SLIP, SC, 60), np.linspace(SC, -1.66, 130)[1:]])
    def strip(s):
        c, r = pod_corners(s)
        h, mk = fillet_poly(c, r, 14, 8)
        return h, mk
    h0, mk = strip(0.0)
    jg = mk[0]             # centro del filete con el monocasco: ahi empalma la cubierta
    rows = []
    for s in ss:
        h, _ = strip(s)
        rows.append(np.column_stack([s + lip_warp(h[:, 0], h[:, 1], s), h]))
    PP = np.array(rows)
    sp = Surf(PP, outward=lambda P: P - np.stack([P[..., 0], 0 * P[..., 0], 0 * P[..., 0] + .30], -1), jref=mk[1] + 6)
    isc = 59
    ui, vi = emit(left, sp, 'body', 'livery', 'ponton_L', L(60, 15, 6), L(42, 11, 5), mustU=[isc], mustV=[jg] + ([mk[1], mk[2], mk[3]] if m.lod < 2 else []))
    # ---- boca: labio y conducto
    a, b = mk[0] + 2, mk[3] - 1
    lip = PP[0][a:b + 1]; back = PP[3][a:b + 1]
    tdir = _norm(lip - back)                      # hacia adelante sobre la piel
    tan = np.gradient(lip, axis=0)
    nin = -_norm(np.cross(np.cross(tdir, tan), tdir))
    cen = np.array([lip[:, 0].mean(), .47, .50])
    if ((cen - lip) * nin).sum() < 0: nin = -nin
    rl = 0.0065
    rowsl = []
    for t in np.linspace(0, np.pi, 11):
        rowsl.append(lip + nin * rl * (1 - np.cos(t)) + tdir * rl * np.sin(t) * 1.6)
    q = rowsl[-1]
    c2 = np.array([0, .46, .47])
    for d, k in ((.03, 0.0), (.10, .05), (.20, .10), (.30, .12)):
        r = q.copy(); r[:, 0] = q[:, 0] - d; r[:, 1:] += (c2[1:] - r[:, 1:]) * k; rowsl.append(r)
    PL = np.array(rowsl)
    cent = np.array([.3, .46, .47])
    sl = Surf(PL, outward=lambda P: np.concatenate([PL[:11] - PL[:1] * 0 + 0, PL[11:]]) * 0 + (np.stack([0 * P[..., 0] + .02, cent[1] - P[..., 1], cent[2] - P[..., 2]], -1)))
    emit(left, sl, 'body', 'carbon', 'boca_L', L(10, 4, 2), L(30, 12, 5), mustU=[10])
    # radiador en el fondo de la boca
    rr = PL[-1]; mid = rr.mean(0)
    n = 30
    top = resample_poly(rr[:len(rr) // 2 + 1], n); bot = resample_poly(rr[len(rr) // 2:][::-1], n)
    k = np.linspace(0, 1, 6)[None, :, None]
    G = top[:, None] * (1 - k) + bot[:, None] * k
    sg = Surf(G, outward=lambda P: np.array([1., 0, 0]) + 0 * P)
    if m.lod < 2: emit(left, sg, 'body', 'carbon', 'radiador_L', L(10, 4), 1)
    # cubierta superior
    ssc = np.linspace(SC, -1.66, 131)
    rows = []
    for s in ssc:
        c, r = cover_corners(s)
        h, mk2 = fillet_poly(c, r, 14, 8)
        jend = mk2[4]
        h = h[:jend + 1]
        rows.append(np.column_stack([s + cover_warp(h[:, 1], s) + 0.10 * np.clip((.90 - h[:, 1]) / .2, 0, 1) * sm(h[:, 0], .30, .10) * sm(s, -.45, SC) * 0, h]))
    PC = np.array(rows)
    t2 = _norm(np.gradient(PC[0][:, 1:], axis=0)); nn = np.stack([0 * t2[:, 0], -t2[:, 1], t2[:, 0]], 1)   # normal hacia afuera
    jj = np.arange(len(PC[0])); wj = sm(jj, mk2[2] - 6, mk2[2] + 4)[:, None]
    hem = [PC[0] + wj * (np.array([.010 * np.sin(q), 0, 0]) - nn * .010 * (1 - np.cos(q))) for q in np.linspace(0, np.pi / 2 * 1.15, 6)]
    PC = np.concatenate([np.array(hem[::-1]), PC[1:]]); ihem = 5
    scv = Surf(PC, outward=lambda P: P - np.stack([P[..., 0], 0 * P[..., 0], 0 * P[..., 0] + .40], -1), jref=mk2[2])
    ui2 = [0]
    emit(left, scv, 'body', 'livery', 'cubierta_L', L(44, 13, 5), L(34, 9, 5), mustV=(mk2[:4] if m.lod < 2 else []), mustU=[ihem])
    m.both(left)
    # ---- toma sobre el casco
    c0 = PC[ihem]                                   # contorno en s = SC
    jn = mk2[2]                                  # cuello
    half = c0[:jn + 1].copy()
    bot = np.array([[SC, half[-1, 1] * (1 - t), half[-1, 2] - 0.012 * np.sin(np.pi * t / 2)] for t in np.linspace(0, 1, 12)[1:]])
    half = np.concatenate([half, bot])
    ring = np.concatenate([half, mirror(half)[::-1][1:]])      # empieza y termina arriba
    ring = resample_poly(ring, 97)
    cz = .862
    def inset(R, d, ds, sy=1.0):
        t = np.gradient(R, axis=0); t[0] = t[-1] = (R[1] - R[-2]) / 2
        nn = _norm(np.stack([0 * t[:, 0], t[:, 2], -t[:, 1]], 1))
        ctr = np.array([0, 0, cz]); 
        if ((ctr - R) * nn).sum() < 0: nn = -nn
        Q = R + nn * d; Q[:, 0] += ds
        return Q
    lean = lambda R: np.clip((.95 - R[:, 2]) / .2, 0, 1) * 0.045   # la toma se inclina
    rows = []
    for t in np.linspace(0, np.pi, 13):
        Q = inset(ring, 0.008 * (1 - np.cos(t)), 0.017 * np.sin(t))
        rows.append(Q)
    q = rows[-1]
    for d, k in ((.04, .02), (.14, .10), (.30, .22)):
        r = q.copy(); r[:, 0] -= d; r[:, 1] *= (1 - k); r[:, 2] += (cz - r[:, 2]) * k; rows.append(r)
    R = np.array(rows)
    nt = 6 if m.lod < 1 else 3
    st = Surf(R[:, :], wrapV=True, outward=lambda P: np.stack([0 * P[..., 0] + .01, -P[..., 1], cz - P[..., 2]], -1))
    emit(m, st, 'body', 'carbon', 'toma', L(12, 5, 2), L(48, 18, 8), mustU=[12])
    cap_ring(m, st.sample(st.pick(0, 2), st.pick(1, L(48, 18, 8)))[0][-1][:-1], [1, 0, 0], 'body', 'carbon', 'toma', None if m.lod > 9 else np.zeros((L(48, 18, 8), 2)) + st.C[-1].mean(0))
    # tabique vertical dentro de la toma y mamparo detras del apoyacabezas
    if m.lod == 0:
        zz = np.linspace(.78, .945, 8); xx = np.linspace(SC - .015, SC - .25, 12)
        mid = np.array([[[x, 0, z] for z in zz] for x in xx])
        plate(m, mid, .003, 'body', 'carbon', 'tabique', 1, 1)
    # mamparo: cierra desde el contorno al plano medio
    w = c0[jn:] * [1, .985, 1] - [.012, 0, .010]; k = np.linspace(0, 1, 5)[None, :, None]
    G = w[:, None] * [1, 1, 1] ; G = np.stack([np.column_stack([w[:, 0] - .004, w[:, 1] * (1 - t), w[:, 2] + (w[0, 2] - .01 - w[:, 2]) * t * 0]) for t in np.linspace(0, 1, 5)], 1)
    bl = Mesh(m.lod); emit(bl, Surf(G, outward=lambda P: np.array([1., 0, 0]) + 0 * P), 'body', 'carbon', 'mamparo_L', L(8, 3, 2), 1); m.both(bl)
    return dict(tub=s0)


# ------------------------------------------------------------------ alerones
def wing(m, rows, y0, y1, node, mat, chart, nu, nv, gurney=0.0, caps=True, full=False, tip=None, k=40, tabfun=None, must=()):
    """ala por secciones. rows: |y| s z cuerda angulo comba espesor. Angulo positivo = borde de fuga arriba.
    La comba va hacia abajo (sustentacion negativa)."""
    T = table(rows, 0.045)
    ys = np.linspace(-y1, y1, 141) if full else np.linspace(y0, y1, 81)
    R = []
    for y in ys:
        s, z, c, a, cam, t = T(abs(y))
        af = airfoil(k, t, -cam, te=0.010)
        x = (af[:, 0]) * c; v = af[:, 1] * c
        a = np.radians(a)
        ss = s - x * np.cos(a) + v * np.sin(a)
        zz = z + x * np.sin(a) + v * np.cos(a)
        R.append(np.column_stack([ss, np.full(len(ss), y), zz]))
    R = np.array(R)
    tube(m, R, node, mat, chart, nu, nv, caps=(caps, caps), jref=k // 2, wc=0.45, mustU=must)
    if gurney:
        te = R[:, 0]
        a = np.radians([T(abs(y))[3] for y in ys])
        g = np.stack([te + np.column_stack([0.002 + 0 * a, 0 * a, -0.001 + 0 * a]), te + np.column_stack([np.sin(a) * gurney, 0 * a, np.cos(a) * gurney])], 1)
        plate(m, g, .0011, node, 'carbon', chart + '_gurney', nu if nu > 3 else nu, 1)
    return R, T

FW_MAIN = [[0, 2.918, .086, .215, 3, .055, .085], [.10, 2.914, .084, .215, 3, .055, .085], [.30, 2.862, .090, .215, 4.5, .060, .082],
           [.50, 2.793, .112, .206, 6, .062, .080], [.675, 2.722, .138, .196, 7, .060, .078]]
FW_F1 = [[.12, 2.717, .109, .120, 11, .055, .085], [.22, 2.690, .113, .138, 16, .065, .080], [.40, 2.640, .128, .152, 20, .070, .075],
         [.56, 2.590, .151, .152, 21, .070, .075], [.675, 2.548, .172, .148, 19, .065, .075]]
FW_F2 = [[.12, 2.612, .143, .070, 14, .060, .085], [.22, 2.570, .163, .105, 25, .075, .075], [.40, 2.512, .192, .135, 32, .080, .070],
         [.56, 2.464, .218, .138, 31, .080, .070], [.675, 2.424, .233, .130, 26, .075, .070]]
FW_PIV = (2.690, .122)          # bisagra de los flaps delanteros (s, z)

def fw_te(rows, y):
    s, z, c, a, _, _ = table(rows, .045)(y); a = np.radians(a)
    return np.array([s - c * np.cos(a), y, z + c * np.sin(a)])

def build_front_wing(m):
    L = m.L; n = 'front_wing'
    wing(m, FW_MAIN, 0, .672, n, 'livery', 'fw_plano', L(44, 12, 6), L(24, 6, 4), full=True)
    left = Mesh(m.lod)
    wing(left, FW_F1, .124, .668, 'fw_flap', 'livery', 'fw_flap1_L', L(22, 5, 2), L(22, 6, 4))
    wing(left, FW_F2, .124, .668, 'fw_flap', 'livery', 'fw_flap2_L', L(22, 5, 2), L(22, 6, 4), gurney=.007 if m.lod == 0 else 0)
    # deriva: contorno lateral por s
    zb = Curve([2.10, 2.20, 2.45, 2.60, 2.70], [.086, .086, .088, .100, .122], .02)
    zt = Curve([2.10, 2.150, 2.175, 2.26, 2.325, 2.50, 2.64, 2.70], [.100, .250, .335, .362, .360, .292, .212, .150], .012)
    yy = Curve([2.10, 2.30, 2.50, 2.70], [.694, .684, .672, .664], .05)
    us = np.linspace(2.70, 2.115, 90); vs = np.linspace(0, 1, 40)
    mid = np.zeros((90, 40, 3))
    for i, s in enumerate(us):
        a, b = zb(s), zt(s)
        z = a + (b - a) * vs
        # la parte alta se abre hacia afuera atras (outwash) y abajo se une al fondo
        y = yy(s) + .022 * ((z - .22) / .14) ** 2 * np.sign(z - .22) * sm(-s, -2.6, -2.2) - .012 * np.sin(np.pi * vs) * sm(-s, -2.7, -2.4)
        mid[i] = np.column_stack([np.full(40, s), y, z])
    plate(left, mid, .0055, n, 'livery', 'fw_deriva_L', L(26, 7, 4), L(12, 2, 1))
    # fondo de la deriva con arco (footplate)
    us = np.linspace(0, 1, 60); vs = np.linspace(0, 1, 48)
    mid = np.zeros((60, 48, 3))
    for i, u in enumerate(us):
        for j, v in enumerate(vs):
            y = .662 + (.898 - .662) * v
            sf = 2.690 - .135 * v ** 1.5; sr = 2.120 - .012 * np.sin(np.pi * v)
            s = sf + (sr - sf) * u
            arch = .030 * np.sin(np.pi * np.clip((v - .02) / .66, 0, 1)) ** 1.5 * (.35 + .65 * u) - .012 * np.exp(-((v - .80) / .12) ** 2) + .034 * np.clip((v - .84) / .16, 0, 1) ** 2 * (.4 + .6 * u)
            z = .092 + arch + .018 * np.clip((u - .72) / .28, 0, 1) ** 2 + .010 * np.clip((.12 - u) / .12, 0, 1) ** 2
            mid[i, j] = [s, y, z]
    plate(left, mid, .0045, n, 'carbon', 'fw_fondo_L', L(18, 5, 3), L(20, 5, 2))
    if m.lod < 2:
        # aleta exterior de la deriva (diveplane)
        us = np.linspace(0, 1, 40); vs = np.linspace(0, 1, 16)
        mid = np.array([[[2.52 - .29 * u - .05 * v * (1 - u), .676 + .010 * u + (.112 * np.sin(np.pi * (.10 + .84 * u) ** .8)) * v, .205 + .058 * u ** 1.7 + .012 * v ** 2] for v in vs] for u in us])
        plate(left, mid, .0035, n, 'carbon', 'fw_diveplane_L', L(14, 4), L(5, 2))
        # pilares a la trompa
        mid = []
        for u in np.linspace(0, 1, 24):
            z = .088 + (.186 - .088) * u
            sc = 2.800 - .030 * u; ch = .125 + .02 * (1 - u)
            y = .062 + .012 * (1 - u) ** 2
            mid.append([[sc + ch / 2 - ch * v, y + 0 * v, z] for v in np.linspace(0, 1, 12)])
        R = []
        af = airfoil(18, .16, 0, te=.05)
        for q in mid:
            q = np.array(q); c = q[0, 0] - q[-1, 0]
            R.append(np.column_stack([q[0, 0] - af[:, 0] * c, q[0, 1] + af[:, 1] * c * .80, np.full(len(af), q[0, 2])]))
        tube(left, np.array(R), n, 'carbon', 'fw_pilar_L', L(5, 2), L(14, 6), caps=(False, False))
    if m.lod == 0:
        # separadores entre planos, regulador y sensor de altura
        for k, y in enumerate((.24, .38, .52, .62)):
            for A, B in ((FW_MAIN, FW_F1), (FW_F1, FW_F2)):
                p = fw_te(A, y); 
                mid = np.array([[[p[0] + .030 - .055 * u, y, p[2] - .004 + .015 * v + .008 * u] for v in np.linspace(0, 1, 5)] for u in np.linspace(0, 1, 5)])
                plate(left, mid, .0016, n if A is FW_MAIN else 'fw_flap', 'metal', 'fw_sep', 2, 1)
        p = fw_te(FW_F2, .30)
        rbox(left, [p[0] + .055, .30, p[2] + .004], [.07, .016, .030], .006, 'fw_flap', 'carbon', 'fw_reg', nu=6, nv=12)
        rod(left, [[p[0] + .06, .30, p[2]], [p[0] + .10, .30, p[2] - .045]], .0045, 'fw_flap', 'metal', 'fw_reg2', 1, 8)
        for s, z in ((2.56, .20), (2.40, .25), (2.28, .31)):
            bolt(left, [s, yy(s) + .008, z], [0, 1, 0], .0045, .0025, n)
        # carenado del accionador junto a la trompa
        rbox(left, [2.655, .150, .152], [.17, .020, .036], .009, n, 'carbon', 'fw_actuador', nu=8, nv=12)
        rod(left, [[2.60, .150, .155], [2.555, .165, .172]], .004, n, 'metal', 'fw_varilla', 1, 8)
        # aletas verticales bajo el plano
        mid = np.array([[[2.62 - .30 * u, .500 + .03 * u ** 2, .082 + (.020 + .035 * u) * v] for v in np.linspace(0, 1, 8)] for u in np.linspace(0, 1, 24)])
        plate(left, mid, .0018, n, 'carbon', 'fw_strake', 8, 2)
    m.both(left)
    if m.lod == 0:
        rbox(m, [2.80, 0, .118], [.12, .045, .040], .012, n, 'carbon', 'fw_central', nu=8, nv=16)
        # tapon donde apoyan los pilares: queda en la trompa si se rompe el aleron
        rbox(m, [2.775, 0, .166], [.15, .13, .014], .005, 'body', 'carbon', 'trompa_tapon', nu=6, nv=16)


RW_MAIN = [[0, -1.872, .736, .240, 5, .070, .085], [.25, -1.872, .740, .238, 5, .070, .082], [.42, -1.872, .766, .226, 4.5, .060, .080], [.57, -1.872, .795, .212, 3, .050, .078]]
RW_F1 = [[0, -2.094, .769, .152, 15, .075, .075], [.25, -2.093, .773, .150, 15, .075, .075], [.42, -2.083, .792, .146, 13, .070, .075], [.532, -2.070, .806, .140, 11, .065, .075]]
RW_F2 = [[0, -2.224, .820, .112, 30, .085, .070], [.25, -2.222, .822, .110, 30, .085, .070], [.42, -2.208, .835, .108, 26, .080, .070], [.532, -2.192, .843, .108, 22, .075, .070]]
RW_PIV = (-2.268, .842)

def rwep_y(z):
    return Curve([.24, .36, .44, .62, .71, .80, .92], [.362, .364, .392, .522, .560, .566, .566], .035)(z)

def build_rear_wing(m):
    L = m.L; n = 'rear_wing'
    wing(m, RW_MAIN, 0, .566, n, 'livery', 'rw_plano', L(40, 10, 4), L(26, 6, 4), full=True, caps=False)
    wing(m, RW_F1, 0, .532, 'rw_flap', 'livery', 'rw_flap1', L(36, 8, 4), L(22, 6, 4), full=True)
    wing(m, RW_F2, 0, .532, 'rw_flap', 'livery', 'rw_flap2', L(36, 8, 4), L(22, 6, 4), full=True, gurney=.008 if m.lod == 0 else 0)
    left = Mesh(m.lod)
    # deriva trasera: contorno segun RS-RWEP
    sf = Curve([.28, .34, .50, .64, .74, .81, .862, .884], [-2.085, -2.058, -1.960, -1.876, -1.850, -1.852, -1.880, -1.935], .014)
    sr = Curve([.30, .31, .60, .87, .882], [-2.318, -2.328, -2.388, -2.446, -2.446], .012)
    zs = np.linspace(.302, .882, 90); vs = np.linspace(0, 1, 36)
    mid = np.array([[[sf(z) + (sr(z) - sf(z)) * v, rwep_y(z), z] for z in zs] for v in vs])
    plate(left, mid, .0058, n, 'livery', 'rw_deriva_L', L(12, 3, 1), L(34, 8, 4))
    if m.lod < 2:
        # luz de borde de fuga
        zz = np.linspace(.640, .845, 12)
        R = []
        el, _ = fillet_poly([[.006, .0062], [-.006, .0062], [-.006, -.0062], [.006, -.0062]], [.003] * 4, 4, 2, closed=True)
        for z in zz: R.append(np.column_stack([sr(z) - .003 + el[:, 0], rwep_y(z) + el[:, 1], np.full(len(el), z)]))
        tube(left, np.array(R), n, 'endplate_light', 'luz_deriva', L(4, 1), L(12, 4))
        # pilares del aleron
        af = airfoil(18, .15, 0, te=.05)
        R = []
        for u in np.linspace(0, 1, 40):
            z = .40 + (.752 - .40) * u
            s = Curve([0, .35, .7, 1], [-1.80, -1.865, -1.935, -1.965], .05)(u); c = .112 - .030 * u
            y = .074 + .006 * u
            R.append(np.column_stack([s + c / 2 - af[:, 0] * c, y + af[:, 1] * c, np.full(len(af), z)]))
        tube(left, np.array(R), n, 'carbon', 'rw_pilar', L(10, 4), L(16, 6), caps=(False, False))
    if m.lod == 0:
        for s, z in ((-1.95, .80), (-2.05, .80), (-2.16, .82), (-2.28, .85)):
            bolt(left, [s, rwep_y(z) + .0058, z], [0, 1, 0], .0048, .0022, n)
        # soportes entre plano y flap
        for y in (.20, .40):
            mid = np.array([[[-2.075 - .065 * u, y, .752 + .034 * v + .020 * u] for v in np.linspace(0, 1, 5)] for u in np.linspace(0, 1, 5)])
            plate(left, mid, .0018, n, 'metal', 'rw_sep', 2, 1)
        # chapita lateral del flap (fija)
        rbox(left, [-2.16, .551, .822], [.12, .020, .030], .006, n, 'carbon', 'rw_tapa', nu=6, nv=12)
        rod(left, [[RW_PIV[0], .50, RW_PIV[1]], [RW_PIV[0], .562, RW_PIV[1]]], .009, n, 'metal', 'rw_eje', 1, 12)
    m.both(left)
    # travesano bajo (brace) entre derivas
    if m.lod < 2:
        af = airfoil(18, .16, 0, te=.05); R = []
        for y in np.linspace(-.360, .360, 41):
            R.append(np.column_stack([-2.150 - af[:, 0] * .10, np.full(len(af), y), .330 + af[:, 1] * .10]))
        tube(m, np.array(R), n, 'carbon', 'rw_travesano', L(8, 2), L(16, 6), caps=(False, False))
        # carenado del accionador
        c = table([[0, .002, .858, .002], [.10, .014, .862, .018], [.30, .022, .872, .030], [.60, .023, .884, .034], [.85, .015, .893, .024], [1, .003, .897, .004]], .05)
        R = []
        for u in np.linspace(0, 1, 40):
            w, z, h = c(u); e = ellipse(28, w, h, 2.4)
            R.append(np.column_stack([np.full(len(e), -1.955 - .330 * u), e[:, 0], z + e[:, 1]]))
        tube(m, np.array(R), n, 'carbon', 'rw_accionador', L(16, 5), L(18, 7))
        mid = np.array([[[-1.955 - .11 * u - .02 * v, 0, .745 + .125 * v] for v in np.linspace(0, 1, 10)] for u in np.linspace(0, 1, 10)])
        plate(m, mid, .006, n, 'carbon', 'rw_accionador_pie', L(3, 1), L(3, 1))
    if m.lod == 0:
        rod(m, [[-2.20, 0, .872], [-2.262, 0, .866]], .006, 'rw_flap', 'metal', 'rw_biela', 1, 10)


# ------------------------------------------------------------------ piso
def floor_z(s, y):
    """cara superior del piso"""
    y = np.abs(y); s = np.asarray(s, float)
    z = .060 + 0 * y
    # borde de ataque levantado (RV-FLOOR-BODY: 175 adentro, 125 a y=650, 75 en el borde)
    lead = np.interp(y, [.20, .35, .65, .77], [.105, .100, .055, .012])
    z = z + lead * sm(s, -.12, .60) ** 1.4
    # difusor
    ramp = np.interp(s, [-2.02, -1.35, -1.10, -.98], [.192, .108, .012, 0])
    z = z + ramp * (1 - sm(y, .355, .455))
    # labio del canto
    hw = floor_hw(s)
    z = z + .016 * sm(y, hw - .055, hw - .004) * sm(s, -1.30, -.90) * sm(-s, -.45, -.2)
    return z

def floor_hw(s):
    return Curve([-1.372, -1.33, -1.20, -.9, 0, .45, .56, .62], [.690, .697, .702, .708, .738, .762, .762, .748], .018)(s)

def build_floor(m):
    L = m.L; n = 'body'
    vs = np.linspace(-1, 1, 121)
    ss = np.linspace(.62, -1.372, 170)
    P = np.array([[[s, v * floor_hw(s), 0] for v in vs] for s in ss])
    P[..., 2] = floor_z(P[..., 0], P[..., 1]) - .006
    # borde de ataque: se afina
    plate(m, P, .006, n, 'carbon', 'piso', L(44, 9, 3), L(32, 8, 4), mustV=[60])
    # difusor
    ss = np.linspace(-1.365, -2.02, 60)
    hw = lambda s: np.interp(s, [-2.02, -1.55, -1.365], [.362, .362, .392])
    P = np.array([[[s, v * hw(s), 0] for v in vs] for s in ss])
    P[..., 2] = floor_z(P[..., 0], P[..., 1] * .9) - .005
    plate(m, P, .005, n, 'carbon', 'difusor', L(20, 6, 2), L(20, 6, 2))
    # bib / parte delantera
    ss = np.linspace(1.275, .60, 60)
    hb = Curve([.60, .625, .9, 1.16, 1.24, 1.275], [.300, .298, .205, .108, .070, .035], .02)
    P = np.array([[[s, v * hb(s), .040] for v in vs] for s in ss])
    plate(m, P, .006, n, 'carbon', 'bib', L(14, 4, 1), L(10, 4, 1))
    # tabla de madera
    hp = Curve([-1.35, -.40, 1.0, 1.24, 1.27], [.055, .124, .124, .078, .060], .03)
    ss = np.linspace(1.27, -1.35, 80)
    P = np.array([[[s, v * hp(s), -.005] for v in np.linspace(-1, 1, 9)] for s in ss])
    if m.lod < 2: plate(m, P, .005, n, 'carbon', 'patin', L(20, 5), 1)
    left = Mesh(m.lod)
    # ---- pie del piso (floor foot)
    yi = Curve([.34, .60, 1.03], [.640, .665, .700], .03); yo = Curve([.34, .50, .84, .95, 1.03], [.738, .775, .868, .862, .800], .025)
    us = np.linspace(1.03, .34, 60)
    P = np.array([[[s, yi(s) + (yo(s) - yi(s)) * v, .060 + .012 * np.clip((v - .80) / .2, 0, 1) ** 2 + .012 * sm(s, .92, 1.03)] for v in np.linspace(0, 1, 30)] for s in us])
    plate(left, P, .005, n, 'carbon', 'pie', L(18, 5, 2), L(8, 3, 1))
    # ---- tablas laterales (floor board): tres paneles solapados, adentro atras
    def board(s0, s1, y0, y1, zt0, zt1, bulge, chart, mat, nu, nv, zb=.064, lean=0.0):
        us = np.linspace(0, 1, 50); vv = np.linspace(0, 1, 30)
        Q = np.zeros((50, 30, 3))
        for i, u in enumerate(us):
            zt = zt0 + (zt1 - zt0) * u
            zt -= .035 * (np.clip((.10 - u) / .10, 0, 1) ** 2 + np.clip((u - .90) / .10, 0, 1) ** 2)
            z = zb + (zt - zb) * vv
            y = y0 + (y1 - y0) * u + bulge * np.sin(np.pi * u) - lean * vv ** 1.5
            Q[i] = np.column_stack([np.full(30, s0 + (s1 - s0) * u) - .02 * vv, y, z])
        plate(left, Q, .0042, n, mat, chart, nu, nv)
    if m.lod < 2:
        board(1.025, .795, .846, .826, .372, .402, .006, 'tabla1_L', 'livery', L(12, 4), L(9, 2), lean=.022)
        board(.850, .585, .802, .772, .372, .318, .006, 'tabla2_L', 'livery', L(12, 4), L(9, 2), lean=.020)
        board(.640, .355, .752, .712, .268, .185, .004, 'tabla3_L', 'carbon', L(10, 3), L(6, 2), lean=.012)
        # persianas horizontales
        for k, (z, s0, s1) in enumerate(((.118, .800, .330), (.178, .770, .395), (.238, .740, .455), (.298, .700, .530))):
            us = np.linspace(0, 1, 40)
            Q = []
            for u in us:
                s = s0 + (s1 - s0) * u
                yin = np.interp(s, [.33, .60, .85], [.700, .765, .800]) - .012
                w = (.070 - .008 * k) * np.sin(np.pi * np.clip(u, .02, .98) ** .75) ** .55
                Q.append([[s, yin + w * v, z + .016 * u - .022 * v ** 1.6] for v in np.linspace(0, 1, 12)])
            plate(left, np.array(Q), .0030, n, 'carbon', 'persiana%d' % k, L(12, 3), L(5, 1))
        strut(left, [.93, .225, .335], [.90, .818, .305], n, .055, .012, L(3, 1), L(12, 5), chart='riostra')
    else:
        board(1.025, .40, .840, .730, .385, .215, .004, 'tabla1_L', 'livery', 2, 1, lean=.02)
    # costado del difusor
    P = np.array([[[s, .357, .040 + (floor_z(s, .30) - .044) * v] for v in np.linspace(0, 1, 12)] for s in np.linspace(-1.33, -2.04, 40)])
    plate(left, P, .004, n, 'carbon', 'difusor_lado', L(12, 4, 2), L(3, 1, 1))
    if m.lod < 2:
        for k, y in enumerate((.125, .245)):
            P = np.array([[[s, y + .02 * (-(s + 1.5)), floor_z(s, .2) - .012 - (floor_z(s, .2) - .075) * v * .9] for v in np.linspace(0, 1, 6)] for s in np.linspace(-1.48, -2.01, 24)])
            plate(left, P, .003, n, 'carbon', 'strake%d' % k, L(8, 2), 1)
        # aleta del difusor (floor winglet) junto a la rueda
        P = np.array([[[-1.905 - .085 * v - .01 * u, .362 + .135 * u, .190 + .030 * v ** 1.4 - .010 * u] for v in np.linspace(0, 1, 12)] for u in np.linspace(0, 1, 16)])
        plate(left, P, .003, n, 'carbon', 'winglet', L(4, 2), L(5, 2))
    if m.lod == 0:
        # esquina del piso delante de la rueda trasera: ranuras con aletas
        for k, (s0, y, ln, h) in enumerate(((-.86, .690, .30, .040), (-.98, .640, .27, .046), (-1.08, .585, .22, .050))):
            P = np.array([[[s0 - ln * u, y - .045 * u ** 1.5, .062 + h * np.sin(np.pi * np.clip(u * .9 + .08, 0, 1)) ** .7 * v] for v in np.linspace(0, 1, 6)] for u in np.linspace(0, 1, 20)])
            plate(left, P, .0022, n, 'carbon', 'esquina%d' % k, 8, 2)
        # canto lateral: chapitas y tensores
        for k, s in enumerate((.18, -.12, -.42, -.72)):
            hw = float(floor_hw(s))
            P = np.array([[[s - .11 * u, hw - .030 + .012 * u, .064 + .024 * np.sin(np.pi * np.clip(u * .85 + .1, 0, 1)) * v] for v in np.linspace(0, 1, 5)] for u in np.linspace(0, 1, 14)])
            plate(left, P, .0018, n, 'carbon', 'canto', 5, 1)
        rod(left, [[-.52, .600, .33], [-.60, .690, .066]], .0032, n, 'metal', 'tensor', 1, 6)
        rod(left, [[-.96, .47, .32], [-1.02, .655, .066]], .0032, n, 'metal', 'tensor', 1, 6)
        rod(left, [[1.02, .215, .30], [1.00, .775, .072]], .0032, n, 'metal', 'tensor', 1, 6)
        for k, y in enumerate((.36, .44, .52, .60)):   # rejas bajo el borde de ataque
            P = np.array([[[.615 - .20 * u, y + .05 * u ** 1.6, .050 + (floor_z(.60, y) - .062) * v * (1 - .25 * u)] for v in np.linspace(0, 1, 6)] for u in np.linspace(0, 1, 16)])
            plate(left, P, .0022, n, 'carbon', 'reja%d' % k, 6, 2)
    m.both(left)


# ------------------------------------------------------------------ cola, escape
def build_tail(m):
    L = m.L; n = 'body'
    T = table([[-1.50, .150, .455, .085], [-1.62, .146, .470, .095], [-1.76, .134, .462, .112], [-1.95, .108, .415, .148], [-2.13, .086, .372, .180], [-2.30, .070, .358, .195], [-2.455, .058, .345, .212]], .05)
    R = []
    for s in np.linspace(-1.50, -2.455, 70):
        w, a, b = T(s); h = (a - b) / 2; c = (a + b) / 2
        q, _ = fillet_poly([[w * .82, h], [-w * .82, h], [-w, -h * .1], [-w * .72, -h], [w * .72, -h], [w, -h * .1]], [min(w, h) * .55] * 6, 6, 3, closed=True)
        R.append(np.column_stack([np.full(len(q), s), q[:, 0], c + q[:, 1]]))
    tube(m, np.array(R), n, 'carbon', 'cola', L(16, 6, 2), L(30, 10, 5), caps=(False, True))
    # luz de lluvia: cuerpo y lente
    rbox(m, [-2.459, 0, .279], [.016, .080, .112], .006, n, 'carbon', 'luz_marco', nu=4, nv=12) if m.lod < 2 else None
    rbox(m, [-2.468, 0, .279], [.012, .064, .096], .004, 'rain_light', 'rain_light', 'luz_lluvia', nu=L(4, 3, 3), nv=L(16, 8, 4))
    # escape
    e = [(-1.70, .052), (-2.095, .0555), (-2.0965, .0545), (-2.095, .0535), (-1.80, .0505)]
    lathe(m, resample_poly(e, 60), n, 'metal', 'escape', L(8, 5, 3), L(36, 14, 6), axis='s', center=(0, 0, .478), mustU=[43, 45] if m.lod < 2 else (), flip=True)
    P = revolve([(-1.82, .001), (-1.82, .052)], 48, 's', (0, 0, .478))
    emit(m, Surf(P, outward=lambda P: 0 * P + [-1., 0, 0]), n, 'carbon', 'escape_fondo', 1, L(18, 8, 4))
    if m.lod < 2:
        # carenado que sostiene el escape
        mid = np.array([[[-1.72 - .30 * u, 0, .40 + .04 * v] for v in np.linspace(0, 1, 6)] for u in np.linspace(0, 1, 10)])
        plate(m, mid, .012, n, 'carbon', 'escape_pie', 2, 1)
    if m.lod == 0:
        rod(m, [[-1.99, 0, .478 + .056], [-2.012, 0, .478 + .056]], .003, n, 'metal', 'escape_pie', 1, 6)
        P = revolve([(-2.02, .0585), (-2.032, .0585)], 48, 's', (0, 0, .478))
        lathe(m, resample_poly([(-2.018, .0545), (-2.018, .0585), (-2.032, .0585), (-2.032, .0545)], 40), n, 'metal', 'escape_aro', 3, 30, axis='s', center=(0, 0, .478), mustU=[7, 32], flip=True)
        # gancho y tobera de arranque
        rod(m, [[-2.455, 0, .235], [-2.485, 0, .235]], .013, n, 'metal', 'arranque', 1, 14)


# ------------------------------------------------------------------ halo, espejos, camaras, antenas
def build_top(m):
    L = m.L; n = 'body'
    # halo: aro completo de lado a lado
    H = [[-.165, .249, .690], [-.120, .258, .738], [-.030, .264, .790], [.140, .261, .836], [.320, .236, .860], [.470, .180, .871], [.565, .095, .876], [.592, 0, .877]]
    path = np.array(H + [[p[0], -p[1], p[2]] for p in H[::-1][1:]])
    p = smooth_path(path, 160)
    T, U, W = frame_path(p, (0, 0, 1.))
    R = []
    for i in range(len(p)):
        f = sm(p[i, 0], .10, .55)
        a = .0265 + .007 * f; b = .0245 + .001 * f
        e = ellipse(36, a, b, 2.3)
        R.append(p[i] + e[:, :1] * W[i] + e[:, 1:] * U[i])
    tube(m, np.array(R), n, 'halo', 'halo_aro', L(56, 14, 8), L(18, 6, 4), caps=(False, False))
    # pilar central
    af = airfoil(18, .42, 0, te=.10)
    R = []
    P = smooth_path([[.862, 0, .610], [.822, 0, .655], [.735, 0, .770], [.650, 0, .845], [.590, 0, .872]], 60)
    T, U, W = frame_path(P, (1., 0, .2))
    for i in range(60):
        u = i / 59
        c = .062 + .050 * np.exp(-(u / .10) ** 2) + .05 * np.exp(-((1 - u) / .14) ** 2); th = .036 + .018 * np.exp(-(u / .09) ** 2) + .06 * np.exp(-((1 - u) / .12) ** 2)
        R.append(P[i] + (.45 - af[:, :1]) * c * U[i] + af[:, 1:] / .42 * th * W[i])
    tube(m, np.array(R), n, 'halo', 'halo_pilar', L(18, 6, 3), L(18, 8, 4), caps=(False, False))
    left = Mesh(m.lod)
    if m.lod == 0:
        # anclajes con bulones
        rbox(left, [-.165, .250, .700], [.085, .062, .045], .016, n, 'halo', 'halo_ancla', nu=8, nv=16)
        for ds in (-.026, .026): bolt(left, [-.165 + ds, .250, .722], [0, .1, 1], .0062, .004, n)
        bolt(left, [.862, .020, .640], [.1, .3, 1], .0055, .004, n); bolt(left, [.895, 0.012, .637], [.1, 0, 1], .0055, .004, n)
    # espejos
    ax = _norm(np.array([.38, .925, 0]) * [-1, 1, 1]); ax = np.array([-.375, .927, 0.02]); ax = _norm(ax)
    fw = _norm(np.cross(ax, [0, 0, 1.]))
    if fw[0] < 0: fw = -fw
    R = []
    c0 = np.array([.572, .575, .683])
    for u in np.linspace(-1, 1, 41):
        k = (1 - abs(u) ** 7) ** .5 if abs(u) < 1 else 0
        k = max(k, .02)
        w = .036 * (1 - .15 * u) * k; h = .031 * (1 + .06 * u) * k
        q, _ = fillet_poly([[-w * .95, h], [-w * .95, -h], [w * .55, -h * .85], [w * 1.25, 0], [w * .55, h * .9]], [.006 * k, .006 * k, .025 * k, .03 * k, .025 * k], 6, 3, closed=True)
        R.append(c0 + ax * u * .108 + q[:, :1] * fw + q[:, 1:] * np.array([0, 0, 1.]))
    tube(left, np.array(R), n, 'livery', 'espejo_L', L(16, 4, 1), L(20, 6, 4), caps=(True, True))
    # espejo propiamente dicho
    G = np.array([[c0 + ax * u * .094 * (1 - .06 * abs(v) ** 4) - fw * .0358 + np.array([0, 0, 1.]) * v * .0245 * (1 - .25 * abs(u) ** 8) for v in np.linspace(-1, 1, 7)] for u in np.linspace(-1, 1, 15)])
    if m.lod < 2:
        emit(left, Surf(G, outward=lambda P: 0 * P - fw), n, 'glass', 'espejo_vidrio', L(8, 2), L(2, 1))
        # soportes
        mid = np.array([[[.604 - .036 * v - .02 * u, .238 + .245 * u, .618 + .040 * u ** 1.3] for v in np.linspace(0, 1, 8)] for u in np.linspace(0, 1, 20)])
        plate(left, mid, .0042, n, 'livery', 'espejo_soporte_L', L(6, 2), L(3, 1))
        mid = np.array([[[.575 - .050 * v - .10 * (1 - u), .560, .575 + .085 * u] for v in np.linspace(0, 1, 8)] for u in np.linspace(0, 1, 12)])
        plate(left, mid, .0035, n, 'carbon', 'espejo_pie', L(4, 1), L(2, 1))
    if m.lod == 0:
        rbox(left, c0 + ax * .100 + fw * .012, [.006, .040, .018], .003, n, 'endplate_light', 'espejo_luz', axes=[ax, fw, [0, 0, 1.]], nu=4, nv=12)
    # camaras de trompa
    if m.lod < 2:
        rbox(left, [2.02, .186, .432], [.085, .055, .036], .014, n, 'carbon', 'camara_trompa', nu=L(8, 3), nv=L(16, 6))
        strut(left, [2.02, .120, .425], [2.02, .175, .432], n, .055, .014, 1, L(10, 5), chart='camara_trompa_pie')
        if m.lod == 0:
            lathe(left, resample_poly([(2.0635, .0), (2.0635, .0085), (2.060, .0095)], 12), n, 'glass', 'camara_lente', 3, 14, axis='s', center=(0, .196, .432), flip=False)
    m.both(left)
    # apoyacabezas en U
    q = smooth_path([[.345, .205, .628], [.20, .208, .650], [.05, .205, .690], [-.06, .185, .712], [-.125, .105, .722], [-.140, 0, .725]], 70)
    q = np.concatenate([q, mirror(q)[::-1][1:]])
    T, U, W = frame_path(q, (0, 0, 1.)); R = []
    for i in range(len(q)):
        t = min(i, len(q) - 1 - i) / 69; k = sm(t, -.02, .16) * .9 + .1
        e, _ = fillet_poly([[.034 * k, .026 * k], [-.034 * k, .026 * k], [-.034 * k, -.07], [.034 * k, -.07]], [.022 * k, .022 * k, .004, .004], 6, 3, closed=True)
        R.append(q[i] + e[:, :1] * W[i] + e[:, 1:] * U[i])
    tube(m, np.array(R), n, 'carbon', 'apoyacabezas', L(40, 12, 5), L(18, 7, 4))
    # camara sobre la toma (T-cam) con sus brazos y antenas
    rbox(m, [-.325, 0, 1.030], [.165, .040, .036], .015, n, 'carbon', 'tcam_cuerpo', nu=L(10, 3, 3), nv=L(18, 6, 4))
    if m.lod < 2:
        strut(m, [-.350, 0, .950], [-.345, 0, 1.026], n, .115, .024, L(2, 1), L(14, 5), chart='tcam_pie')
        for sg in (1, -1):
            strut(m, [-.330, sg * .010, 1.030], [-.345, sg * .118, 1.034], n, .062, .020, L(3, 1), L(14, 5), chart='tcam_brazo')
            if m.lod == 0:
                rbox(m, [-.345, sg * .118, 1.036], [.078, .018, .028], .008, n, 'carbon', 'tcam_punta', nu=7, nv=14)
                rod(m, [[-.340, sg * .070, 1.036], [-.362, sg * .070, 1.078]], lambda t: .0055 - .002 * t, n, 'carbon', 'tcam_ant', 1, 8)
        if m.lod == 0: rod(m, [[-.365, 0, 1.040], [-.392, 0, 1.090]], lambda t: .0060 - .002 * t, n, 'carbon', 'tcam_ant', 1, 8)
    if m.lod == 0:
        lathe(m, resample_poly([(-.2412, .0), (-.2412, .009), (-.245, .010)], 12), n, 'glass', 'camara_lente', 3, 14, axis='s', center=(0, 0, 1.030))
        # antenas y pitot
        rod(m, [[1.46, 0, .595], [1.445, 0, .720]], .0028, n, 'carbon', 'pitot', 2, 8)
        rod(m, [[1.443, 0, .718], [1.515, 0, .722]], .0032, n, 'metal', 'pitot2', 2, 8)
        rod(m, [[1.10, 0, .62], [1.09, 0, .80]], lambda t: .0030 - .0018 * t, n, 'carbon', 'antena', 2, 6)
        rbox(m, [1.10, 0, .628], [.05, .022, .014], .005, n, 'carbon', 'antena_base', nu=6, nv=12)
        # parabrisas bajo
        a = np.linspace(-1, 1, 41)
        def pt(t, h):
            y = .150 * t; s = COCK[0] + .004 - .10 * abs(t) ** 2.2
            return [s - h * .35, y * (1 - h * .4), TUB(s)[0] + .001 + h]
        mid = np.array([[pt(t, .028 * v) for v in np.linspace(0, 1, 5)] for t in a])
        plate(m, mid, .0012, n, 'glass', 'parabrisas', 16, 2)


# ------------------------------------------------------------------ suspension
def build_arms(m):
    L = m.L
    if m.lod > 1: nv = 3
    nv = L(12, 5, 4); ns = L(8, 1, 1)
    fl = Mesh(m.lod); A = 'arms_FL'
    z0 = -ZO
    yk = YF - .115
    arms = [([1.905, .128, .478], [1.725, yk, .438], .062, .017), ([1.425, .178, .500], [1.690, yk, .438], .058, .017),
            ([1.930, .110, .268], [1.725, yk + .01, .170], .066, .018), ([1.375, .150, .245], [1.685, yk + .01, .170], .062, .018),
            ([1.858, .140, .352], [1.815, yk, .318], .046, .015)]
    for k, (a, b, c, t) in enumerate(arms):
        if m.lod == 2 and k == 4: continue
        strut(fl, a, b, A, c, t, ns, nv, chart='braz_f%d' % k, wide=.35)
    strut(fl, [1.640, .150, .528], [1.700, yk - .01, .205], A, .042, .020, ns, nv, chart='braz_f5', wide=.25)
    if m.lod < 2:
        strut(fl, [1.700, .10, ZF - .015], [1.700, yk + .03, ZF], A, .050, .020, 1, nv, chart='braz_f6')
    m.both(fl)
    rl = Mesh(m.lod); A = 'arms_RL'; yk = YR - .165
    arms = [([-1.400, .165, .430], [-1.700, yk, .435], .064, .018), ([-1.925, .085, .400], [-1.755, yk, .435], .060, .018),
            ([-1.330, .215, .205], [-1.690, yk, .165], .066, .019), ([-1.960, .080, .215], [-1.760, yk, .165], .062, .019),
            ([-1.880, .095, .310], [-1.845, yk, .300], .044, .015)]
    for k, (a, b, c, t) in enumerate(arms):
        if m.lod == 2 and k == 4: continue
        strut(rl, a, b, A, c, t, ns, nv, chart='braz_r%d' % k, wide=.35)
    strut(rl, [-1.560, .120, .455], [-1.665, yk - .01, .200], A, .040, .020, ns, nv, chart='braz_r5', wide=.25)
    rod(rl, [[-1.700, .09, .270], [-1.700, yk + .06, ZR]], .023, A, 'carbon', 'palier', 1, L(16, 7, 4), caps=(False, False))
    if m.lod == 0:
        rod(rl, [[-1.700, .14, .275], [-1.700, .185, .279]], lambda t: .040 - .012 * t, A, 'carbon', 'palier_fuelle', 4, 18)
        rod(rl, [[-1.700, yk - .02, .3145], [-1.700, yk + .03, ZR]], lambda t: .028 + .010 * t, A, 'carbon', 'palier_fuelle', 4, 18)
    m.both(rl)


# ------------------------------------------------------------------ ruedas (z de mundo: el centro es el pivote)
def tyre_profile(W, R):
    h = W / 2
    # del talon interior al exterior, x = l relativo al centro de rueda
    c = [(-h * .80, .2400), (-h * .985, .256), (-h * 1.0, .300), (-h * .955, R - .020), (-h * .845, R - .0035), (0, R + .0008),
         (h * .845, R - .0035), (h * .955, R - .020), (h * 1.0, .300), (h * .985, .256), (h * .80, .2400)]
    r = [0, .016, .034, .018, .020, .10, .020, .018, .034, .016, 0]
    p, mk = fillet_poly(c, r, 12, 6)
    return p, mk

def wheel(m, c, W, R, node, up, rear, code):
    """rueda izquierda: cara exterior hacia +l. c = centro"""
    L = m.L; h = W / 2; cx = np.asarray(c, float)
    seg = L(64, 20, 9)
    p, mk = tyre_profile(W, R)
    lathe(m, p, node, 'tyre', 'goma_' + code, L(26, 9, 5), seg, center=cx, mustU=mk if m.lod == 0 else ([mk[3], mk[5]] if m.lod == 1 else []), n=1440, flip=True)
    # banda del compuesto en el flanco: dos arcos anchos y un filete completo
    po = p[mk[5]:]                      # mitad exterior
    rr = po[:, 1]
    def band(r0, r1, a0, a1, n, off=.0007):
        q = [(np.interp(-r, -rr, po[:, 0]) + off, r) for r in np.linspace(r1, r0, 10)]
        P = revolve(q, 72, 'l', cx, a0, a1)
        emit(m, Surf(P, outward=lambda P: 0 * P + [0, 1., 0]), node, 'tyre_band', 'banda_' + code, L(4, 1, 1), n)
    if m.lod < 2:
        g = np.radians(24)
        for k in range(2):
            a = k * np.pi
            band(.2870, .3165, a + g, a + np.pi - g, L(34, 12))
            if m.lod == 0:
                # muescas junto a la banda (marcas de talle)
                band(.2960, .3075, a - g * .55, a + g * .55, 8)
        if m.lod == 0: band(.3205, .3228, 0, 2 * np.pi, 72)
    else:
        band(.283, .318, 0, 2 * np.pi, 12)
    # llanta: labio exterior mecanizado, pared, disco anular (C10.7.5) y centro
    xo = h * .88
    rim = [(xo - .018, .2440), (xo + .001, .2480), (xo + .0055, .2455), (xo + .004, .2400), (xo - .004, .2350), (xo - .012, .2315)]
    lathe(m, resample_poly(fillet_poly(rim, [0, .003, .003, .004, .004, 0], 6, 2)[0], 50), node, 'rim', 'llanta_' + code, L(8, 2, 1), seg, center=cx, flip=True, n=1440)
    if m.lod < 2:
        disc = [(xo - .0125, .2315), (xo - .010, .2270), (xo - .010, .206), (xo - .024, .186), (xo - .030, .150), (xo - .034, .118), (xo - .030, .104), (xo - .036, .098), (xo - .060, .096)]
        q, mkd = fillet_poly(disc, [0, .004, .010, .014, .02, .010, .005, .004, 0], 6, 3)
        lathe(m, q, node, 'rim', 'disco_' + code, L(20, 5), seg, n=1440, center=cx, mustU=mkd if m.lod == 0 else [], flip=True)
        # hueco del centro: fondo oscuro, rayos cortos, disco de freno encendido, tuerca
        xi = xo - .060
        lathe(m, resample_poly([(xi, .0962), (xi - .045, .0962), (xi - .045, .030)], 40), node, 'carbon', 'centro_' + code, L(4, 1), L(32, 10), center=cx, mustU=[16] if m.lod == 0 else [], flip=True)
        P = revolve([(xi - .0440, .068), (xi - .0440, .0945)], 72, 'l', cx)
        emit(m, Surf(P, outward=lambda P: 0 * P + [0, 1., 0]), node, 'glow_brake', 'freno_' + code, 1, L(32, 10))
        nut = [(xi - .046, .062), (xi - .020, .058), (xi - .006, .054), (xi + .006, .047), (xi + .012, .036), (xi + .012, .028), (xi + .026, .026), (xi + .030, .021), (xi + .030, .015), (xi + .018, .013), (xi + .016, .0)]
        q, mkn = fillet_poly(nut, [0, .004, .004, .004, .004, .003, .003, .003, .002, .002, 0], 4, 2)
        lathe(m, q, node, 'metal', 'tuerca_' + code, L(20, 4), L(24, 8), center=cx, mustU=mkn if m.lod == 0 else [], flip=True)
    else:
        lathe(m, resample_poly([(xo - .012, .2315), (xo - .025, .15), (xo - .034, .10), (xo - .030, .045), (xo - .020, .0)], 30), node, 'rim', 'disco_' + code, 2, seg, center=cx, flip=True, n=1440)
    if m.lod == 0:
        for k in range(10):
            a = 2 * np.pi * k / 10
            d = np.array([np.cos(a), 0, np.sin(a)]); t = np.array([-np.sin(a), 0, np.cos(a)])
            rbox(m, cx + [0, xi - .028, 0] + d * .076, [.052, .013, .016], .004, node, 'rim', 'rayo_' + code, axes=[d, t, np.cross(d, t)], nu=4, nv=12)
        for k in range(12):
            a = 2 * np.pi * (k + .5) / 12
            d = np.array([np.cos(a), 0, np.sin(a)])
            bolt(m, cx + [0, xo - .010, 0] + d * .2165, [0, 1, 0], .0040, .0022, node, 'metal', 'bulon_llanta')
        a = 1.1; d = np.array([np.cos(a), 0, np.sin(a)])
        rod(m, [cx + [0, xo - .012, 0] + d * .196, cx + [0, xo + .004, 0] + d * .196], .0045, node, 'metal', 'valvula', 1, 10)
        # moleteado de la tuerca
        for k in range(12):
            a = 2 * np.pi * k / 12; d = np.array([np.cos(a), 0, np.sin(a)]); t = np.array([-np.sin(a), 0, np.cos(a)])
            rbox(m, cx + [0, xi - .010, 0] + d * .0555, [.010, .008, .022], .0025, node, 'metal', 'moleta', axes=[d, t, np.cross(d, t)], nu=2, nv=6)
    # cara interior: llanta y pared
    xin = -h * .88
    inn = [(xin + .020, .2440), (xin - .001, .2480), (xin - .005, .2455), (xin - .003, .2400), (xin + .010, .2335), (xin + .030, .2300), (xo - .075, .2280), (xo - .072, .10)]
    q, mki = fillet_poly(inn, [0, .003, .003, .004, .01, .01, .02, 0], 5, 3)
    if m.lod < 2:
        lathe(m, q, node, 'rim', 'llanta_int_' + code, L(12, 3), L(48, 14), center=cx, mustU=[mki[-1]])
    else:
        lathe(m, resample_poly([(xin + .02, .244), (xin, .235), (xin + .05, .228), (xin + .05, .0)], 24), node, 'carbon', 'llanta_int_' + code, 2, seg, center=cx, n=1440)

def upright(m, c, W, node, rear, code):
    """lo que no gira: tambor, conductos, pinza, deflector"""
    L = m.L; h = W / 2; cx = np.asarray(c, float)
    x0 = -h * .88; r = .212
    drum = [(h * .35, r - .004), (x0 - .004, r), (x0 - .016, r - .006), (x0 - .022, r - .030), (x0 - .020, .075), (x0 - .034, .060), (x0 - .036, .0)]
    q, mk = fillet_poly(drum, [0, .008, .008, .012, .010, .010, 0], 5, 3)
    lathe(m, q, node, 'carbon', 'tambor_' + code, L(14, 3), L(44, 12), center=cx, mustU=mk[:3] if m.lod == 0 else [])
    if m.lod == 0:
        # toma del freno: cuchara hacia adelante
        w, hh = (.052, .150) if not rear else (.055, .165)
        R = []
        for u in np.linspace(0, 1, 30):
            s = .215 * (1 - u) + .02 * u; k = 1 - .25 * u
            z = .030 - .03 * u; y = x0 - .040 + .030 * u ** 1.5
            q, _ = fillet_poly([[w * k / 2, hh * k / 2], [-w * k / 2, hh * k / 2], [-w * k / 2, -hh * k / 2], [w * k / 2, -hh * k / 2]], [.020] * 4, 6, 3, closed=True)
            R.append(cx + np.column_stack([np.full(len(q), s) - .02 * np.abs(q[:, 1]) / hh, y + q[:, 0], z + q[:, 1]]))
        R = np.array(R)
        tube(m, R, node, 'carbon', 'cuchara_' + code, 10, 20, caps=(False, False))
        Ri = R[:14].copy(); cc = Ri.mean(1, keepdims=True); Ri = cc + (Ri - cc) * [1, .86, .93]
        tube(m, Ri, node, 'carbon', 'cuchara_int_' + code, 4, 20, caps=(False, False), inward=True)
        cap_ring(m, Ri[-1][:-1][::2], [1, 0, 0], node, 'carbon', 'cuchara_fondo_' + code)
        # pinza asomando y tornillos del tambor
        rbox(m, cx + [-.105, x0 - .020, .075], [.13, .05, .060], .014, node, 'metal', 'pinza_' + code, axes=[_norm([.6, 0, .8]), [0, 1, 0], _norm([-.8, 0, .6])], nu=8, nv=14)
        for k in range(8):
            a = 2 * np.pi * (k + .5) / 8; d = np.array([np.cos(a), 0, np.sin(a)])
            bolt(m, cx + [0, x0 - .0215, 0] + d * .160, [0, -1, 0], .0042, .0025, node, 'metal', 'bulon_tambor')
    if m.lod < 2 and not rear:
        # deflector trasero del tambor delantero (FWH-RDEF)
        P = np.array([[[-.150 - .185 * u, x0 - .035 - .010 * np.sin(np.pi * u), -.285 + .015 * u + (.150 - .02 * u) * v] for v in np.linspace(0, 1, 10)] for u in np.linspace(0, 1, 20)]) + cx
        plate(m, P, .003, node, 'carbon', 'deflector', L(8, 2), L(4, 1))
        for z in (-.16, -.24):
            if m.lod == 0: rod(m, [cx + [-.10, x0 - .02, z + .02], cx + [-.19, x0 - .038, z]], .005, node, 'carbon', 'deflector_pie', 1, 8)
    if m.lod < 2 and rear:
        # aletas en cascada del tambor trasero
        for k in range(L(5, 2)):
            z = -.150 + .070 * k * (1 if m.lod == 0 else 2.2)
            P = np.array([[[-.07 - .09 * v - .02 * k * .3, x0 - .024 - .055 * u, z + .020 * v ** 1.5] for v in np.linspace(0, 1, 8)] for u in np.linspace(0, 1, 8)]) + cx
            plate(m, P, .0022, node, 'carbon', 'cascada', 1, L(4, 1))
        P = np.array([[[-.045 - .15 * u, x0 - .080, -.175 + .33 * v] for v in np.linspace(0, 1, 8)] for u in np.linspace(0, 1, 8)]) + cx
        plate(m, P, .0022, node, 'carbon', 'cascada_placa', 2, 3)


def build_wheels(m):
    for code, c, W, R, rear in (('FL', (XF, YF, ZF), WF, RF, False), ('RL', (XR, YR, ZR), WR, RR, True)):
        l = Mesh(m.lod)
        wheel(l, c, W, R, 'wheel_' + code, 'hub_' + code, rear, 'r' if rear else 'f')
        if m.lod < 2: upright(l, c, W, 'upright_' + code, rear, 'r' if rear else 'f')
        m.both(l)


# ------------------------------------------------------------------ habitaculo y piloto
STEER = np.array([.392, 0, .588])       # centro del volante
STILT = 22.0                             # inclinacion de la columna
HEL = np.array([.030, 0, .702])          # centro del casco
NECK = np.array([.000, 0, .600])

def st(p):
    """del marco del volante (x derecha->izquierda=l, y arriba, z hacia adelante=columna) al auto"""
    a = np.radians(STILT); p = np.asarray(p, float)
    ax = np.array([0, 1., 0]); up = np.array([-np.sin(a) * -1, 0, np.cos(a)]); fw = np.array([np.cos(a), 0, -np.sin(a)])
    up = np.cross(fw, ax) if np.cross(fw, ax)[2] > 0 else -np.cross(fw, ax)
    return STEER + p[..., :1] * ax + p[..., 1:2] * up + p[..., 2:3] * fw

def build_cockpit(m):
    L = m.L
    if m.lod < 2:
        a = np.radians(STILT); fw = np.array([np.cos(a), 0, -np.sin(a)]); ax = np.array([0, 1., 0]); up = np.cross(fw, ax)
        if up[2] < 0: up = -up
        n = 'steering'
        # cuerpo rectangular con recortes
        out, _ = fillet_poly([[.085, .062], [-.085, .062], [-.128, .050], [-.140, .012], [-.128, -.030], [-.112, -.070], [-.080, -.058], [-.045, -.070], [.045, -.070], [.080, -.058], [.112, -.070], [.128, -.030], [.140, .012], [.128, .050]], [.02] * 14, 5, 2, closed=True)
        R = []
        for z, k in ((-.013, .90), (-.015, .93), (-.012, .985), (-.006, 1.0), (.006, 1.0), (.012, .985), (.015, .93)):
            q = out * k; R.append(st(np.column_stack([q, np.full(len(q), z)])))
        tube(m, np.array(R), n, 'carbon', 'volante', L(6, 2), L(56, 20), wc=.9)
        # empunaduras
        for sg in (1, -1):
            P = [[sg * .118, .046, 0], [sg * .134, .015, -.004], [sg * .126, -.028, -.002], [sg * .108, -.064, .002]]
            q = smooth_path(st(np.array(P)), 30)
            rod(m, q, .0155, n, 'suit' if False else 'carbon', 'volante_puno', L(8, 3), L(12, 5), n=30)
        rod(m, [st(np.array([0, 0, .01])), st(np.array([0, 0, .16]))], .022, 'steering', 'carbon', 'columna', 1, L(16, 6))
    if m.lod == 0:
        # pantalla, botones, perillas, levas
        G = np.array([[st(np.array([u * .047, .014 + v * .027, -.0168])) for v in np.linspace(-1, 1, 5)] for u in np.linspace(-1, 1, 7)])
        emit(m, Surf(G, outward=lambda P: 0 * P - fw), n, 'glass', 'pantalla', 3, 2)
        for x, y in ((.064, .044), (.064, .022), (.066, -.002), (.090, .040), (.094, .012), (.088, -.016), (.036, -.048), (.066, -.034)):
            for sg in (1, -1):
                rod(m, [st(np.array([sg * x, y, -.013])), st(np.array([sg * x, y, -.0205]))], .0058, n, 'metal', 'boton', 1, 10, n=4)
        for x in (.0, .030, -.030):
            rod(m, [st(np.array([x, -.036, -.013])), st(np.array([x, -.036, -.026]))], .0098, n, 'metal', 'perilla', 1, 12, n=4)
        for sg in (1, -1):
            mid = np.array([[st(np.array([sg * (.062 + .070 * u), .050 - .055 * v - .010 * u, .030 + .004 * u])) for v in np.linspace(0, 1, 6)] for u in np.linspace(0, 1, 8)])
            plate(m, mid, .0018, n, 'carbon', 'leva', 3, 2)
        # tablero bajo el borde delantero
        mid = np.array([[[.690 - .16 * v, y, .625 - .015 * v - .10 * (y / .2) ** 2 * .3] for v in np.linspace(0, 1, 6)] for y in np.linspace(-.17, .17, 20)])
        plate(m, mid, .004, 'body', 'carbon', 'tablero', 8, 2)
        # cinturones
    # piso del habitaculo (tapa la vista al suelo)
    G = np.array([[[s, v * .20, .30] for v in np.linspace(-1, 1, 3)] for s in np.linspace(.75, -.30, 5)])
    emit(m, Surf(G, outward=lambda P: 0 * P + [0, 0, 1.]), 'body', 'carbon', 'cabina_piso', 1, 1)
    G = np.array([[[-.150 - .02 * v, y, .30 + .43 * v] for v in np.linspace(0, 1, 3)] for y in np.linspace(-.22, .22, 5)])
    emit(m, Surf(G, outward=lambda P: 0 * P + [1., 0, 0]), 'body', 'carbon', 'cabina_fondo', 1, 1)

def helmet_pt(az, el, off=0.0):
    """casco: az 0 = adelante, el elevacion. superficie suave con mentonera"""
    ca, sa, ce, se = np.cos(az), np.sin(az), np.cos(el), np.sin(el)
    a = np.where(ca > 0, .142, .150); b = .118; c = np.where(se > 0, .132, .128)
    e = 2.25
    r = (np.abs(ca * ce / a) ** e + np.abs(sa * ce / b) ** e + np.abs(se / c) ** e) ** (-1 / e)
    # mentonera hacia adelante y cuello mas angosto
    chin = np.exp(-((el + .50) / .30) ** 2) * np.clip(ca, 0, 1) ** 2
    neck = np.exp(-((el + 1.0) / .40) ** 2) * np.clip(-ca, 0, 1)
    r = r * (1 + .10 * chin - .06 * neck) + off
    return HEL + np.stack([r * ca * ce, r * sa * ce, r * se], -1)

def build_driver(m):
    L = m.L
    az = np.linspace(-np.pi, np.pi, 145); el = np.linspace(-1.12, np.pi / 2, 90)
    A, E = np.meshgrid(az, el, indexing='ij')
    P = helmet_pt(A, E)
    s = Surf(P, wrapU=True, outward=HEL, poleU=(False, False))
    # polo superior: normal hacia arriba
    s.N[:, -1] = [0, 0, 1.]
    emit(m, s, 'helmet', 'helmet', 'casco', L(44, 12, 6), L(30, 8, 4), mustU=[72])
    # visera: parche apenas por fuera
    def vis(u, v, off):
        a = u * 1.32; t = np.abs(u)
        e0 = -.22 + .10 * t ** 2; e1 = .42 - .22 * t ** 3
        return helmet_pt(a, e0 + (e1 - e0) * v, off)
    u = np.linspace(-1, 1, 61); v = np.linspace(0, 1, 21); U, V = np.meshgrid(u, v, indexing='ij')
    edge = np.minimum(np.minimum(1 - np.abs(U), 1) * 8, np.minimum(V, 1 - V) * 6); off = .0035 * np.sqrt(np.clip(edge, 0, 1)) - .0006
    emit(m, Surf(vis(U, V, off), outward=HEL), 'helmet', 'visor', 'visera', L(24, 8, 4), L(10, 4, 1))
    if m.lod == 0:
        # moldura de la visera, pivotes, tomas y alerita
        tv = np.linspace(0, 1, 80); per = np.concatenate([[(-1 + 2 * t, 0) for t in tv], [(1, t) for t in tv[1::4]], [(1 - 2 * t, 1) for t in tv[1:]], [(-1, 1 - t) for t in tv[1::4]]])
        q = np.array([vis(a, b, .0012) for a, b in per]); q[-1] = q[0]
        T = _norm(np.gradient(q, axis=0)); nn = _norm(q - HEL); w = np.cross(T, nn); e = ellipse(12, .0030, .0018)
        R = q[:, None] + e[None, :, :1] * w[:, None] + e[None, :, 1:] * nn[:, None]
        tube(m, R, 'helmet', 'carbon', 'visera_borde', 70, 6, caps=(False, False))
        for sg in (1, -1):
            p = helmet_pt(sg * 1.40, .06, 0); nrm = _norm(p - HEL)
            rod(m, [p, p + nrm * .006], .012, 'helmet', 'carbon', 'visera_pivote', 1, 14, n=4)
        for sg in (1, -1):   # salidas de aire atras
            p = helmet_pt(sg * 2.62, .78, .001); rbox(m, p, [.040, .016, .008], .003, 'helmet', 'carbon', 'casco_toma', axes=[_norm([.72, 0, .69]), [0, 1, 0], _norm([-.69, 0, .72])], nu=5, nv=10)
        p0 = np.array([helmet_pt(np.pi - x, .42, -.002) for x in np.linspace(-.75, .75, 21)])
        mid = np.stack([p0, p0 + [-.022, 0, .006]], 1)
        plate(m, mid, .0022, 'helmet', 'helmet', 'casco_alerita', 12, 1)
    # torso y hombros
    T = table([[.30, .190, .070, .30], [.42, .205, .085, .30], [.52, .205, .085, .30], [.565, .165, .075, .25], [.590, .090, .060, .2], [.612, .068, .058, .2], [.640, .066, .058, .2]], .012)
    R = []
    for z in np.linspace(.30, .640, 50):
        w, d, _ = T(z); e = ellipse(44, d, w, 2.5); lean = -.10 * (.60 - z)
        R.append(np.column_stack([-.030 + lean * -.6 + e[:, 0] + .02 * (1 - np.abs(e[:, 1]) / w), e[:, 1], np.full(len(e), z)]))
    tube(m, np.array(R), 'driver', 'suit', 'torso', L(18, 6, 3), L(28, 10, 5), caps=(False, True))
    if m.lod < 2:
        for sg in (1, -1):
            sh = np.array([-.01, sg * .175, .530]); hand = st(np.array([sg * .134, .008, -.034])); el_ = np.array([.170, sg * .232, .455])
            el_ = np.array([.165, sg * .205, .470])
            q = smooth_path([sh, el_, hand + [-.055, sg * .004, -.012], hand + [-.012, 0, -.002]], 40)
            rod(m, q, lambda t: .050 - .022 * t, 'driver', 'suit', 'brazo', L(14, 4), L(16, 7), n=40)
            # guante
            nh = 'hands'
            rbox(m, st(np.array([sg * .133, .010, -.018])), [.085, .058, .040], .018, nh, 'suit', 'guante', axes=[_norm(st(np.array([sg * -.02, 1, 0])) - STEER), _norm(st(np.array([1., .1 * sg, 0])) - STEER), _norm(np.cross(_norm(st(np.array([sg * -.02, 1, 0])) - STEER), _norm(st(np.array([1., .1 * sg, 0])) - STEER)))], nu=L(8, 3), nv=L(16, 6))
            if m.lod == 0:
                for k in range(4):
                    a = np.array([sg * .150, .036 - .018 * k, -.026]); b = np.array([sg * .156, .036 - .018 * k, .010]); c = np.array([sg * .128, .036 - .018 * k, .020])
                    rod(m, st(np.array([a, b, c])), .0092, nh, 'suit', 'dedo', 5, 8, n=16)
                rod(m, st(np.array([[sg * .125, .018, -.024], [sg * .105, .030, -.024], [sg * .092, .034, -.018]])), .0095, nh, 'suit', 'dedo', 4, 8, n=16)
        if m.lod == 0:
            # arnes y HANS
            for sg in (1, -1):
                q = smooth_path([[-.115, sg * .075, .640], [-.055, sg * .080, .620], [.030, sg * .078, .560], [.070, sg * .055, .47], [.075, sg * .035, .40]], 30)
                Tn, Un, Wn = frame_path(q, (.6, 0, .8))
                mid = np.stack([q + Wn * t + Un * .006 for t in (-.021, 0, .021)], 1)
                plate(m, mid, .0014, 'driver', 'metal' if False else 'carbon', 'arnes', 12, 1)
            q = smooth_path([[.045, .098, .585], [-.03, .118, .605], [-.095, .085, .635], [-.115, 0, .650], [-.095, -.085, .635], [-.03, -.118, .605], [.045, -.098, .585]], 60)
            rod(m, q, .020, 'driver', 'carbon', 'hans', 30, 10, rb=.010, n=60)


# ------------------------------------------------------------------ todo
NODES = {}
def build(lod=0):
    m = Mesh(lod)
    build_body(m); build_front_wing(m); build_rear_wing(m); build_floor(m); build_tail(m)
    build_top(m); build_arms(m); build_cockpit(m); build_driver(m); build_wheels(m)
    for p in m.parts:
        p['V'] = p['V'] + [0, 0, ZO]
    return m

def pivots():
    """pivotes en el marco del auto (z de mundo): nodo -> (padre, posicion)"""
    z = ZO
    d = {'body': (None, (0, 0, 0)), 'front_wing': ('body', (2.80, 0, .16 + z)), 'fw_flap': ('front_wing', (FW_PIV[0], 0, FW_PIV[1] + z)),
         'rear_wing': ('body', (-1.90, 0, .45 + z)), 'rw_flap': ('rear_wing', (RW_PIV[0], 0, RW_PIV[1] + z)),
         'rain_light': ('body', (-2.468, 0, .279 + z)), 'steering_mount': ('body', tuple(STEER + [0, 0, z])), 'steering': ('steering_mount', tuple(STEER + [0, 0, z])),
         'hands': ('steering', tuple(STEER + [0, 0, z])), 'driver': ('body', tuple(NECK + [0, 0, z])), 'helmet': ('driver', tuple(NECK + [0, 0, z]))}
    for c, s, y, r in (('FL', XF, YF, RF), ('FR', XF, -YF, RF), ('RL', XR, YR, RR), ('RR', XR, -YR, RR)):
        d['hub_' + c] = (None, (s, y, r)); d['upright_' + c] = ('hub_' + c, (s, y, r)); d['wheel_' + c] = ('hub_' + c, (s, y, r))
        d['arms_' + c] = ('body', (s, np.sign(y) * .15, r))
    return d

if __name__ == '__main__':
    import collections
    for l in (0, 1, 2):
        m = build(l); c = collections.Counter()
        for p in m.parts: c[p['node']] += len(p['F'])
        print(l, m.tris(), dict(c))
        V = np.concatenate([p['V'] for p in m.parts]); print('  min', V.min(0).round(3), 'max', V.max(0).round(3))
