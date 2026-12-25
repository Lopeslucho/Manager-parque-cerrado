"""Libreas del auto: cada texel de UV0 se pinta por su posicion 3D, asi el diseno cruza las costuras.
   python librea.py <carpeta temporal> [equipo,...]      -> hoja de control de texturas
   Coordenadas de los disenos: x izquierda, y arriba, z adelante (metros, como car.glb)."""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw, ImageFont
RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
TMP = os.environ.get('ARTE_TMP', '/tmp/claude-0/s/446207330628/scratchpad/arte')
W_MM = .0007
NO = {'front_wing': 1, 'fw_flap': 2, 'rear_wing': 3, 'rw_flap': 4}
sst = lambda e0, e1, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - e0) / (e1 - e0), 0, 1))
aa = lambda d, w=W_MM: sst(-w, w, d)
band = lambda d, h: aa(h - np.abs(d))

# ---------------------------------------------------------------- mapa de posiciones
def raster(parts, size, clave='uv0'):
    """posicion, normal y nodo de cada texel (coordenadas de car.glb), con margen de 14 px"""
    from scipy.ndimage import distance_transform_edt
    P = np.zeros((size, size, 3), np.float32); N = np.zeros_like(P); no = np.zeros((size, size), np.uint8); ok = np.zeros((size, size), bool)
    for p in parts:
        U = p[clave] * size; U = np.stack([U[:, 0], size - U[:, 1]], 1); V = p['V'][:, [1, 2, 0]]; Nn = p['N'][:, [1, 2, 0]]; k = NO.get(p['node'], 0)
        for t in p['F']:
            a, b, c = U[t]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c) - .5).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c) + .5).astype(int)
            x0 = max(x0, 0); y0 = max(y0, 0); x1 = min(x1, size); y1 = min(y1, size)
            det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
            if abs(det) < 1e-9 or x1 <= x0 or y1 <= y0: continue
            X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5)
            w1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / det; w2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / det; w0 = 1 - w1 - w2
            q = (w0 > -1e-3) & (w1 > -1e-3) & (w2 > -1e-3)
            if not q.any(): continue
            W = np.stack([w0[q], w1[q], w2[q]], 1); iy, ix = np.nonzero(q); iy += y0; ix += x0
            P[iy, ix] = W @ V[t]; N[iy, ix] = W @ Nn[t]; no[iy, ix] = k; ok[iy, ix] = True
    d, ij = distance_transform_edt(~ok, return_indices=True); near = d < 14
    P = P[ij[0], ij[1]]; N = N[ij[0], ij[1]]; no = no[ij[0], ij[1]]; P[~near] = 0; N /= np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-6); return P, N, no, near
def posmap(size=4096):
    f = os.path.join(TMP, 'cache', 'pos_%d.npz' % size)
    if os.path.exists(f): d = np.load(f); return d['P'], d['N'], d['no'], d['ok'], float(d['pxm'])
    import f1car; from atlas import atlas, assign
    m = f1car.build(0); A0, A1, s0, s1 = atlas(m.parts); assign(m.parts, A0, A1); P, N, no, near = raster([p for p in m.parts if p['mat'] == 'livery'], size); pxm = s0 * size / 2048
    os.makedirs(os.path.dirname(f), exist_ok=True); np.savez(f + '.t.npz', P=P, N=N, no=no, ok=near, pxm=pxm); os.replace(f + '.t.npz', f); return P, N, no, near, pxm

# ---------------------------------------------------------------- patrones del juego (iguales a src/render/cars/livery.ts)
def patron(i, P, N, no):
    X = P[..., 0]; x = np.abs(X); y = P[..., 1]; z = P[..., 2]; wf = (no == 1) | (no == 2); wr = (no == 3) | (no == 4); nx = np.abs(N[..., 0]); ny = N[..., 1]
    b = np.zeros(x.shape, np.float32); c = b.copy(); k = b.copy(); s = lambda m, v, o: np.where(m, v, o)
    if i == 0: d = -.35 - z - 1.15 * np.abs(y - .47); b = aa(d); c = band(d + .035, .03); b = s(wf, aa(x - .62), b); c = s(wf, band(x - .6, .02), c); b = s(wr, 1., b)
    elif i == 1:
        t = aa(.085 - x) * (ny > .25); c = band(x - .112, .012) * (ny > .2); l = band(y - .5, .045) * (nx > .3) * (z < .9); b = np.maximum(t, l); c = np.maximum(c, band(y - .565, .009) * (nx > .3) * (z < .9))
        w = wf | wr; b = s(w, aa(x - .5), b); c = s(w, band(x - .48, .012), c)
    elif i == 2: d = -.45 - z + 1.9 * (y - .45); b = aa(d); c = band(d + .06, .022) + band(d + .13, .01); b = s(wf, aa(X * .6 + (z - 2.4)), b); b = s(wr, 1., b)
    elif i == 3: d = .425 + .05 * z - y; b = aa(d); c = band(d, .011); b = s(wf, 0., b); c = s(wf, 0., c); b = s(wr, aa(.62 - y), b); c = s(wr, band(y - .62, .01), c)
    elif i == 4: d = .5 + .11 * np.sin(z * 1.75 + .9) - .07 * z - y; b = aa(d); c = band(d - .04, .022); b = s(wf, aa(x - .55 - .1 * np.sin(z * 9.)), b); c = s(wf | wr, 0., c); b = s(wr, aa(.7 + .08 * np.sin(X * 5.) - y), b)
    elif i == 5: b = np.maximum(aa(z - 2.02), aa(-1.25 - z)); c = band(z - 1.98, .025) + band(z + 1.21, .03); b = s(wf | wr, 1., b); c = s(wf, aa(x - .8), c); c = s(wr, aa(x - .55), c)
    elif i == 6:
        d = y - .6 - .12 * sst(-.4, .5, z) + .16 * sst(.2, 2.6, z); d = np.minimum(d, .13 + .25 * (1 - sst(-1.2, .6, z)) - x); b = aa(d); c = band(d, .009); b = s(wf, 0., b); c = s(wf, aa(x - .8), c); b = s(wr, 1., b)
    else: d = .3 - y; k = aa(d) * (no == 0); c = band(d, .012); c = s(wf, aa(x - .84), c); b = s(wf, aa(.32 - x), b); c = s(wr, aa(x - .56), c); b = s(wr, 0., b)
    return [np.clip(v, 0, 1).astype(np.float32) for v in (b, c, k)]
PATRONES = ['flecha', 'franjas', 'corte', 'clasica', 'ola', 'bloques', 'lomo', 'filo']

# ---------------------------------------------------------------- disenos propios de cada equipo (sin copiar logos)
def equipo(t, P, N, no):
    X = P[..., 0]; x = np.abs(X); y = P[..., 1]; z = P[..., 2]; wf = (no == 1) | (no == 2); wr = (no == 3) | (no == 4); w = wf | wr; up = N[..., 1]; side = np.abs(N[..., 0])
    o = np.zeros(x.shape, np.float32); b = o.copy(); c = o.copy(); k = o.copy(); s = lambda m, v, q: np.where(m, v, q)
    ep = aa(x - .565) if False else aa(side - .75, .05)      # derivas: caras verticales
    if t == 'mclaren':
        d = .30 + .075 * sst(.9, -.4, z) + .24 * sst(-.88, -1.75, z) - y; b = aa(d); c = band(d + .020, .006) * aa(.9 - z)
        e = -1.05 - z + 1.3 * (y - .62); b = np.maximum(b, aa(e)); c = np.maximum(c, band(e + .05, .012) * aa(-d - .02))
        b = s(wf, aa(.30 - x), b); c = s(wf, band(x - .315, .010), c); b = s(wr, ep * aa(.70 - y), b); c = s(wr, 0, c)
    elif t == 'mercedes':
        # plata que se rompe en barras diagonales hacia el negro de atras
        u = z + .55 * (y - .45); f = np.clip((.35 - u) / 1.5, 0, 1); q = (u * 11) % 1.0; b = aa(f - q, .035) * aa(y - .725); b = np.maximum(b, aa(-1.32 - u)); b = np.maximum(b, aa(-1.13 - z + .9 * (y - .5)) * aa(.725 - y))
        l = band(y - (.395 + .02 * z), .0075) * aa(side - .25, .08) * aa(z + 1.9) * aa(2.3 - z); c = l
        k = aa(.268 - y); b = s(wf, aa(x - .55), b); c = s(wf, band(x - .53, .012), c); k = s(wf, 0, k); b = s(wr, 1., b); c = s(wr, ep * band(y - .735, .010), c); k = s(wr, 0, k)
    elif t == 'redbull':
        d = y - (.447 + .17 * sst(1.2, -.6, z)); e = (.62 + .13 * sst(1.6, -1.4, z)) - y; g = np.minimum(d, e) - .012; g = np.minimum(g, z + 1.55 - .6 * (y - .6)); g = np.minimum(g, 1.75 - z)
        b = aa(g) * aa(side - .30, .10); c = band(d - .012 + .022, .009) * aa(z + 1.55) * aa(1.9 - z) * aa(side - .30, .10)
        n = aa(z - 2.35 - .2 * x); c = np.maximum(c, n); b = b * (1 - n)
        k = aa(.24 - y); b = s(wf, aa(x - .60), b); c = s(wf, band(x - .585, .012), c); k = s(w, 0, k); b = s(wr, ep, b); c = s(wr, 0, c)
    elif t == 'ferrari':
        # lomo blanco desde la toma de aire, filo negro
        d = y - .738 - .08 * sst(-.95, -1.9, z); g = np.minimum(d, -.18 - z); b = aa(g); c = band(g + .010, .0065)
        r = np.minimum(.055 - x, up - .3); r2 = aa(r) * aa(z - .9); b = np.maximum(b, 0 * r2); k = aa(.235 - y)
        c = np.maximum(c, band(y - (.394 + .02 * z), .004) * aa(side - .3, .08) * aa(.7 - z)); b = s(wf, aa(x - .72), b); c = s(wf, band(x - .705, .010), c); k = s(w, 0, k); b = s(wr, 0, b); c = s(wr, ep * aa(.62 - y), c)
    elif t == 'williams':
        d = .335 + .025 * sst(1.2, -.6, z) + .15 * sst(-.9, -1.8, z) + .27 * sst(1.4, 2.7, z) - y; b = aa(d); c = band(d + .024, .005) + band(d + .042, .0025)
        e = -1.20 - z - .9 * (y - .55); b = np.maximum(b, aa(e)); c = np.clip(c, 0, 1) * aa(-e); b = s(wf, aa(.42 - x), b); c = s(wf, band(x - .432, .008), c); b = s(wr, ep * aa(.74 - y), b); c = s(wr, 0, c)
    elif t == 'racingbulls':
        d = .345 + .04 * np.sin(z * 1.5 + .4) - .02 * z + .10 * sst(-.95, -1.8, z) - y; b = aa(d); c = band(d + .022, .007)
        # trazos cortos que se pierden hacia atras
        for j, (y0, l) in enumerate(((.60, .9), (.645, 1.25), (.69, .7))): b = np.maximum(b, band(y - y0 - .05 * (z + .6), .0085) * aa(-1.04 - z) * aa(z + 1.04 + l * .6) * aa(side - .3, .08))
        n = aa(z - 2.45); b = np.maximum(b, n); c = c * (1 - n); b = s(wf, aa(x - .5), b); c = s(wf, band(x - .485, .010), c); b = s(wr, ep, b); c = s(wr, 0, c)
    elif t == 'astonmartin':
        d = .355 + .035 * sst(.6, -1.5, z) - y; k = aa(d); c = band(d + .008, .0045)
        e = np.minimum(-1.0 - z - .8 * np.abs(y - .62), .9); b = aa(e) * (1 - k); c = np.maximum(c, band(e + .012, .005) * (1 - k)); c = np.maximum(c, band(x - .165 + .03 * (z - 1), .004) * aa(up - .35, .05) * aa(z - .95) * aa(2.75 - z))
        b = s(wf, 0, b); c = s(wf, aa(x - .80) * (no == 2) + band(x - .56, .006), c); k = s(w, 0, k); b = s(wr, 0, b); c = s(wr, ep * band(y - .735, .006), c)
    elif t == 'haas':
        e = -1.20 - z + 1.1 * (y - .5); b = aa(e); c = band(e + .045, .028) + band(e + .105, .010); d = .27 - y; b = np.maximum(b, aa(d)); c = np.clip(c, 0, 1) * (1 - aa(d))
        n = aa(z - 2.30 + .4 * x); b = np.maximum(b, n); c = np.maximum(c * (1 - n), band(z - 2.30 + .4 * x + .02, .012)); b = s(wf, aa(.36 - x), b); c = s(wf, aa(x - .82), c); b = s(wr, 1., b); c = s(wr, ep * aa(y - .80), c)
    elif t == 'audi':
        # tres bloques netos: titanio, rojo, fibra
        u = z + .18 * (y - .5); c = aa(.24 - u) * aa(u + .90); k = aa(-.90 - u); b = o; k = np.maximum(k, aa(.255 - y)); c = c * aa(y - .255); b = s(wf, aa(x - .62), b); c = s(wf, 0, c); k = s(wf, 0, k); c = s(wr, ep, c); k = s(wr, 0, k); b = s(wr, 1 - ep, b)
    elif t == 'alpine':
        e = -1.16 - z + .95 * (y - .5); b = aa(e); u = np.clip((e + .13) / .13, 0, 1); q = ((z * .8 + y * 1.1) * 14) % 1; b = np.maximum(b, aa(u * .85 - q, .05) * aa(u - .02)); d = .26 - y; c = aa(d); b = b * (1 - c)
        n = aa(z - 2.42); c = np.maximum(c, band(z - 2.42, .010)); b = np.maximum(b, n); b = s(wf, aa(x - .66), b); c = s(wf, aa(.28 - x), c); b = s(wr, 1., b); c = s(wr, 0, c)
    elif t == 'cadillac':
        # asimetrico: izquierda negra, derecha blanca, con la costura en cheurones
        q = np.abs(((z * 2.2) % 1) - .5) * .10; m = aa(-(X + .0) + (q - .025) * (z < 0.2), .0015); b = m * 1.; c = band(X - q + .025, .006) * (z < 0) + band(X, .006) * (z >= 0); c = c * aa(up - .2, .05)
        k = aa(.24 - y); c = np.maximum(c, band(y - .262, .005) * (1 - m)); b = s(w, aa(-X), b); c = s(w, 0, c); k = s(w, 0, k)
    return [np.clip(v, 0, 1).astype(np.float32) for v in (b, c, k)]
ACABADO = {  # (metal, rugosidad, barniz)
    'mclaren': (0, .30, 1.), 'mercedes': (.75, .30, 1.), 'redbull': (.0, .42, .30), 'ferrari': (0, .38, .55), 'williams': (.15, .30, 1.), 'racingbulls': (0, .30, 1.), 'astonmartin': (.45, .28, 1.), 'haas': (0, .33, .8), 'audi': (.70, .36, .6), 'alpine': (.25, .28, 1.), 'cadillac': (0, .34, .8)}

# ---------------------------------------------------------------- leyendas
def fuente(px, wght=800, wdth=125, italic=False):
    f = ImageFont.truetype(os.path.join(TMP, 'cache', 'archivo-%s.ttf' % ('italic' if italic else 'normal')), px); f.set_variation_by_axes([wght, wdth]); return f
def palabra(txt, w, h, estilo):
    H = 220 if estilo != 'num' else 420; W = int(H * w / h); im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im); px = int(H * 1.05)
    ax = dict(word=(800, 125, False), fina=(500, 125, False), cond=(750, 90, False), num=(850, 100, True))[estilo]
    while px > 20:
        f = fuente(px, *ax); bb = d.textbbox((0, 0), txt, font=f)
        if bb[2] - bb[0] <= W * .98 and bb[3] - bb[1] <= H * .98: break
        px = int(px * .95)
    d.text(((W - bb[2] - bb[0]) / 2, (H - bb[3] - bb[1]) / 2), txt, font=f, fill=255); return np.asarray(im, np.float32) / 255
def leyendas(nombre, codigo, sp, num=None):
    """(texto, centro, normal, arriba, ancho, alto, fondo, estilo, nodos)"""
    S = lambda i: sp[i % len(sp)].upper(); L = []
    for sx in (1, -1):
        n = (sx, 0, 0); u = (0, 1, 0)
        L += [(S(0), (sx * .55, .47, -.32), n, u, .98, .125, .5, 'word', (0,)), (nombre.upper(), (sx * .2, .665, -.66), n, u, .60, .085, .45, 'word', (0,)), (S(1), (sx * .3, .50, .98), n, u, .40, .055, .3, 'word', (0,)),
              (S(2), (sx * .3, .305, -.62), n, u, .44, .042, .5, 'fina', (0,)), (S(3), (sx * .95, .19, 2.33), n, u, .27, .05, .22, 'cond', (1, 2)), (S(0), (sx * .6, .66, -2.265), n, u, .26, .055, .2, 'cond', (3, 4))]
        if num: L += [(str(num), (sx * .05, .82, -1.02), n, u, .26, .15, .4, 'num', (0,))]
    if num: L += [(str(num), (0, .4, 2.42), (0, 1, 0), (0, 0, -1), .2, .18, .45, 'num', (0,))]
    L += [(S(0), (0, .87, -2.35), (0, .35, -1), (0, 1, 0), .84, .11, .35, 'word', (3, 4)), (S(0), (0, .87, -2.2), (0, .45, 1), (0, 1, 0), .84, .11, .35, 'word', (3, 4)), (codigo, (0, .16, 2.55), (0, 1, .1), (0, 0, -1), .01, .01, .1, 'cond', (9,))]
    return L

def lin(h): v = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)

def pintar(pesos, col, ley, size=4096):
    """-> (RGB sRGB uint8, fibra 0..1). col: primary/secondary/accent"""
    P, N, no, ok, pxm = posmap(size); b, c, k = pesos; A, B, C = (lin(col[q]) for q in ('primary', 'secondary', 'accent'))
    img = A * (1 - b[..., None]) + B * b[..., None]; img = img * (1 - c[..., None]) + C * c[..., None]; img = img * (1 - k[..., None]) + np.array([.018, .019, .021]) * k[..., None]
    lum = np.array([.2126, .7152, .0722]); base = img.copy(); T = lin(col.get('text', '#FFFFFF'))
    for txt, ce, n, u, w, h, dep, est, nod in ley:
        n = np.array(n, float); n /= np.linalg.norm(n); u = np.array(u, float); u -= n * (u @ n); u /= np.linalg.norm(u); r = np.cross(u, n); D = P - np.array(ce)
        qx = D @ r / w; qy = D @ u / h; qz = D @ n / dep; m = (np.abs(qx) < .5) & (np.abs(qy) < .5) & (np.abs(qz) < 1) & (N @ n > .3) & np.isin(no, nod) & ok
        if not m.any(): continue
        g = palabra(txt, w, h, est); H, W = g.shape; fx = (qx[m] + .5) * W - .5; fy = (.5 - qy[m]) * H - .5; x0 = np.clip(np.floor(fx).astype(int), 0, W - 2); y0 = np.clip(np.floor(fy).astype(int), 0, H - 2); tx = np.clip(fx - x0, 0, 1); ty = np.clip(fy - y0, 0, 1)
        a = g[y0, x0] * (1 - tx) * (1 - ty) + g[y0, x0 + 1] * tx * (1 - ty) + g[y0 + 1, x0] * (1 - tx) * ty + g[y0 + 1, x0 + 1] * tx * ty
        # el color de la leyenda contrasta con lo que hay debajo, letra por letra si el fondo cambia
        l0 = base[m] @ lum; lu = float(np.average(l0, weights=a + 1e-3)); okT = (np.maximum(T @ lum, l0) + .05) / (np.minimum(T @ lum, l0) + .05) > 2.6; todo = np.average(okT, weights=a + 1e-3) > .97 and not (T @ lum < .2 and lu < .27)   # sobre rojo, blanco
        K = np.where((l0 > .27)[:, None], np.full(3, .010), np.full(3, .90)) if not todo else np.broadcast_to(T, (len(l0), 3)); img[m] = img[m] * (1 - a[:, None]) + K * a[:, None]; k[m] *= 1 - a
    return (srgb(img) * 255 + .5).astype(np.uint8), k

# ---------------------------------------------------------------- juntas, tornillos y rejillas (altura en metros)
def relieve(P, N, no, pxm):
    X = P[..., 0]; x = np.abs(X); y = P[..., 1]; z = P[..., 2]; side = np.abs(N[..., 0]); up = N[..., 1]; h = np.zeros(x.shape, np.float32); g = max(.0011, 1.1 / pxm); body = no == 0
    def junta(d, m, a=.0007): nonlocal h; h -= a * np.exp(-(d / g) ** 2) * m
    def torn(t, d, paso, m, r=.0052):   # cabezas al ras a lo largo de una junta
        nonlocal h; q = (t / paso - np.round(t / paso)) * paso; rr = np.sqrt(q * q + d * d); h -= .0006 * np.exp(-((rr - r) / g) ** 2) * m; h -= .0009 * (rr < r * .38) * m
    for z0, y0 in ((2.46, 0), (.80, 0), (-.30, .52), (-1.52, 0)):
        m = body * (y > y0); junta(z - z0, m); torn(y if True else x, z - z0 - .014, .085, m * (side > .5)); torn(X, z - z0 - .014, .075, m * (up > .6))
    m = body * (side > .3) * (z < .78) * (z > -1.52); d = y - (.60 - .05 * (z + .3)); junta(d, m); torn(z, d - .013, .11, m)
    m = body * (side > .25) * (z < .55) * (z > -1.5); d = y - .235; junta(d, m); torn(z, d - .013, .13, m)
    # rejillas de salida de calor sobre el ponton
    a = .28 * (z + .62) + .335; u = (z + .62); v = x - a; m = body * (up > .55) * (np.abs(u) < .19) * (np.abs(v) < .055) * (y > .4); q = (u / .042) % 1.0; h += .0045 * m * (sst(0, .25, q) - sst(.25, 1, q) * 1.0) * sst(.055, .045, np.abs(v))
    for no_, x0 in ((1, .30), (2, .30), (3, .28), (4, .28)):
        m = no == no_; torn(z, x - x0, .06, m * (np.abs(up) > .6), .0035)
    return h
def normal(h, pxm, ok):
    s = pxm; gx = np.gradient(h, axis=1) * s; gy = -np.gradient(h, axis=0) * s; n = np.stack([-gx, -gy, np.ones_like(h)], -1); n[~ok] = (0, 0, 1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return ((n * .5 + .5) * 255 + .5).astype(np.uint8)

def equipos():
    T = json.load(open(os.path.join(RAIZ, 'src/core/data/json/teams.json'))); return T if isinstance(T, list) else T.get('teams', list(T.values()))
SP = [s['name'] for s in json.load(open(os.path.join(RAIZ, 'src/core/data/json/sponsors.json')))] if isinstance(json.load(open(os.path.join(RAIZ, 'src/core/data/json/sponsors.json'))), list) else [s['name'] for s in list(json.load(open(os.path.join(RAIZ, 'src/core/data/json/sponsors.json'))).values())[0]]
def patro(i): c = [s for s in SP if 6 <= len(s) <= 10 and ' ' not in s]; return [c[(i * 4 + j * 1) % len(c)] for j in range(4)]

def textura(t, size=4096):
    """archivos de la librea de un equipo; devuelve rutas (color, fibra). Se guardan en TMP/cache"""
    os.makedirs(os.path.join(TMP, 'cache'), exist_ok=True); fc = os.path.join(TMP, 'cache', 'lib_%s_%d.png' % (t, size)); fk = fc.replace('lib_', 'fib_')
    if not all(os.path.exists(q) and os.path.getmtime(q) > os.path.getmtime(__file__) for q in (fc, fk)):   # si cambio este guion, se pinta de nuevo
        P, N, no, ok, pxm = posmap(size); E = equipos(); i = [e['id'] for e in E].index(t); e = E[i]
        im, k = pintar(equipo(t, P, N, no), e['colors'], leyendas(e['name'], e['shortCode'], patro(i)), size); Image.fromarray(im).save(fc); Image.fromarray((k * 255).astype(np.uint8)).save(fk)
    return fc, fk
def mapa_normal(size=4096):
    f = os.path.join(TMP, 'cache', 'nor_%d.png' % size)
    if not os.path.exists(f): P, N, no, ok, pxm = posmap(size); Image.fromarray(normal(relieve(P, N, no, pxm), pxm, ok)).save(f)
    return f
def control(size=2048):
    """cada leyenda tiene que caer sobre un solo color: avisa las que cruzan dos"""
    P, N, no, ok, pxm = posmap(4096); q = 4096 // size; P, N, no, ok = P[::q, ::q], N[::q, ::q], no[::q, ::q], ok[::q, ::q]; lum = np.array([.2126, .7152, .0722])
    for i, e in enumerate(equipos()):
        b, c, k = equipo(e['id'], P, N, no); A, B, C = (lin(e['colors'][v]) for v in ('primary', 'secondary', 'accent')); im = A * (1 - b[..., None]) + B * b[..., None]; im = im * (1 - c[..., None]) + C * c[..., None]; im = im * (1 - k[..., None]) + .019 * k[..., None]; l = im @ lum
        for txt, ce, n, u, w, h, dep, est, nod in leyendas(e['name'], e['shortCode'], patro(i)):
            n = np.array(n, float); n /= np.linalg.norm(n); u = np.array(u, float); u -= n * (u @ n); u /= np.linalg.norm(u); r = np.cross(u, n); D = P - np.array(ce); m = (np.abs(D @ r / w) < .49) & (np.abs(D @ u / h) < .45) & (np.abs(D @ n / dep) < 1) & (N @ n > .3) & np.isin(no, nod) & ok
            if m.sum() < 20: continue
            v = l[m]; med = np.median(v); mal = np.mean((np.maximum(v, med) + .05) / (np.minimum(v, med) + .05) > 1.5)
            if mal > .03: print('%-12s %-14s y %.2f z %.2f  otro color en %2.0f %%' % (e['id'], txt, ce[1], ce[2], mal * 100))
if __name__ == '__main__' and '--control' in sys.argv: control()
elif __name__ == '__main__':
    for t in (sys.argv[1].split(',') if len(sys.argv) > 1 else [e['id'] for e in equipos()]): print(textura(t))
