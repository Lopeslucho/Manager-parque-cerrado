"""Datos por circuito que no salen de las fuentes: anchos, tipo de escapatoria, peraltes, etc.

Longitud, nombres de curvas y sentido vienen de src/core/data/json/circuits.json; la numeración y posición
de curvas, de MultiViewer (o `corners` acá si no hay). s en metros desde la línea de meta (cronometraje);
+ = izquierda de la marcha.
corners: (número, s aproximado del ápice, 'L'|'R'). w: ancho total por defecto; wseg: tramos (s0, s1, ancho).
so: metros de la meta a la línea de largada. banks: {curva: grados} (+ = inclina a la derecha).
ro: escapatorias. base/out = tipo por defecto en rectas / exterior de curvas; c = {curva: (tipo, distancia)}.
"""
import json, os
BAC = {
 'albert-park': 'au-1953', 'shanghai': 'cn-2004', 'suzuka': 'jp-1962', 'bahrain': 'bh-2002', 'jeddah': 'sa-2021', 'miami': 'us-2022',
 'montreal': 'ca-1978', 'monaco': 'mc-1929', 'barcelona': 'es-1991', 'red-bull-ring': 'at-1969', 'silverstone': 'gb-1948',
 'spa': 'be-1925', 'hungaroring': 'hu-1986', 'zandvoort': 'nl-1948', 'monza': 'it-1922', 'madring': 'es-2026', 'baku': 'az-2016',
 'singapore': 'sg-2008', 'cota': 'us-2012', 'mexico': 'mx-1962', 'interlagos': 'br-1940', 'las-vegas': 'us-2023', 'lusail': 'qa-2004',
 'yas-marina': 'ae-2009', 'portimao': 'pt-2008', 'istanbul': 'tr-2005', 'imola': 'it-1953', 'paul-ricard': 'fr-1969',
 'hockenheim': 'de-1932', 'nurburgring': 'de-1927', 'sepang': 'my-1999', 'buenos-aires': 'ar-1952', 'kyalami': 'za-1961',
 'estoril': 'pt-1972', 'mugello': 'it-1914', 'magny-cours': 'fr-1960', 'indianapolis': 'us-1909',
}
A, G, W, S = 'asphalt', 'gravel', 'wall', 'sand'
C = {
 'albert-park': dict(tum='Melbourne', w=13.5, wseg=[(-250, 250, 15)], so=0, side='R', street=True,
    ro=dict(base='grass', out=G, d=8, dmax=38, c={1: (G, 45), 3: (G, 50), 9: (G, 38), 11: (G, 40), 13: (G, 32)})),
 'shanghai': dict(tum='Shanghai', w=14, wseg=[(-300, 350, 15)], so=190, side='R', banks={13: 6},
    ro=dict(base='grass', out=G, d=15, dmax=70, c={1: (A, 40), 6: (A, 55), 8: (G, 45), 14: (A, 90), 16: (G, 45)})),
 'suzuka': dict(tum='Suzuka', w=11, wseg=[(-150, 500, 14)], so=300, side='R', cross=True,
    ro=dict(base='grass', out=G, d=11, dmax=48, c={1: (G, 60), 11: (G, 40), 13: (G, 50), 14: (G, 45), 15: (A, 45), 16: (A, 45)})),
 'bahrain': dict(tum='Sakhir', w=14, wseg=[(-300, 500, 15)], so=246, side='R',
    ro=dict(base=A, out=A, d=16, dmax=80)),
 'jeddah': dict(w=12, wseg=[(-250, 250, 14)], so=250, side='L', street=True, banks={13: -12},
    ro=dict(base=W, out=W, d=1.5, c={1: (A, 45), 4: (A, 14), 13: (A, 12), 16: (A, 25), 22: (A, 14), 27: (A, 40)})),
 'miami': dict(w=13, wseg=[(-250, 250, 14.5)], so=158, side='R', street=True,
    ro=dict(base=A, out=A, d=5, dmax=26, c={1: (A, 40), 11: (A, 45), 17: (A, 45)})),
 'montreal': dict(tum='Montreal', w=11.5, wseg=[(-250, 200, 13)], so=0, side='R', street=True,
    ro=dict(base='grass', out=W, d=5, dmax=20, c={1: (A, 22), 2: ('grass', 22), 8: (A, 18), 10: (G, 40), 13: (A, 45), 14: (W, 2.2)})),
 'monaco': dict(zones=[], w=10, wseg=[(3200, 3500, 11.5), (1230, 1250, 13)], so=0, side='R', street=True, mu=6e-7, rmin=4.5, garage='L', cfix={11: (2105, 'R')}, tunnels=[(1600, 1940)],
    ro=dict(base=W, out=W, d=1.0, c={1: (A, 28), 5: (A, 9), 10: (A, 38), 18: (A, 6)})),
 'barcelona': dict(tum='Catalunya', w=12, wseg=[(-300, 600, 14)], so=126, side='R',
    ro=dict(base='grass', out=G, d=14, dmax=65, c={1: (A, 55), 2: (A, 35), 10: (A, 55), 4: (G, 45)})),
 'red-bull-ring': dict(tum='Spielberg', w=12.5, wseg=[(-250, 300, 14)], so=126, side='R',
    ro=dict(base='grass', out=A, d=14, dmax=60, c={1: (A, 50), 3: (A, 65), 4: (A, 55), 6: (G, 45), 7: (G, 45), 9: (G, 38), 10: (G, 40)})),
 'silverstone': dict(tum='Silverstone', w=14, wseg=[(-300, 300, 15)], so=134, side='R',
    ro=dict(base='grass', out=A, d=16, dmax=75, c={9: (A, 70), 15: (A, 80), 16: (A, 40), 7: (G, 35), 1: (G, 45), 14: (A, 50), 18: (G, 45)})),
 'spa': dict(tum='Spa', w=11, wseg=[(6860, 7320, 14), (390, 900, 12)], so=124, side='R',
    ro=dict(base='grass', out=G, c={1: (A, 60), 3: (A, 45), 4: (G, 45), 5: (A, 55), 18: (A, 40)})),
 'hungaroring': dict(tum='Budapest', w=12, wseg=[(-300, 500, 14)], so=40, side='R',
    ro=dict(base='grass', out=G, d=13, dmax=48, c={1: (A, 55), 2: (A, 40), 3: (A, 25), 6: (A, 25), 14: (G, 40)})),
 'zandvoort': dict(tum='Zandvoort', w=10.5, wseg=[(-250, 300, 13)], so=61, side='R', banks={3: -15, 14: 17},
    ro=dict(base='grass', out=G, d=9, dmax=38, c={1: (G, 60), 3: (A, 10), 11: (G, 45), 13: (G, 22), 14: (A, 9)})),
 'monza': dict(tum='Monza', w=11, wseg=[(-200, 880, 14)], so=309, side='R', pit=dict(lead=(230, 70)),
    ro=dict(base='grass', out=G, c={1: (A, 70), 2: (A, 25), 4: (G, 50), 8: (G, 45), 11: (G, 65)})),
 'madring': dict(w=12.5, wseg=[(-250, 250, 14.5)], so=202, side='R', street=True, banks={12: 13.5},
    ro=dict(base=W, out=G, d=3, dmax=32, c={1: (A, 40), 5: (A, 40), 12: (A, 8), 17: (A, 30)}),
    corners=[(1, 450, 'L'), (2, 504, 'R'), (3, 580, 'R'), (4, 1450, 'R'), (5, 1530, 'L'), (6, 1566, 'R'), (7, 1913, 'R'), (8, 1971, 'L'),
             (9, 2075, 'R'), (10, 2250, 'R'), (11, 2358, 'L'), (12, 2700, 'R'), (13, 3308, 'L'), (14, 3488, 'R'), (15, 3699, 'L'), (16, 3942, 'L'),
             (17, 4001, 'R'), (18, 4239, 'L'), (19, 4428, 'R'), (20, 4784, 'L'), (21, 4941, 'R'), (22, 5243, 'R')], cwin=20),
 'baku': dict(w=12.5, wseg=[(-300, 300, 14), (2260, 2700, 8.5)], so=104, side='L', street=True,
    ro=dict(base=W, out=W, d=1.2, c={1: (A, 40), 2: (A, 25), 3: (A, 55), 4: (A, 22), 5: (A, 18), 7: (A, 35), 15: (A, 45), 16: (A, 18)})),
 'singapore': dict(rev=True, w=12, wseg=[(-250, 250, 14)], so=137, side='L', street=True,
    ro=dict(base=W, out=W, d=1.3, c={1: (A, 40), 5: (A, 12), 7: (A, 40), 8: (A, 14), 10: (A, 20), 14: (A, 30), 16: (A, 20)})),
 'cota': dict(tum='Austin', w=13.5, wseg=[(-250, 400, 15), (330, 480, 17)], so=323, side='L',
    ro=dict(base='grass', out=A, d=15, dmax=70, c={1: (A, 55), 11: (A, 55), 12: (A, 80), 19: (A, 40), 20: (A, 45), 3: (G, 45), 4: (G, 45), 5: (G, 45)})),
 'mexico': dict(tum='MexicoCity', w=12.5, wseg=[(-250, 900, 15)], so=230, side='R',
    ro=dict(base='grass', out=A, d=10, dmax=50, c={1: (A, 60), 2: ('grass', 40), 4: (A, 50), 12: (A, 40), 13: (A, 14), 14: (A, 12), 17: (W, 5)})),
 'interlagos': dict(tum='SaoPaulo', w=12.5, wseg=[(-300, 300, 14)], so=60, side='L',
    ro=dict(base='grass', out=A, d=11, dmax=45, c={1: (A, 45), 4: (A, 50), 6: (G, 40), 8: (G, 32), 12: (G, 30)})),
 'las-vegas': dict(w=13, wseg=[(-250, 250, 12.5), (2500, 4300, 14)], so=92, side='L', street=True,
    ro=dict(base=W, out=W, d=1.4, c={1: (A, 40), 5: (A, 40), 7: (A, 20), 12: (A, 30), 14: (A, 55)})),
 'lusail': dict(w=13, wseg=[(-300, 700, 15)], so=272, side='R',
    ro=dict(base=S, out=G, d=18, dmax=60, c={1: (A, 60), 6: (A, 45)})),
 'yas-marina': dict(tum='YasMarina', w=14, wseg=[(-250, 250, 15)], so=115, side='L', banks={9: -5},
    ro=dict(base=A, out=A, d=12, dmax=60)),
 'portimao': dict(w=14, so=272, side='R', ro=dict(base='grass', out=G, d=14, dmax=55, c={1: (A, 50), 5: (A, 50)})),
 'istanbul': dict(w=15, so=208, side='R', ro=dict(base='grass', out=A, d=15, dmax=65)),
 'imola': dict(w=11.5, wseg=[(-250, 350, 13)], so=218, side='R', ro=dict(base='grass', out=G, d=10, dmax=40)),
}
_J = {c['id']: c for c in json.load(open(os.path.join(os.path.dirname(__file__), '../../src/core/data/json/circuits.json')))}
for _k, _v in C.items():
    _v['b'] = BAC[_k]
    _v['L'] = _J[_k]['lengthM']
    _v['name'] = _J[_k]['name']
    _v['ncor'] = _J[_k]['corners']
    _v['names'] = _J[_k]['cornerNames']
    _v['cw'] = _J[_k]['clockwise']
