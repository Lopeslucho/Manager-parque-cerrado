"""Genera public/tracks/<id>/track.json (y una imagen de control). Uso: python build_track.py <id> [...]"""
from __future__ import annotations
import json, os, sys, math
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.signal import find_peaks
from scipy.spatial import cKDTree
import axis, geom, ref, dem
from circuits import C, BAC

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
OUT = os.environ.get('GEO_OUT', f'{ROOT}/public/tracks')
IMG = os.environ.get('GEO_IMG', os.path.join(axis.CACHE, '../img'))
DS = 4.5


def wrap(s, L):
    return (s + L / 2) % L - L / 2


def width_profile(cfg, n, ds, L, X, tw):
    w = np.full(n, float(cfg.get('w', 12)))
    if tw is not None:                                  # anchos TUMFTM: siempre miden de menos
        d, j = cKDTree(tw[0]).query(X)
        t = tw[1][j] * 1.12 + .6
        w = np.where(d < 9, np.clip(t, cfg.get('w', 12) - 1.0, cfg.get('w', 12) + 3.5), w)
    s = np.arange(n) * ds
    for a, b, v in cfg.get('wseg', []):
        r = (s - a) % L
        w[r < (b - a) % L] = v
    return geom.smooth(w, 22 / ds)


def pit_from_ref(cfg, R, X, N, L, ds, wtot, sgn, zoff):
    """Calle de boxes desde las paradas de carrera: curva media, puestos y zona limitada."""
    n = len(X)
    tr = cKDTree(X)
    S, O, Z, box, vs = [], [], [], [], []
    P2 = []
    for p in R.o['pits']:
        A = p['loc']
        if len(A) < 60:
            continue
        q = R.to(A[:, 1:3])
        d, j = tr.query(q)
        A, q, d, j = A[d < 95], q[d < 95], d[d < 95], j[d < 95]      # hay una posición "sin dato" lejos de la pista
        if len(q) < 60:
            continue
        off = ((q - X[j]) * N[j]).sum(1)
        away = R.tl.query(q)[0] > 1.0                      # fuera de la línea de referencia = sistema de boxes
        # tramo continuo más largo que contiene la detención
        v = np.hypot(*(q[2:] - q[:-2]).T) / np.maximum(A[2:, 0] - A[:-2, 0], .05)
        st = np.where(v < 1.0)[0] + 1
        st = st[(sgn * off[st] > wtot[j[st]] / 2 + 1.5)]
        if not len(st):
            continue
        c = int(np.median(st))
        if not away[c]:
            continue
        a = c
        while a > 0 and away[a - 1] and abs(wrap((j[a - 1] - j[c]) * ds, L)) < 1100:
            a -= 1
        b = c
        while b < len(q) - 1 and away[b + 1] and abs(wrap((j[b + 1] - j[c]) * ds, L)) < 1100:
            b += 1
        P2.append((A[a:b + 1, 0], q[a:b + 1], A[a:b + 1, 3] + zoff, c - a))
        box.append((p['team'], q[c]))
    return P2, box


def build(cid, verbose=True):
    cfg = dict(C[cid], id=cid)
    P, tw, pr, info = axis.solve(cfg)
    Loff = cfg['L']
    n = int(round(Loff / DS))
    has = cid in ref.of1.KEY and not cfg.get('noref')
    R = None
    X, _ = geom.resample_spline(P, n)
    warn = []
    if has:
        R = ref.Ref(cid, axis.CACHE, P)
        Ln = R.line(P, lam=2500.)
        if cfg.get('axis') == 'line':
            X = axis.from_line(X, Ln, cfg.get('w', 12), n)
        w0 = width_profile(cfg, n, Loff / n, Loff, X, tw)
        if not cfg.get('wseg'):
            pass
        rm = cfg.get('rmin', 6.0)
        X, ex = axis.contain(X, Ln, w0)
        X = axis.min_radius(X, w0, rm)
        X, ex2 = axis.contain(X, Ln, w0, iters=1)
        X = axis.min_radius(X, w0, rm - 1.5)
        info['contain'] = max(ex, ex2)
    # centrar y llevar a la longitud oficial exacta
    X, L = geom.resample_spline(X, n)
    k = Loff / L
    c = (X.min(0) + X.max(0)) / 2
    lon, lat = pr.inv(*c)
    f = lambda p: (np.asarray(p) - c) * k
    X = f(X)
    pr = axis.Proj(float(lat), float(lon), pr.k * k)
    info['scale'] = pr.k
    ds = Loff / n
    # línea de meta
    if has:
        Ln = f(Ln)
        R.R, R.t = R.R * k, (R.t - c) * k
        R.tl = cKDTree(geom.resample_poly(Ln, .5))
        mk = R.marks(X, ds)
        s0 = mk['start'][0]
        ex = X[int(s0 // ds) % n]
    else:
        c0 = axis.bacinger(cfg['b'])[0][::-1] if not cfg.get('start') else cfg['start']
        p0 = np.array(pr.fwd(c0[1], c0[0]))
        s0 = cKDTree(X).query(p0)[1] * ds - cfg.get('so', 0)
        mk = None
    # remuestreo con s=0 exactamente en la meta
    fine, _ = geom.resample_spline(X, n * 8)
    i0 = int(round((s0 % Loff) / Loff * n * 8)) % (n * 8)
    X, L = geom.resample_spline(np.roll(fine, -i0, 0), n)
    T, N, kk = geom.frame(X)
    s = np.arange(n) * ds
    if mk:
        mk = R.marks(X, ds)
    w = width_profile(cfg, n, ds, Loff, X, (f(tw[0]), tw[1]) if tw else None)
    wl = wr = w / 2
    # línea de carrera
    off = None
    if has:
        fl = geom.resample_poly(Ln, .5)
        off = ((fl[cKDTree(fl).query(X)[1]] - X) * N).sum(1)
        lim = w / 2 - 1.0
        over = np.maximum(np.abs(off) - lim, 0)
        info['over'] = float(over.max())
        e = geom.raceline(X, wl, wr, margin=.95, ref=np.clip(off, -lim, lim), mu=cfg.get('mu', 1.5e-7), iters=14)
    else:
        e = geom.raceline(X, wl, wr, margin=.95, iters=14)
    Q = X + N * e[:, None]
    rk = geom.kappa3(np.roll(Q, 1, 0), Q, np.roll(Q, -1, 0))
    rk = geom.smooth(rk, .9)
    ks = geom.smooth(kk, .9)
    # altura
    if has:
        Pc, zc = R.cloud()
        jc = cKDTree(X).query(Pc)[1] * ds
        y = geom.fit_height(jc, zc, Loff, n, lam=cfg.get('lamz', 3e4), tau=.5)
        if cfg.get('cross'):
            pass
        info['dz_ref'] = float(np.ptp(zc))
    else:
        lo, la = pr.inv(X[:, 0], X[:, 1])
        h = dem.copernicus(lo, la, axis.CACHE)
        if np.isnan(h).any():
            h = dem.terrarium(lo, la, axis.CACHE, 14)
        y = geom.fit_height(s, h, Loff, n, lam=cfg.get('lamz', 4e6), tau=cfg.get('tau', .3), ctrl=cfg.get('zc', ()))
        if cfg.get('dh'):
            y = y.min() + (y - y.min()) * cfg['dh'] / np.ptp(y)
    ybase = float(y.min())
    y = y - ybase
    info['ybase'] = ybase
    # vuelta teórica
    step = np.hypot(*(np.roll(Q, -1, 0) - Q).T)
    bank = np.zeros(n)
    kn = np.clip(np.abs(geom.smooth(kk, 3)) * 60, 0, 1)
    bank += -np.sign(geom.smooth(kk, 3)) * kn * cfg.get('camber', 1.5)
    bk = list(cfg.get('bank', []))
    if cfg.get('banks'):
        for num, sa, d in (cfg.get('corners') or mv_corners(cid, R, X, ds, geom.smooth(rk, 1.5))):
            if num in cfg['banks']:
                kz = geom.smooth(rk, 2); i = int(sa / ds); sg = 1 if d == 'L' else -1; a = b = i
                while sg * kz[a % n] > 1 / 400 and i - a < 70: a -= 1
                while sg * kz[b % n] > 1 / 400 and b - i < 70: b += 1
                bk.append((a * ds - 25, b * ds + 25, cfg['banks'][num]))
    for a, b, v in bk:
        r = (s - a) % Loff
        m = r < (b - a)
        prof = np.clip(np.minimum(r, (b - a) - r) / 30, 0, 1)
        prof = prof * prof * (3 - 2 * prof)
        bank = np.where(m, bank * (1 - prof) + v * prof, bank)
    bank = geom.smooth(bank, 2)
    v, t = geom.lap(rk, step, y, bank)
    # sectores
    if mk:
        s1, s2 = mk['s1'][0] % Loff, mk['s2'][0] % Loff
    else:
        ft = cfg['secT']; tt = np.cumsum(ft) / sum(ft) * t[-1]
        s1, s2 = np.interp(tt[0], t, np.r_[s, Loff]), np.interp(tt[1], t, np.r_[s, Loff])
    # curvas
    cor = []
    sk = geom.smooth(rk, 1.5)
    clist = cfg.get('corners') or mv_corners(cid, R, X, ds, sk)
    clist = [(q[0], *cfg['cfix'][q[0]]) if q[0] in cfg.get('cfix', {}) else q for q in clist]
    if len(clist) != cfg['ncor']:
        warn.append(f"{len(clist)} curvas, circuits.json dice {cfg['ncor']}")
    J_cw = bool(np.sum(X[:, 0] * np.roll(X[:, 1], -1) - np.roll(X[:, 0], -1) * X[:, 1]) < 0)
    if J_cw != cfg['cw']:
        warn.append('sentido de giro distinto al de circuits.json')
    for cc in clist:
        num, sa, d = cc[:3]
        sg = 1 if d == 'L' else -1
        r = wrap(s - sa, Loff)
        win = np.where(np.abs(r) < cfg.get('cwin', 45 if cfg.get('corners') else 28))[0]
        i = win[np.argmax(sg * sk[win] - 1e-5 * np.abs(r[win]))]
        if sg * sk[i] < 1e-4:
            warn.append(f'curva {num}: sin curvatura {d} cerca de {sa}')
        th = max(.25 * abs(sk[i]), 1 / 1500)
        a = b = i
        while sg * sk[a % n] > th and i - a < 140: a -= 1
        while sg * sk[b % n] > th and b - i < 140: b += 1
        cor.append(dict(n=num, s=round(float(i * ds), 1), s0=round(float((a * ds) % Loff), 1), s1=round(float((b * ds) % Loff), 1), dir=d,
                        radius=round(float(min(1 / max(abs(sk[i]), 1e-4), 2000)), 1), **({'name': cfg['names'][str(num)]} if str(num) in cfg['names'] else {})))
    for a, b in zip(cor, cor[1:]):
        if wrap(b['s'] - a['s'], Loff) < 5:
            warn.append(f"curvas {a['n']} y {b['n']} casi en el mismo lugar o fuera de orden")
        if wrap(b['s0'] - a['s1'], Loff) < 0 and a['dir'] == b['dir']:
            i, j = int(a['s'] / ds), int(b['s'] / ds)
            m = i + int(np.argmin(np.abs(sk[i:j + 1]))) if j > i else i
            a['s1'] = b['s0'] = round(m * ds, 1)
    # zonas de modo recta
    acc = np.gradient(v, ds)
    lat = v ** 2 * np.abs(rk)
    flat = (lat < 11.0) & (v > 45) & (np.convolve(np.r_[acc[-4:], acc, acc[:4]], np.ones(9) / 9, 'valid') > -.02)
    zones = []
    st = np.where(flat & ~np.roll(flat, 1))[0]
    for a in st:
        b = a
        while flat[b % n] and b - a < n: b += 1
        dt = (t[b % n] - t[a]) % t[-1]
        if dt >= 3.0 and (b - a) * ds > 250:
            zones.append(dict(s0=round(a * ds, 1), s1=round((b * ds - 10) % Loff, 1)))
    if cfg.get('zones') is not None:  # [] = sin zonas (Mónaco 2026, decisión de la FIA)
        zones = [dict(s0=a, s1=b) for a, b in cfg['zones']]
    # boxes
    side = cfg['side']
    if has:
        o_ = {}
        for q_ in 'LR':
            o_[q_] = len(pit_from_ref(cfg, R, X, N, Loff, ds, w, 1 if q_ == 'L' else -1, 0)[0])
        auto = max(o_, key=o_.get)
        if o_[auto] >= 3 and auto != side:
            warn.append(f'boxes del lado {auto} según las paradas {o_} (config {side})')
            side = auto
    sg = 1 if side == 'L' else -1
    PIT = build_pit(cfg, R, X, N, Loff, ds, w, sg, y, ybase, s, warn, k)
    # escapatorias
    ro = runoff(cfg, X, N, w, v, cor, PIT, sg, s, ds, Loff, rk)
    kerbs = make_kerbs(cor, e, w, rk, s, ds, Loff)
    # grilla
    slot0 = (cfg.get('so', 0) - 8.0) % Loff
    if cfg.get('so', 0) - 8 < 0:
        slot0 = Loff + cfg.get('so', 0) - 8
    if has and R.o['grid']:
        g = R.o['grid']; rows = np.array([(a, b, x_, y_) for a, b, x_, y_, z_ in g['rows']])
        if len(rows):
            sp = []
            for d_ in np.unique(rows[:, 1]):
                rr = rows[(rows[:, 1] == d_) & (rows[:, 0] < g['t0'] - 1)]
                ps = g['pos'].get(int(d_)) or g['pos'].get(str(int(d_)))
                if len(rr) < 5 or not ps: continue
                q = R.to(rr[-8:, 2:4])
                if np.ptp(q, axis=0).max() > 3 or cKDTree(X).query(np.median(q, 0))[0] > 25: continue
                sp.append((ps, wrap(cKDTree(X).query(np.median(q, 0))[1] * ds, Loff)))
            if len(sp) > 8:
                sp = np.array(sorted(sp)); fit = np.median(sp[:, 1] + (sp[:, 0] - 1) * 8.0)
                info['grid_ref'] = float(fit); info['grid_n'] = len(sp)
                if abs(wrap(slot0 - 2.5 - fit, Loff)) > 60:
                    warn.append(f'grilla: pole medida en {fit:.0f}, config {wrap(slot0, Loff):.0f}; se usa config')
                elif abs(wrap(slot0 - 2.5 - fit, Loff)) > 14:
                    warn.append(f'grilla: pole medida en {fit:.0f}, config {wrap(slot0, Loff):.0f}; se usa la medida')
                    slot0 = (fit + 2.5) % Loff
                    cfg['so'] = round(wrap(slot0, Loff) + 8)
    i = int(np.argmax(v))
    lastc = cor[-1] if cor else dict(s0=Loff - 300, s1=Loff - 200)
    det = cfg.get('detect', wrap(lastc['s0'] - 60, Loff) % Loff)
    act = cfg.get('activate', (lastc['s1'] + 40) % Loff)
    slope = (np.roll(y, -1) - np.roll(y, 1)) / (2 * ds)
    r = lambda a, d: [round(float(x), d) + 0.0 for x in a]
    T0 = T[0]
    J = dict(id=cid, version=1, lengthM=Loff, ds=round(ds, 6), n=n, closed=True,
             x=r(X[:, 0], 2), y=r(y, 2), z=r(-X[:, 1], 2), wl=r(wl, 2), wr=r(wr, 2), bank=r(bank, 1), k=r(ks, 5), rl=r(e, 2), rk=r(rk, 5),
             sectors=[round(float(s1), 1), round(float(s2), 1)], speedTrap=round(float(cfg.get('trap', (i * ds))), 1),
             corners=cor, straightZones=zones, overtakeDetect=round(float(det), 1), overtakeActivate=round(float(act), 1),
             startOffset=cfg.get('so', 0), grid=dict(poleSide=cfg.get('pole', 'L' if (cor and cor[0]['dir'] == 'R') else 'R'), slot0=round(float(slot0), 1), spacing=8),
             pit=PIT, runoff=ro, kerbs=kerbs,
             start=dict(heading=round(math.atan2(-T0[1], T0[0]), 5)),
             bbox=[round(float(a), 1) for a in (X[:, 0].min(), (-X[:, 1]).min(), X[:, 0].max(), (-X[:, 1]).max())],
             minY=0.0, maxY=round(float(y.max()), 2),
             clockwise=bool(np.sum(X[:, 0] * np.roll(X[:, 1], -1) - np.roll(X[:, 0], -1) * X[:, 1]) < 0),
             geo=dict(lat0=round(pr.lat0, 7), lon0=round(pr.lon0, 7), scale=round(pr.k, 6), y0=round(ybase, 2)))
    if cfg.get('street'):
        J['street'] = True
    if cfg.get('tunnels'):
        J['tunnels'] = [dict(s0=a, s1=b) for a, b in cfg['tunnels']]
    os.makedirs(f'{OUT}/{cid}', exist_ok=True)
    txt = json.dumps(J, separators=(',', ':'), ensure_ascii=False).replace('.0,', ',').replace('.0]', ']')
    open(f'{OUT}/{cid}/track.json', 'w').write(txt)
    json.dump(dict(info={a: (float(b) if isinstance(b, (int, float, np.floating)) else b) for a, b in info.items()}, lap=float(t[-1]), warn=warn, bytes=len(txt)),
              open(f'{axis.CACHE}/{cid}-info.json', 'w'))
    if verbose:
        print(f"{cid}: L={L:.1f} n={n} ds={ds:.3f} esc={pr.k:.4f} dz={np.ptp(y):.1f} pend=[{slope.min()*100:.1f},{slope.max()*100:.1f}]% vuelta={t[-1]:.2f} vmin={v.min()*3.6:.0f} vmax={v.max()*3.6:.0f} "
              f"Rmin={1/abs(kk).max():.1f}/{1/abs(rk).max():.1f} S={s1:.0f}/{s2:.0f} pit={PIT['lengthM']} {PIT['entryS']}->{PIT['exitS']} zonas={[(z['s0'],z['s1']) for z in zones]} {len(txt)//1024}KB",
              {a: (round(b, 2) if isinstance(b, float) else b) for a, b in info.items()}, 'AVISOS' if warn else '', *warn, sep='\n   ' if warn else ' ', flush=True)
        print('    ' + ' '.join(f"{c['n']}:{c['s']:.0f}{c['dir']}r{c['radius']:.0f}v{v[int(c['s'] / ds) % n] * 3.6:.0f}" for c in cor), flush=True)
    preview(cid, J, X, N, T, w, e, v, t, off, s, R)
    return J


def mv_corners(cid, R, X, ds, sk):
    """Numeración oficial (MultiViewer) proyectada sobre el eje."""
    fn = f'{axis.CACHE}/mv/{cid}.json'
    if not os.path.exists(fn) or R is None:
        return []
    d = json.load(open(fn))
    tr = cKDTree(X)
    n = len(X)
    L = n * ds
    cs = [c for c in d['corners'] if not c.get('letter')]
    sc = [float(tr.query(R.to(np.array([[c['trackPosition']['x'] / 10, c['trackPosition']['y'] / 10]])))[1][0] * ds) for c in cs]
    # asignación ordenada (PD) de números a picos de curvatura
    pk = [i for i in range(n) if abs(sk[i]) > 1 / 1800 and abs(sk[i]) >= np.abs(np.take(sk, range(i - 3, i + 4), mode='wrap')).max()]
    pk = [i - n for i in pk if i * ds > L - 150] + pk + [i + n for i in pk if i * ds < 150]
    sc = [q - L if i == 0 and q > L * .9 else q for i, q in enumerate(sc)]
    INF = 1e9
    m, q = len(sc), len(pk)
    cost = lambda a, b: abs(sc[a] - pk[b] * ds) / 14 + 1.2 * max(0., math.log(1 / 90 / abs(sk[pk[b] % n])))
    D = np.full((m + 1, q + 1), INF); D[0, :] = 0
    B = np.zeros((m + 1, q + 1), int)
    for a in range(1, m + 1):
        for b in range(0, q + 1):
            op = [(D[a - 1, b] + 4.5, 2)]                 # curva sin pico propio
            if b:
                op += [(D[a - 1, b - 1] + cost(a - 1, b - 1), 1), (D[a, b - 1], 0)]
            D[a, b], B[a, b] = min(op)
    out, a, b = [], m, q
    used = set()
    while a > 0:
        o = B[a, b]
        if o == 0:
            b -= 1
            continue
        i = pk[b - 1] if o == 1 else int(round(sc[a - 1] / ds))
        if i % n in used:
            i = int(round(sc[a - 1] / ds))
        used.add(i % n)
        out.append((cs[a - 1]['number'], float((i * ds) % L), 'L' if sk[i % n] > 0 else 'R'))
        a -= 1
        b -= o == 1
    return out[::-1]


def build_pit(cfg, R, X, N, L, ds, w, sg, y, ybase, s, warn, k):
    n = len(X)
    tr = cKDTree(X)
    p = cfg.get('pit', {})
    box = []
    pts = None
    yy = None
    if R is not None and not p.get('path'):
        P2, bx = pit_from_ref(cfg, R, X, N, L, ds, w, sg, 0)
        if len(P2) >= 2:
            # curva media: ordenar por avance a lo largo de la parada más larga
            base = max(P2, key=lambda q: len(q[1]))
            line = geom_open(base[1], 2.0)
            for _ in range(3):
                tl = cKDTree(line); acc = np.zeros((len(line), 2)); cnt = np.zeros(len(line))
                for _, q, z, c in P2:
                    d, j = tl.query(q); m = d < 8
                    np.add.at(acc, j[m], q[m]); np.add.at(cnt, j[m], 1)
                ok = cnt > 0
                line = geom_open(np.vstack([line[:1], acc[ok] / cnt[ok][:, None], line[-1:]]), 2.0)
            pts = line
            zz = np.concatenate([z for _, _, z, _ in P2]); qq = np.vstack([q for _, q, _, _ in P2])
            box = [(tm, b) for tm, b in bx]
            zp = lambda a: np.array([np.median(zz[np.argsort(np.hypot(*(qq - u).T))[:6]]) for u in a]) - ybase
            # prolongar hasta el borde de pista en la entrada y la salida
            d, j = tr.query(pts)
            o = sg * ((pts - X[j]) * N[j]).sum(1)
            inn = o < w[j] / 2 - 1.0
            m_ = len(pts) // 2
            # sólo los tramos dentro de pista pegados a cada punta (en Las Vegas la calle roza la recta)
            out = np.where(~inn)[0]
            i0 = max(0, out[0] - 1) if len(out) and out[0] < m_ else 0
            i1 = min(len(pts) - 1, out[-1] + 1) if len(out) and out[-1] >= m_ else len(pts) - 1
            in0, in1 = bool(inn[i0]), bool(inn[i1])
            pts = pts[i0:i1 + 1]
            d, j = tr.query(pts[[0, -1]])
            sa, sb = wrap(j[0] * ds, L), wrap(j[1] * ds, L)
            la, lb = p.get('lead', (90, 90))
            la, lb = (0 if in0 else la), (0 if in1 else lb)
            o0 = ((pts[0] - X[j[0]]) @ N[j[0]]); o1 = ((pts[-1] - X[j[1]]) @ N[j[1]])
            def lead(sA, sB, oA, oB):
                m = max(3, int(abs(sB - sA) / 6)); u = np.linspace(0, 1, m, endpoint=False)
                q = u * u * (3 - 2 * u); S_ = sA + (sB - sA) * u; O_ = oA + (oB - oA) * q
                I = np.round((S_ % L) / ds).astype(int) % n
                return X[I] + N[I] * O_[:, None]
            e0, e1 = p.get('entry', sa - la), p.get('exit', sb + lb)
            hw = lambda q: w[int((q % L) / ds) % n] / 2 - 1.0
            A = lead(e0, sa, sg * hw(e0), o0) if e0 != sa else pts[:0]
            B = lead(e1, sb, sg * hw(e1), o1)[::-1] if e1 != sb else pts[:0]
            pts = np.vstack([A, pts, B])
            nA, nB = len(A), len(B)
    if pts is None:
        path = p.get('path')
        if not path:
            d0 = p.get('d', 18)
            e0, e1 = p.get('entry', -350), p.get('exit', 350)
            path = [(e0, 0), (e0 + 110, d0), (e1 - 130, d0), (e1, 0)]
        S_ = np.array([q[0] for q in path], float); O_ = np.array([q[1] for q in path], float)
        hw = w[int((S_[0] % L) / ds) % n] / 2 - 1.0
        O_ = np.maximum(O_, hw)
        u = np.arange(S_[0], S_[-1], 4.0); o = PchipInterpolator(S_, O_)(u) * sg
        I = np.round((u % L) / ds).astype(int) % n
        pts = X[I] + N[I] * o[:, None]
        zp = None
        e0, e1 = S_[0], S_[-1]
    pts = smooth_open(geom_open(pts, 1.0), 7)
    PL = geom_open(pts, 4.0)
    a = np.r_[0, np.cumsum(np.hypot(*np.diff(PL, axis=0).T))]
    d, j = tr.query(PL)
    yt = np.interp(j * ds, np.r_[s, L], np.r_[y, y[0]])
    if zp is not None:
        py = zp(PL)
        m = np.clip(np.minimum(a, a[-1] - a) / 60, 0, 1)
        py = yt * (1 - m) + py * m
    else:
        py = yt.copy()
    if p.get('dy'):
        us = [q[0] for q in p['dy']]; vs = [q[1] for q in p['dy']]
        py = py + PchipInterpolator(us, vs, extrapolate=False)(np.clip(a, us[0], us[-1]))
    py = smooth_open(py[:, None], 5)[:, 0]
    tl = cKDTree(PL)
    # puestos de boxes: 12, de entrada a salida, a partir de los reales
    if box and not p.get('box'):
        q = np.sort([a[tl.query(b)[1]] for _, b in box])
        gap = np.median(np.diff(q)) if len(q) > 3 else 22
        b0, b1 = q[0], q[-1]
        m = max(len(q), int(round((b1 - b0) / max(gap, 8))) + 1)
        gap = (b1 - b0) / max(1, m - 1)
        if m < 11:
            b0 -= gap * ((11 - m) // 2); b1 = b0 + gap * 10
        bs = np.linspace(b0, b1, 11)
    else:
        lim = p.get('box', (e0 + 180, e1 - 200))
        I = [int((v % L) / ds) % n for v in lim]
        b = [a[tl.query(X[i] + N[i] * sg * p.get('d', 18))[1]] for i in I]
        bs = np.linspace(b[0], b[1], 11)
    # 12.º puesto a continuación
    g = bs[1] - bs[0]
    bs = np.r_[bs, bs[-1] + g] if bs[-1] + g < a[-1] - 90 else np.r_[bs[0] - g, bs]
    # límite de velocidad: medido en carrera si hay datos
    l0, l1 = p.get('lim', (None, None))
    if l0 is None and R is not None and box:
        va, vb = [], []
        for t_, q, z, c in P2:
            u = a[tl.query(q)[1]]
            vv = np.gradient(u, t_)
            vv = np.convolve(vv, np.ones(5) / 5, 'same')
            top = np.median(vv[(vv > 12) & (vv < 26)]) if ((vv > 12) & (vv < 26)).any() else 22
            i = c
            while i > 2 and vv[i] < top * 1.13: i -= 1
            j_ = c
            while j_ < len(vv) - 3 and vv[j_] < top * 1.13: j_ += 1
            va.append(u[i + 1]); vb.append(u[j_ - 1])
        l0, l1 = float(np.median(va)), float(np.median(vb))
        l0 = min(l0, bs[0] - 25); l1 = max(l1, bs[-1] + 25)
    if l0 is None:
        l0, l1 = bs[0] - 70, bs[-1] + 60
    l0, l1 = max(l0, 15), min(l1, a[-1] - 25)
    r = lambda v, d: [round(float(q), d) + 0.0 for q in v]
    return dict(side='L' if sg > 0 else 'R', entryS=round(float(e0 % L), 1), exitS=round(float(e1 % L), 1), x=r(PL[:, 0], 2), y=r(py, 2), z=r(-PL[:, 1], 2),
                lengthM=round(float(a[-1]), 1), limitS0=round(float(l0), 1), limitS1=round(float(l1), 1), boxS=r(bs, 1),
                garageSide=cfg.get('garage', 'L' if sg > 0 else 'R'), width=p.get('w', 12))


def geom_open(P, d):
    a = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
    m = a > np.r_[-1, a[:-1]]
    P, a = P[m], a[m]
    t = np.linspace(0, a[-1], max(2, int(round(a[-1] / d)) + 1))
    return np.c_[np.interp(t, a, P[:, 0]), np.interp(t, a, P[:, 1])]


def smooth_open(P, sig):
    from scipy.ndimage import gaussian_filter1d
    Q = np.vstack([2 * P[0] - P[::-1][:-1], P, 2 * P[-1] - P[::-1][1:]])       # reflejo impar: conserva extremos
    m = len(P) - 1
    return gaussian_filter1d(Q, sig, axis=0)[m:m + len(P)]


TYPES = ('grass', 'gravel', 'asphalt', 'wall', 'sand', 'astro')


def runoff(cfg, X, N, w, v, cor, PIT, psg, s, ds, L, rk):
    n = len(X)
    ro = cfg.get('ro', {})
    base, outt = ro.get('base', 'grass'), ro.get('out', 'gravel')
    street = base == 'wall'
    dist = {q: np.full(n, float(ro.get('d', 1.2 if street else 13))) for q in 'lr'}
    typ = {q: np.full(n, TYPES.index(base)) for q in 'lr'}
    for c in cor:
        o = 'r' if c['dir'] == 'L' else 'l'
        cc = ro.get('c', {}).get(c['n'])
        i = int(c['s'] / ds)
        vin = v[(np.arange(i - int(170 / ds), i)) % n].max()
        vmin = v[(np.arange(i - 8, i + 8)) % n].min()
        if street and not cc:
            continue
        need = 10 + (vin ** 2 - (.35 * vin) ** 2) / (2 * 38)
        if vin - vmin < 6 and vmin > 70:
            need *= .5
        tp, D = (cc[0], cc[1]) if cc else (outt, float(np.clip(need, 18, ro.get('dmax', 60))))
        a = (c['s0'] - (70 if vin - vmin > 12 else 25)); b = c['s1'] + 35 + (vmin * .5)
        if (b - a) % L > 900:
            continue
        r = (s - a) % L; ln = (b - a) % L
        m = r < ln
        # rampa asimétrica: máximo cerca del ápice
        u = r / max(ln, 1)
        prof = np.clip(np.minimum(u / .28, (1 - u) / .35), 0, 1); prof = prof * prof * (3 - 2 * prof)
        dn = dist[o].copy(); val = dist[o] * (1 - prof) + D * prof
        dist[o] = np.where(m, np.maximum(dn, val), dn)
        core = m & (prof > .12)
        typ[o] = np.where(core, TYPES.index(tp), typ[o])
    for a, b, q, tp, D in ro.get('seg', []):          # tramos a mano
        m = (s - a) % L < (b - a) % L
        dist[q.lower()][m] = D; typ[q.lower()][m] = TYPES.index(tp)
    # no pisar otra parte de la pista ni la calle de boxes
    tr = cKDTree(X)
    pl = np.c_[PIT['x'], -np.array(PIT['z'])]
    tp_ = cKDTree(pl)
    pa = np.arange(len(pl)) * PIT['lengthM'] / max(1, len(pl) - 1)
    out = {}
    for q, sg in (('l', 1), ('r', -1)):
        d = geom.smooth(dist[q], 14 / ds)
        for i in range(n):
            lim = d[i]
            for g in np.arange(2, d[i] + 14, 2.0):
                p = X[i] + N[i] * sg * (w[i] / 2 + g)
                dd, jj = tr.query(p, k=1)
                far = min(abs(jj - i), n - abs(jj - i)) * ds
                if far > 40 + 2 * g and dd < g + w[jj] / 2 - 1:
                    lim = min(lim, max(1.0, g - 6 - max(0, w[jj] / 2 + 0 - dd)))
                    break
                if sg == psg:
                    e_, jp = tp_.query(p)
                    if e_ < 7.5 and 45 < pa[jp] < pa[-1] - 45:
                        lim = min(lim, max(1.0, g - 2.0))
                        break
            d[i] = lim
        from scipy.ndimage import minimum_filter1d
        d = np.minimum(geom.smooth(minimum_filter1d(d, 5, mode='wrap'), 2.0), d + 1.5)
        d = np.maximum(d, .8)
        t = typ[q]
        # tramos: cambia el tipo o la distancia más de 15 %
        seg = []
        a = 0
        for i in range(1, n + 1):
            if i == n or t[i] != t[a] or abs(d[i] - d[a]) > max(1.2, .15 * d[a]):
                seg.append(dict(s0=round(a * ds, 1), s1=round(min(i * ds, L), 1), type=TYPES[t[a]], dist=round(float(d[a:i].mean()), 1)))
                a = i
        out[q] = seg
        out['d' + q] = [round(float(z), 1) for z in d]
    return out


def make_kerbs(cor, e, w, rk, s, ds, L):
    n = len(e)
    m = {'L': np.zeros(n, bool), 'R': np.zeros(n, bool)}
    lim = w / 2
    for c in cor:
        i = int(c['s'] / ds)
        ins, out = (c['dir'], 'R' if c['dir'] == 'L' else 'L')
        if c['radius'] > 700:
            continue
        sg = 1 if ins == 'L' else -1
        half = int(np.clip(c['radius'] * .35, 10, 38) / ds)
        for q in range(-half, half + 1):
            m[ins][(i + q) % n] = True
        # salida: por donde la línea llega al borde de afuera
        j1 = int(c['s1'] / ds); span = int(110 / ds)
        for q in range(-int(10 / ds), span):
            j = (j1 + q) % n
            if -sg * e[j] > lim[j] - 2.1:
                m[out][j] = True
    ks = []
    for side in 'LR':
        a = m[side].copy()
        for g in range(1, 4):
            a |= np.roll(a, g) & np.roll(a, -g)
        st = np.where(a & ~np.roll(a, 1))[0]
        for q in st:
            b = q
            while a[b % n]: b += 1
            if (b - q) * ds > 12:
                ks.append(dict(s0=round(q * ds, 1), s1=round((b * ds) % L, 1), side=side))
    return sorted(ks, key=lambda k: k['s0'])


def preview(cid, J, X, N, T, w, e, v, t, off, s, R):
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    ds, L, n = J['ds'], J['lengthM'], J['n']
    W, H = np.ptp(X[:, 0]) + 260, np.ptp(X[:, 1]) + 260
    rot = H > W * 1.15
    G = (lambda p: np.c_[p[:, 1], -p[:, 0]]) if rot else (lambda p: p)
    if rot: W, H = H, W
    fig = plt.figure(figsize=(20, 20 * H / W * .97 + 5.2))
    gs = fig.add_gridspec(2, 1, height_ratios=[20 * H / W, 5], hspace=.06)
    a = fig.add_subplot(gs[0])
    cl = lambda p: np.vstack([p, p[:1]])
    ro = J['runoff']
    for q, sg in (('l', 1), ('r', -1)):
        d = np.array(ro['d' + q]); B = G(X + N * (sg * (w / 2 + d))[:, None]); a.plot(*cl(B).T, '-', c='#999', lw=.6)
        col = dict(grass='#7a4', gravel='#ca5', asphalt='#88a', wall='#333', sand='#ec9', astro='#3a7')
        for g in ro[q]:
            I = np.arange(int(g['s0'] / ds), max(int(g['s1'] / ds), int(g['s0'] / ds) + 1) + 1) % n
            E = G(X[I] + N[I] * (sg * (w[I] / 2 + 1))[:, None]); B = G(X[I] + N[I] * (sg * (w[I] / 2 + d[I]))[:, None])
            a.fill(*np.vstack([E, B[::-1]]).T, color=col[g['type']], alpha=.45, lw=0)
    a.fill(*np.vstack([cl(G(X + N * (w / 2)[:, None])), cl(G(X - N * (w / 2)[:, None]))[::-1]]).T, color='#555', lw=0)
    Q = G(X + N * e[:, None]); a.scatter(Q[:, 0], Q[:, 1], c=v * 3.6, cmap='turbo', s=3, zorder=3)
    for g in J['kerbs']:
        m = int(((g['s1'] - g['s0']) % L) / ds); I = (int(g['s0'] / ds) + np.arange(m + 1)) % n; sg = 1 if g['side'] == 'L' else -1
        a.plot(*G(X[I] + N[I] * (sg * w[I] / 2)[:, None]).T, 'r-', lw=2)
    p = J['pit']; pl = np.c_[p['x'], -np.array(p['z'])]; GP = G(pl); a.plot(*GP.T, 'm-', lw=1.6)
    pa = np.linspace(0, p['lengthM'], len(pl))
    for b in p['boxS']: a.plot(np.interp(b, pa, GP[:, 0]), np.interp(b, pa, GP[:, 1]), 'ks', ms=2.5)
    for b in (p['limitS0'], p['limitS1']): a.plot(np.interp(b, pa, GP[:, 0]), np.interp(b, pa, GP[:, 1]), 'g|', ms=11, mew=2)
    for c in J['corners']:
        i = int(c['s'] / ds); sg = -1 if c['dir'] == 'L' else 1
        q = G((X[i] + N[i] * sg * 34)[None])[0]; a.text(*q, str(c['n']), color='b', fontsize=13, weight='bold', ha='center', va='center')
    for z in J['straightZones']:
        m = int(((z['s1'] - z['s0']) % L) / ds); I = (int(z['s0'] / ds) + np.arange(m + 1)) % n; a.plot(*G(X[I] - N[I] * 16).T, 'c-', lw=2)
    for q_, c_, nm in ((0, 'k', 'META'), (J['grid']['slot0'], 'orange', 'pole'), (J['sectors'][0], 'r', 'S1'), (J['sectors'][1], 'r', 'S2'), (J['speedTrap'], 'purple', 'trap'),
                       (J['overtakeDetect'], 'teal', 'det'), (J['overtakeActivate'], 'teal', 'act')):
        i = int(q_ / ds) % n; E = G(np.array([X[i] + N[i] * 14, X[i] - N[i] * 14])); a.plot(*E.T, '-', c=c_, lw=2); a.text(*E[0], nm, color=c_, fontsize=9)
    a.annotate('', G(X[14:15])[0], G(X[1:2])[0], arrowprops=dict(arrowstyle='->', lw=2))
    a.set_aspect(1); a.grid(alpha=.3); a.set_title(f"{cid}  {J['lengthM']} m  dz {J['maxY']}  vuelta teórica {t[-1]:.1f}s" + ('  (rotado 90°)' if rot else ''))
    b = fig.add_subplot(gs[1]); b.plot(s, J['y'], 'k-'); b.set_ylabel('altura m'); b.grid(alpha=.3); b.set_xlim(0, L)
    b2 = b.twinx(); b2.plot(s, v * 3.6, 'r-', lw=.8); b2.plot(s, 100 + np.array(J['k']) * 1500, 'b-', lw=.5); b2.set_ylim(0, 360)
    for c in J['corners']: b.axvline(c['s'], c='b', lw=.3); b.text(c['s'], J['maxY'], str(c['n']), fontsize=8, color='b')
    os.makedirs(IMG, exist_ok=True)
    fig.savefig(f'{IMG}/t-{cid}.png', dpi=62, bbox_inches='tight'); plt.close(fig)


if __name__ == '__main__':
    import traceback
    for c in (sys.argv[1:] or [c for c in BAC if c in C]):
        try:
            build(c)
        except Exception:
            print(c, 'ERROR'); traceback.print_exc()
