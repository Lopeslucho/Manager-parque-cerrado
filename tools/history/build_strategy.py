"""Genera strategyStats.json (calibración del motor con 2019-2025). Uso: python3 -I build_strategy.py <carpeta de trabajo>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from strategy_lib import *

work = sys.argv[1]; db = load(work)
FIRST, LAST = 2019, 2025
A = []
for r in db['races']:
    if FIRST <= r['year'] <= LAST and (r['year'], r['grandPrixId']) not in SKIP:
        a = analyse(r, load_ti(work, r, 'Race', db['drivers'])); a['circuit'] = CIRCUIT_OF.get(r['circuitId']); a['race'] = r
        A.append(a)

def flat(rs, k): return [v for a in rs for v in a.get(k) or []]
def share(n, d, k=1): return rnd(100 * n / d, k) if d else None

def pole_block(rs):
    n = len(rs)
    return {'n': n, 'wins': sum(a['winGrid'] == 1 for a in rs), 'pct': share(sum(a['winGrid'] == 1 for a in rs), n),
            'frontRowPct': share(sum(a['winGrid'] <= 2 for a in rs), n), 'avgWinnerGrid': rnd(mean([a['winGrid'] for a in rs]), 1)}

def old_races(cid, y0):  # sólo con f1db, para tasa de pole de largo plazo
    out = []
    for r in db['races']:
        if r['year'] < y0 or r['year'] > LAST or CIRCUIT_OF.get(r['circuitId']) != cid or (r['year'], r['grandPrixId']) in SKIP: continue
        if not any(x['position'] == '1' for x in r['race-results']): continue
        out.append(analyse(r, None))
    return out

def block(rs, extra=True):
    dry = [a for a in rs if a['cond'] == 'dry']
    clean = [a for a in dry if not a['red'] and (a['year'], a['gp']) not in FORCED]  # secas, sin roja y sin paradas impuestas
    st = [a for a in clean if a['stops']]
    cars = [s for a in st for s in a['stops'].values()]
    fs = [(l, l / a['laps'], n) for a in st for l, n in a['firstStop']]
    lap = [a for a in dry if 'overtakes' in a and a['greenLaps'] > 0]
    status = [a for a in rs if a['hasStatus']]
    start = sum(a['starters'] for a in rs); outs = [o for a in rs for o in a['out']]
    pit = flat(rs, 'pitT'); loss = flat(dry, 'pitLoss')
    o = {'n': len(rs), 'nDry': len(dry), 'nClean': len(clean)}
    o['stops'] = {'avg': rnd(mean([mean(a['stops'].values()) for a in st]), 2),
                  'dist': [share(sum(c == k for c in cars), len(cars)) if k < 4 else share(sum(c >= 4 for c in cars), len(cars)) for k in range(5)]} if cars else None
    o['firstStop'] = {'lap': rnd(med([f[0] for f in fs]), 1), 'p25': rnd(pct([f[0] for f in fs], .25), 1), 'p75': rnd(pct([f[0] for f in fs], .75), 1),
                      'frac': rnd(med([f[1] for f in fs]), 3),
                      'oneStop': rnd(med([f[1] for f in fs if f[2] == 1]), 3), 'twoStop': rnd(med([f[1] for f in fs if f[2] == 2]), 3)} if fs else None
    o['pitLane'] = {'med': rnd(med(pit), 1), 'mean': rnd(mean(pit), 1), 'p10': rnd(pct(pit, .1), 1), 'p90': rnd(pct(pit, .9), 1), 'n': len(pit)} if pit else None
    o['pitLoss'] = {'med': rnd(med(loss), 1), 'p25': rnd(pct(loss, .25), 1), 'p75': rnd(pct(loss, .75), 1), 'n': len(loss)} if len(loss) >= 5 else None
    acc = sum(x['type'] == 'accidente' for x in outs); mec = sum(x['type'] == 'mecanica' for x in outs)
    o['dnf'] = {'pct': share(len(outs), start), 'perRace': rnd(len(outs) / len(rs), 2), 'accPct': share(acc, start), 'mechPct': share(mec, start),
                'lap1Pct': share(sum(a['dnfLap1'] for a in rs), start)}
    o['posChange'] = {'raw': rnd(mean([a['absChange'] for a in dry]), 2), 'net': rnd(mean([a['absChangeNet'] for a in dry]), 2)} if dry else None
    o['overtakes'] = {'perRace': rnd(mean([a['overtakes'] * a['laps'] / a['greenLaps'] for a in lap]), 1), 'per100Laps': rnd(mean([100 * a['overtakes'] / a['greenLaps'] for a in lap]), 1),
                      'leadChanges': rnd(mean([a['leadChanges'] for a in lap]), 1), 'n': len(lap)} if lap else None
    o['neutral'] = {'n': len(status), 'scPct': share(sum(a['sc'] > 0 for a in status), len(status)), 'vscPct': share(sum(a['vsc'] > 0 for a in status), len(status)),
                    'redPct': share(sum(a['red'] for a in status), len(status)), 'scLaps': rnd(mean([a['sc'] for a in status if a['sc']]), 1),
                    'scPerRace': rnd(mean([a['scN'] for a in status]), 2)} if status else None
    o['p1'] = pole_block(rs)
    sts = collections.defaultdict(list)
    for a in dry:
        for c, v in a.get('stintsC', {}).items(): sts[c[0]] += v
    o['stint'] = {c: [rnd(med(sts[c]), 0), rnd(pct(sts[c], .9), 0), len(sts[c])] for c in 'SMH' if len(sts[c]) >= 5} or None
    return o

circuits, missing = {}, []
for cid in CIRCUITS:
    rs = [a for a in A if a['circuit'] == cid]
    old = old_races(cid, 2000)
    if rs:
        b = block(rs)
        b['races'] = [{'y': a['year'], **({'gp': a['gp']} if sum(x['year'] == a['year'] for x in rs) > 1 else {}), 'c': a['cond'],
                       **({'red': 1} if a['red'] else {}), **({'forced': 1} if (a['year'], a['gp']) in FORCED else {}),
                       'stops': rnd(mean(a['stops'].values()), 2), 'pit': rnd(med(a['pitT']), 1), 'dnf': len(a['out']), 'win': a['winGrid']} for a in rs]
        b['p1Since2000'] = {k: v for k, v in pole_block(old).items() if k in ('n', 'wins', 'pct')}
        circuits[cid] = b
    else:
        missing.append(cid)
        if old:
            circuits[cid] = {'n': 0, 'legacy': {'years': [old[0]['year'], old[-1]['year']], 'n': len(old), 'p1': pole_block(old),
                             'posChange': {'raw': rnd(mean([a['absChange'] for a in old]), 2), 'net': rnd(mean([a['absChangeNet'] for a in old]), 2)}}}
        new = [r for r in db['races'] if r['year'] == LAST + 1 and CIRCUIT_OF.get(r['circuitId']) == cid]
        if new:  # estrenos y regresos de 2026: única referencia de carrera que hay
            circuits.setdefault(cid, {'n': 0})['y2026'] = block([analyse(r, load_ti(work, r, 'Race', db['drivers'])) for r in new])

# ---- clasificación 2022-2025
qual = {}
for yr in range(2022, 2026):
    G = collections.defaultdict(list); SG = collections.defaultdict(list); tm = []; evo = []; races = 0; F = collections.defaultdict(list); poleM = []
    for r in db['races']:
        if r['year'] != yr: continue
        q = quali(r, load_ti(work, r, 'Qualifying', db['drivers']))
        if not q or q['cond'] != 'dry': continue
        races += 1; evo.append(q['evo'])
        ok = [x for x in q['rows'] if x['p'] and x['gap'] is not None]
        for x in ok:  # sin vuelta representativa (accidente, vuelta borrada): fuera
            if x['gap'] < 8: G[x['p']].append(x['gap'])
            if x['seg'] < 8: SG[x['p']].append(x['seg'])
        srt = sorted(x['gap'] for x in ok if x['gap'] < 8)
        for i, g in enumerate(srt): F[i + 1].append(g)
        by = collections.defaultdict(list)
        for x in r['qualifying-results']:
            by[x['constructorId']].append({s: secs(x[s]) for s in SEG})
        for v in by.values():
            if len(v) == 2:
                com = [s for s in SEG if v[0][s] and v[1][s]]
                if com:
                    d = abs(v[0][com[-1]] / v[1][com[-1]] - 1) * 100
                    if d < 5: tm.append(d)
    pk = lambda D, p: {'med': rnd(med(D[p]), 2), 'p25': rnd(pct(D[p], .25), 2), 'p75': rnd(pct(D[p], .75), 2)}
    qual[yr] = {'races': races, 'vsPole': {f'P{p}': pk(G, p) for p in (5, 10, 15, 20)}, 'sameSegment': {f'P{p}': pk(SG, p) for p in (5, 10, 15, 20)},
                'curve': [rnd(med(G[p]), 2) for p in range(1, 21)], 'q1VsPole': rnd(med(evo), 2),
                'teammate': {'med': rnd(med(tm), 2), 'p75': rnd(pct(tm, .75), 2)}}

glob = {'all': block(A), 'bySeason': {}}
for yr in range(FIRST, LAST + 1):
    b = block([a for a in A if a['year'] == yr])
    glob['bySeason'][yr] = {k: b[k] for k in ('n', 'nDry', 'nClean', 'stops', 'firstStop', 'dnf', 'posChange', 'overtakes', 'neutral', 'p1')}
wet = [a for a in A if a['cond'] == 'wet']; mix = [a for a in A if a['cond'] == 'mixed']
so = lambda rs: {'n': len(rs), 'dnfPct': share(sum(len(a['out']) for a in rs), sum(a['starters'] for a in rs)), 'stopsAvg': rnd(mean([mean(a['stops'].values()) for a in rs]), 2),
                 'posChangeNet': rnd(mean([a['absChangeNet'] for a in rs]), 2)}
glob['byWeather'] = {'dry': so([a for a in A if a['cond'] == 'dry']), 'mixed': so(mix), 'wet': so(wet)}
causes = collections.Counter(o['why'] for a in A for o in a['out'])
glob['dnfCauses'] = causes.most_common(20)
# probabilidad de ganar según posición de largada
gw = collections.Counter(a['winGrid'] for a in A)
glob['winByGrid'] = {str(k): share(gw[k], len(A)) for k in sorted(gw)}

meta = {
    'source': f'f1db {F1DB_TAG} (CC BY 4.0) + vueltas de TracingInsights (MIT / Apache-2.0)', 'range': [FIRST, LAST],
    'units': 'tiempos en s; pct 0-100; frac 0-1 de la distancia de carrera',
    'method': {
        'cond': 'seca <2 % de las vueltas del pelotón con intermedios/lluvia; mixta 2-50 %; mojada >50 %',
        'excluded': {f'{y}-{g}': w for (y, g), w in SKIP.items()}, 'forced': {f'{y}-{g}': w for (y, g), w in FORCED.items()},
        'stops': 'cambios de neumáticos por auto que vio la bandera, en carreras nClean (secas, sin bandera roja, sin paradas impuestas). No cuentan pases por la calle de boxes sin cambio ni cambios con roja. dist = % de autos con 0,1,2,3,4+',
        'firstStop': 'primera parada después de la vuelta 3, mismas carreras; frac = fracción de la distancia; oneStop/twoStop según paradas totales del auto',
        'pitLane': 'tiempo total entre la entrada y la salida de la calle de boxes (12-45 s), todas las carreras',
        'pitLoss': 'vuelta de entrada + de salida menos el ritmo del propio auto antes y después, sólo con pista verde; es lo que se pierde de verdad por parar',
        'dnf': '% de autos que largaron y no vieron la bandera (incluye clasificados por 90 %); accPct contacto/accidente/pinchazo, mechPct falla; lap1Pct abandonos en la vuelta 1',
        'posChange': 'media de |largada - llegada| entre los que terminan; net recalcula la largada sólo entre los que terminan y saca el efecto de los abandonos; carreras secas',
        'overtakes': 'pares de autos que cambian de orden entre dos cruces de meta con pista verde, sin paradas ni autos lentos; perRace escalado a la distancia completa. Cuenta neto por vuelta: subestima los pases que se devuelven en la misma vuelta',
        'neutral': 'carreras con SC / VSC / roja según el estado de pista de cada vuelta; 6 carreras de 2019 no traen ese dato',
        'p1': 'victorias del que largó primero (no del que hizo la pole si tuvo sanción)',
        'stint': '[mediana, p90, n] de vueltas por stint seco cerrado con parada en verde, por compuesto relativo (S/M/H)',
        'legacy': 'circuitos sin carreras 2019-2025: sólo resultados desde 2000',
        'y2026': 'Madring y Sepang: su única carrera de 2026 (n=1, tomarla como orientación)',
        'quali': 'sólo clasificaciones secas; vsPole = tiempo que clasifica / pole; sameSegment = contra el mejor de su misma tanda (sin evolución de pista); curve = mediana por posición 1-20; tiempos a más de 8 % se descartan; teammate = diferencia absoluta entre compañeros en la última tanda común'}}
dump('strategyStats.json', {'meta': meta, 'global': glob, 'quali': qual, 'circuits': circuits, 'missing': missing})
