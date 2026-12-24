"""Empaquetado de cartas en un atlas cuadrado (MaxRects) y armado de UV0/UV1."""
import numpy as np
from f1geom import chart_boxes

def maxrects(sizes, W, H):
    """sizes: lista (w,h) en px. Devuelve [(x,y,rot)] o None"""
    free = [(0, 0, W, H)]; out = [None] * len(sizes)
    for i in sorted(range(len(sizes)), key=lambda i: (-max(sizes[i]), -min(sizes[i]))):
        best = None
        for (fx, fy, fw, fh) in free:
            for rot in (0, 1):
                w, h = sizes[i] if not rot else sizes[i][::-1]
                if w <= fw and h <= fh:
                    sc = (min(fw - w, fh - h), max(fw - w, fh - h), rot)
                    if best is None or sc < best[0]: best = (sc, fx, fy, w, h, rot)
        if best is None: return None
        _, x, y, w, h, rot = best; out[i] = (x, y, rot)
        nf = []
        for (fx, fy, fw, fh) in free:
            if x >= fx + fw or x + w <= fx or y >= fy + fh or y + h <= fy: nf.append((fx, fy, fw, fh)); continue
            if x > fx: nf.append((fx, fy, x - fx, fh))
            if x + w < fx + fw: nf.append((x + w, fy, fx + fw - x - w, fh))
            if y > fy: nf.append((fx, fy, fw, y - fy))
            if y + h < fy + fh: nf.append((fx, y + h, fw, fy + fh - y - h))
        free = [a for k, a in enumerate(nf) if not any(j != k and a[0] >= b[0] and a[1] >= b[1] and a[0] + a[2] <= b[0] + b[2] and a[1] + a[3] <= b[1] + b[3] and (a != b or j < k) for j, b in enumerate(nf))]
    return out

def pack(parts, size, weight, kc='chart', cc='C', pad=6):
    """devuelve carta -> dict(px/m, x, y, rot, box) con la mayor escala que entra"""
    bx = chart_boxes(parts, kc, cc); names = sorted(bx)
    def sizes(s):
        return [(int(np.ceil((bx[n][2] - bx[n][0]) * s * weight(n))) + 2 * pad, int(np.ceil((bx[n][3] - bx[n][1]) * s * weight(n))) + 2 * pad) for n in names]
    lo, hi, best = 10., 3000., None
    for _ in range(18):
        mid = (lo + hi) / 2
        area = sum(a * b for a, b in sizes(mid))
        r = maxrects(sizes(mid), size, size) if area < size * size else None
        if r: lo = mid; best = (mid, r)
        else: hi = mid
    s, r = best
    return {n: dict(k=s * weight(n), x=p[0] + pad, y=p[1] + pad, rot=p[2], box=[float(v) for v in bx[n]]) for n, p in zip(names, r)}, s

def to_px(lay, C):
    """coordenadas de carta (m) -> pixeles del atlas, y hacia arriba"""
    b = lay['box']; k = lay['k']
    a = (C[:, 0] - b[0]) * k; v = (C[:, 1] - b[1]) * k
    if lay['rot']:   # giro de 90 grados antihorario: (a,v) -> (H - v, a)
        a, v = (b[3] - b[1]) * k - v, a
    return np.stack([a + lay['x'], v + lay['y']], 1)

LIV = 2048; AOS = 2048
def w0(n):
    if n.startswith(('nariz', 'cubierta', 'ponton', 'borde')): return 1.0
    if n.startswith('espejo_soporte'): return .5
    if n.startswith('espejo'): return 1.1
    if n.startswith(('fw_deriva', 'tabla')): return .9 if n.endswith('_a') == ('_L' in n) else .55
    if n.startswith('rw_deriva'): return .9 if n.endswith('_a') == ('_L' in n) else .6
    if n.startswith(('fw_', 'rw_')): return .72
    return .7
def w1(n):
    if n.startswith(('goma', 'banda', 'llanta', 'disco', 'tambor')): return .22
    if n.startswith(('piso_b', 'bib_b', 'patin')): return .25
    if n.startswith(('nariz', 'cubierta', 'ponton', 'borde')): return .85
    if n.startswith(('casco', 'visera', 'torso', 'brazo', 'volante', 'interior', 'apoya')): return .8
    if n.startswith('braz'): return .45
    return .5
def atlas(parts0):
    liv = [p for p in parts0 if p['mat'] == 'livery']
    A0, s0 = pack(liv, LIV, w0)
    A1, s1 = pack(parts0, AOS, w1, 'chart1', 'C1', pad=4)
    return A0, A1, s0, s1

TILE = 4.0   # metros por unidad de UV0 en los materiales con trama
def assign(parts, A0, A1):
    for p in parts:
        p['uv1'] = np.clip(to_px(A1[p['chart1']], p['C1']), 0, AOS) / AOS
        if p['mat'] == 'livery': p['uv0'] = np.clip(to_px(A0[p['chart']], p['C']), 0, LIV) / LIV
        else:
            c = p['C'] / TILE; p['uv0'] = np.clip(c - c.min(0), 0, 1)
    return parts
