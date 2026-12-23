"""Métricas de carrera y clasificación por GP. Las usan build_strategy.py y build_calib2026.py."""
import collections
from load import *

# Carreras con paradas impuestas por reglamento: no sirven para la media "natural" de paradas ni para la primera parada.
FORCED = {(2023, 'qatar'): 'stint máximo de 18 vueltas', (2025, 'qatar'): 'stint máximo de 25 vueltas',
          (2025, 'monaco'): 'dos paradas obligatorias'}
# Carreras cortadas antes del 50 % o corridas en trazado alternativo: fuera de todo.
SKIP = {(2021, 'belgium'): '3 vueltas detrás del auto de seguridad', (2020, 'sakhir'): 'trazado externo de Bahréin'}
# En Austria 2020 la fuente trae la columna de neumáticos adelantada dos vueltas.
TYRE_SHIFT = {(2020, 'austria'): 2}
WETC = ('INTERMEDIATE', 'WET')

def wet_share(t):
    n = w = 0
    for d in t.values():
        for c in d.get('compound', []):
            n += 1; w += c in WETC
    return w / n if n else 0.0

def cond(share):  # seca < 2 % de vueltas con intermedios/lluvia; mixta; mojada > 50 %
    return 'dry' if share < 0.02 else 'mixed' if share <= 0.5 else 'wet'

def spans(laps):
    """vueltas sueltas -> cantidad de períodos contiguos"""
    s = sorted(laps); return sum(1 for i, l in enumerate(s) if i == 0 or l != s[i - 1] + 1)

def grid_rank(results):
    """posición de largada 1..n (los que salen del pit lane, al final)"""
    starters = [x for x in results if x['position'] not in ('DNS', 'DNQ', 'DNPQ', 'DNP', 'EX')]
    def key(x):
        g = x['gridPosition']; return int(g) if g and g.isdigit() else 99
    order = sorted(starters, key=key)
    return {x['driverId']: i + 1 for i, x in enumerate(order)}

def passthrough(t, did, lap, shift=0):
    """True si después de pasar por boxes el neumático siguió siendo el mismo (penalización o fila detrás del SC)."""
    d = (t or {}).get(did)
    if not d or 'life' not in d: return False
    L = {int(l) + shift: (a, c) for l, a, c in zip(d['lap'], d['life'], d['compound']) if l is not None}
    for l in range(lap, lap + 3):  # tolera que la fuente marque el cambio una o dos vueltas tarde
        a, b = L.get(l), L.get(l + 1)
        if not a or not b or None in a or None in b: return False  # dato incompleto: se toma como parada
        if b[0] != a[0] + 1 or b[1] != a[1]: return False
    return True

def tyres_ok(t, pits):
    """La columna de neumáticos sirve si la mayoría de las paradas registradas coincide con un juego nuevo (±2 vueltas)."""
    hit = n = 0
    for did, d in (t or {}).items():
        if 'life' not in d: return False
        L = {int(l): a for l, a in zip(d['lap'], d['life']) if l is not None}
        res = {l - 1 for l in L if L[l] is not None and (L.get(l - 1) is None or L[l] <= L[l - 1]) and l > 1}
        for r in res:
            n += 1; hit += any(p[0] == did and abs(p[1] - r) <= 1 for p in pits)
    return n > 0 and hit / n >= 0.6

def analyse(race, t):
    """Resumen de una carrera. t = vueltas de TracingInsights (o None)."""
    R = race['race-results']; laps = int(race['laps'])
    sched = int(race.get('scheduledLaps') or laps)
    o = {'year': race['year'], 'gp': race['grandPrixId'], 'laps': laps, 'sched': sched}
    o['cond'] = cond(wet_share(t)) if t else None
    o['wetShare'] = wet_share(t) if t else None
    starters = [x for x in R if x['position'] not in ('DNS', 'DNQ', 'DNPQ', 'DNP', 'EX')]
    o['starters'] = len(starters)
    out = [x for x in starters if x['position'] in ('DNF', 'NC') or (x['position'].isdigit() and x['reasonRetired'])]
    o['out'] = [{'d': x['driverId'], 't': x['constructorId'], 'lap': int(x['laps'] or 0) + 1, 'why': x['reasonRetired'],
                 'type': cause_type(x['reasonRetired'])} for x in out]
    o['dnfLap1'] = sum(1 for x in o['out'] if x['lap'] <= 1)
    # bandera verde / SC / VSC / roja por vuelta, según el estado de pista que trae cada vuelta
    status = collections.defaultdict(set); have = False
    if t:
        pos = {}
        for did, d in t.items():
            if 'status' not in d: continue
            have = True
            for l, s, p in zip(d['lap'], d['status'], d['pos']):
                if l is None: continue
                l = int(l)
                if s: pos.setdefault(l, []).append((p if p is not None else 99, str(s)))
        for l, v in pos.items():
            v.sort(); status[l] = set(v[0][1])  # estado que vio el líder en esa vuelta
        allst = collections.defaultdict(set)
        for l, v in pos.items():
            for _, s in v: allst[l] |= set(s)
    o['hasStatus'] = have
    red = {l for l, s in (allst.items() if have else []) if '5' in s}
    pits = [(p['driverId'], int(p['lap']), secs(p['time'])) for p in race['pit-stops']]
    big = [p for p in pits if p[2] and p[2] > 60]
    # roja: por estado de pista, o por paradas larguísimas simultáneas
    o['red'] = bool(red) or len(big) >= 8
    if have:
        sc = {l for l, s in status.items() if '4' in s}; vsc = {l for l, s in status.items() if '6' in s}
        o.update(sc=len(sc), scN=spans(sc), vsc=len(vsc), vscN=spans(vsc))
    real = [p for p in pits if not (p[2] and p[2] > 60 and o['red'])]  # cambios bajo roja no son paradas
    n0 = len(real)
    shift = TYRE_SHIFT.get((o['year'], o['gp']), 0); trust = bool(shift) or tyres_ok(t, pits); o['tyresOk'] = trust
    real = [p for p in real if not (trust and passthrough(t, p[0], p[1], shift))]         # ni cruzar la calle de boxes detrás del SC
    o['passThrough'] = n0 - len(real)
    o['pitT'] = [p[2] for p in real if p[2] and 12 <= p[2] <= 45]
    fin = [x for x in starters if (x['position'].isdigit() or x['position'] == 'DSQ') and int(x['laps'] or 0) >= 0.9 * laps]
    fin = [x for x in fin if not x['reasonRetired'] or x['position'] == 'DSQ']
    cnt = collections.Counter(d for d, _, _ in real)
    o['stops'] = {x['driverId']: cnt.get(x['driverId'], 0) for x in fin}
    byd = collections.defaultdict(list)
    for d, l, _ in real: byd[d].append(l)
    o['firstStop'] = [(min(v), len(v)) for d, v in ((x['driverId'], [l for l in byd[x['driverId']] if l > 3]) for x in fin) if v]
    if have:
        o['stopsUnderSC'] = sum(1 for _, l, _ in real if allst[l] & {'4', '6'})
        o['stopsN'] = len(real)
    # posiciones
    g = grid_rank(R)
    o['gridFin'] = [(x['driverId'], x['constructorId'], g.get(x['driverId']), x['position'],
                     int(x['laps'] or 0)) for x in starters]
    cls = [x for x in fin if x['position'].isdigit()]
    ch = [abs(g[x['driverId']] - int(x['position'])) for x in cls]
    order = sorted(cls, key=lambda x: g[x['driverId']])
    netg = {x['driverId']: i + 1 for i, x in enumerate(order)}
    net = [abs(netg[x['driverId']] - (i + 1)) for i, x in enumerate(sorted(cls, key=lambda x: int(x['position'])))]
    o['absChange'] = mean(ch); o['absChangeNet'] = mean(net)
    win = next(x for x in R if x['position'] == '1')
    o['winGrid'] = g[win['driverId']]; o['winner'] = win
    if t and have: laps_metrics(o, t, byd, allst)
    return o

def laps_metrics(o, t, stops, allst):
    """Adelantamientos en pista, pérdida por parada y largo de stint a partir de las vueltas."""
    P = {}  # did -> {vuelta: (tiempo, pos, pit?, compuesto)}
    for did, d in t.items():
        if 'pos' not in d or 'pin' not in d: continue
        P[did] = {int(l): (tm, p, bool(pi or po), c, s) for l, tm, p, pi, po, c, s in
                  zip(d['lap'], d['time'], d['pos'], d['pin'], d['pout'], d['compound'], d['status']) if l is not None}
    med_of = {k: med([v[0] for v in L.values() if v[0] and not v[2]]) for k, L in P.items()}
    last = max((max(L) for L in P.values() if L), default=0)
    green = lambda l: not (allst[l] & {'4', '5', '6', '7'})
    ov = 0; gl = 0
    for l in range(2, last + 1):
        if not (green(l) and green(l - 1)): continue
        gl += 1
        cars = [(k, L[l - 1][1], L[l][1]) for k, L in P.items() if l in L and l - 1 in L
                and L[l][1] is not None and L[l - 1][1] is not None and not L[l][2] and not L[l - 1][2]
                and L[l][0] and med_of[k] and L[l][0] < 1.12 * med_of[k]]
        for i in range(len(cars)):
            for j in range(i + 1, len(cars)):
                if (cars[i][1] - cars[j][1]) * (cars[i][2] - cars[j][2]) < 0: ov += 1
    o['overtakes'] = ov; o['greenLaps'] = gl
    lead = [next((k for k, L in P.items() if l in L and L[l][1] == 1), None) for l in range(1, last + 1)]
    lead = [x for x in lead if x]
    o['leadChanges'] = sum(1 for a, b in zip(lead, lead[1:]) if a != b); o['leaders'] = len(set(lead))
    loss = []; stints = collections.defaultdict(list)
    for k, L in P.items():
        for l in L:
            if l in stops.get(k, []) and l + 1 in L and L[l][0] and L[l + 1][0] and all(green(x) for x in (l, l + 1)):
                a = [L[x][0] for x in (l - 1, l - 2, l - 3) if x in L and x > 1 and not L[x][2] and green(x) and L[x][0]]
                b = [L[x][0] for x in (l + 2, l + 3, l + 4) if x in L and not L[x][2] and green(x) and L[x][0]]
                if len(a) >= 2 and len(b) >= 2 and L[l][3] not in WETC and L[l + 1][3] not in WETC:
                    v = L[l][0] + L[l + 1][0] - med(a) - med(b)
                    if 8 < v < 45: loss.append(v)
        prev = 0
        for l in sorted(stops.get(k, [])):  # stints cerrados con una parada en verde
            comp = L[l - 1][3] if l - 1 in L else None
            if l - prev >= 5 and green(l) and comp in ('SOFT', 'MEDIUM', 'HARD'): stints[comp].append(l - prev)
            prev = l
    o['pitLoss'] = loss; o['stintsC'] = stints

SEG = ('q1', 'q2', 'q3')
def quali(race, tq):
    """Déficits de clasificación en %, contra la pole (vsPole) y contra el mejor de la misma tanda (seg)."""
    Q = [{'d': x['driverId'], 't': x['constructorId'], 'p': int(x['position']) if x['position'].isdigit() else None,
          **{s: secs(x[s]) for s in SEG}} for x in race['qualifying-results']]
    o = {'cond': cond(wet_share(tq)) if tq else None}
    p1 = next((x for x in Q if x['p'] == 1), None)
    if not p1: return None
    pole = p1['q3'] or p1['q2'] or p1['q1']
    best = {s: min((x[s] for x in Q if x[s]), default=None) for s in SEG}
    rows = []
    for x in Q:
        segs = [s for s in SEG if x[s]]
        if not segs: rows.append({'d': x['d'], 't': x['t'], 'p': x['p'], 'gap': None, 'seg': None, 'best': None}); continue
        lastseg = segs[-1]; b = min(x[s] for s in segs)
        rows.append({'d': x['d'], 't': x['t'], 'p': x['p'], 'best': b,
                     'gap': (x[lastseg] / pole - 1) * 100,             # tiempo que lo clasifica vs. pole
                     'gapBest': (b / pole - 1) * 100,                  # su mejor vuelta de toda la qualy vs. pole
                     'seg': (x[lastseg] / best[lastseg] - 1) * 100})   # vs. el mejor de esa misma tanda
    o.update(pole=pole, poleDriver=p1['d'], poleTeam=p1['t'], rows=rows, evo=(best['q1'] / pole - 1) * 100 if best['q1'] else None)
    return o
