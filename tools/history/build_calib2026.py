"""Genera calib2026.json: la temporada 2026 real, SÓLO para calibrar el motor (nunca se muestra al jugador).
Uso: python3 -I build_calib2026.py <carpeta de trabajo>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from strategy_lib import *

work = sys.argv[1]; db = load(work)
YEAR = 2026
RS = [r for r in db['races'] if r['year'] == YEAR]
did = slug

races = []; Qs = []; As = []
for r in RS:
    t = load_ti(work, r, 'Race', db['drivers']); a = analyse(r, t); q = quali(r, load_ti(work, r, 'Qualifying', db['drivers']))
    As.append(a); Qs.append(q)
    teams = {}
    for x in q['rows']:
        if x['best'] is None: continue
        T = teams.setdefault(TEAMS[x['t']], {'gap': [], 'seg': []}); T['gap'].append(x['gap']); T['seg'].append(x['seg'])
    gaps = {k: [rnd(min(v['gap']), 3), rnd(min(v['seg']), 3)] for k, v in teams.items()}
    gaps = dict(sorted(gaps.items(), key=lambda kv: kv[1][0]))
    w = a['winner']; laps = int(r['laps']); wt = secs(w['time'])
    # ritmo limpio del ganador: vueltas con pista verde, sin parada, desde la 2
    clean = None; W = (t or {}).get(w['driverId'])
    if W:
        clean = [tm for l, tm, s, pi, po in zip(W['lap'], W['time'], W['status'], W['pin'], W['pout'])
                 if tm and l > 1 and str(s) == '1' and not pi and not po]
    fl = r['fastest-laps'][0] if r['fastest-laps'] else None
    red = a['red']
    races.append({
        'round': r['round'], 'gp': r['grandPrixId'], 'circuit': CIRCUIT_OF[r['circuitId']], 'date': r['date'], 'laps': laps, 'lengthKm': float(r['courseLength']),
        'race': a['cond'], 'quali': q['cond'],
        'pole': q['pole'], 'poleDriver': did(q['poleDriver']), 'poleTeam': TEAMS[q['poleTeam']],
        'teamGap': gaps,
        'pGap': [rnd(x['gap'], 2) for x in sorted((x for x in q['rows'] if x['p'] and x['gap'] is not None), key=lambda x: x['p'])],
        'winner': did(w['driverId']), 'winnerTeam': TEAMS[w['constructorId']], 'winnerTime': wt,
        'winnerAvgLap': rnd(wt / laps, 3) if wt and not red else None,
        'winnerCleanLap': rnd(med(clean), 3) if clean else None, 'cleanVsPolePct': rnd((med(clean) / q['pole'] - 1) * 100, 2) if clean and a['cond'] == q['cond'] == 'dry' else None,
        'fastestLap': {'t': secs(fl['time']), 'driver': did(fl['driverId']), 'lap': num(fl['lap'])} if fl else None,
        'sc': a.get('sc'), 'vsc': a.get('vsc'), 'red': int(red), 'overtakes': a.get('overtakes'), 'greenLaps': a.get('greenLaps'), 'leadChanges': a.get('leadChanges'),
        'pitLane': rnd(med(a['pitT']), 1), 'pitLoss': rnd(med(a['pitLoss']), 1) if len(a.get('pitLoss', [])) >= 5 else None,
        'stopsAvg': rnd(mean(a['stops'].values()), 2), 'firstStopLap': rnd(med([x[0] for x in a['firstStop']]), 1),
        'dnf': [{'driver': did(x['d']), 'team': TEAMS[x['t']], 'lap': x['lap'], 'cause': x['why'], 'type': x['type']} for x in a['out']],
        # [piloto, equipo, largada, llegada (o DNF/DSQ), paradas, diferencia con el ganador en s (null si perdió vueltas)]
        'result': [[did(x['driverId']), TEAMS[x['constructorId']], g[2], int(x['position']) if x['position'].isdigit() else x['position'],
                    a['stops'].get(x['driverId']), secs((x['gap'] or '').lstrip('+')) if re.match(r'^\+?[\d:.]+$', x['gap'] or '') else (0 if x['position'] == '1' else None)]
                   for x in r['race-results'] for g in [next((g for g in a['gridFin'] if g[0] == x['driverId']), None)] if g],
    })

dryq = [i for i, q in enumerate(Qs) if q['cond'] == 'dry']
season = {}
for tm in TEAMS.values():
    v = [(races[i]['round'], races[i]['teamGap'][tm]) for i in dryq if tm in races[i]['teamGap']]
    f = lambda xs: rnd(med([x for x in xs if x < 8]), 2)
    half = lambda lo, hi, k: f([g[k] for rd, g in v if lo <= rd <= hi])
    season[tm] = {'gap': f([g[0] for _, g in v]), 'seg': f([g[1] for _, g in v]),
                  'r1_6': half(1, 6, 1), 'r7_12': half(7, 12, 1), 'r13_18': half(13, 18, 1), 'r19_23': half(19, 23, 1)}
out = [o for a in As for o in a['out']]; st = sum(a['starters'] for a in As)
clean = [a for a in As if a['cond'] == 'dry' and not a['red']]
fin = [s for a in clean for s in a['stops'].values()]
byteam = collections.Counter(TEAMS[o['t']] for o in out if o['type'] == 'mecanica')
curve = lambda p: rnd(med([races[i]['pGap'][p - 1] for i in dryq if len(races[i]['pGap']) >= p and races[i]['pGap'][p - 1] < 8]), 2)
summary = {
    'teamGap': season, 'curve': [curve(p) for p in range(1, 23)],
    'dnfPerRace': rnd(len(out) / len(As), 2), 'dnfPct': rnd(100 * len(out) / st, 1),
    'dnfAccPct': rnd(100 * sum(o['type'] == 'accidente' for o in out) / st, 1), 'dnfMechPct': rnd(100 * sum(o['type'] == 'mecanica' for o in out) / st, 1),
    'dnfCauses': collections.Counter(o['why'] for o in out).most_common(15), 'mechByTeam': dict(byteam.most_common()),
    'stopsAvg': rnd(mean([mean(a['stops'].values()) for a in clean]), 2), 'stopsDist': [rnd(100 * sum(s == k if k < 4 else s >= 4 for s in fin) / len(fin), 1) for k in range(5)],
    'posChange': {'raw': rnd(mean([a['absChange'] for a in As if a['cond'] == 'dry']), 2), 'net': rnd(mean([a['absChangeNet'] for a in As if a['cond'] == 'dry']), 2)},
    'overtakesPerRace': rnd(mean([a['overtakes'] * a['laps'] / a['greenLaps'] for a in As if a['cond'] == 'dry' and a.get('greenLaps')]), 1),
    'leadChanges': rnd(mean([a['leadChanges'] for a in As if a['cond'] == 'dry']), 1),
    'p1WinPct': rnd(100 * sum(a['winGrid'] == 1 for a in As) / len(As), 1), 'avgWinnerGrid': rnd(mean([a['winGrid'] for a in As]), 1),
    'scPct': rnd(100 * sum(a.get('sc', 0) > 0 for a in As) / len(As), 1), 'vscPct': rnd(100 * sum(a.get('vsc', 0) > 0 for a in As) / len(As), 1), 'redPct': rnd(100 * sum(a['red'] for a in As) / len(As), 1),
    'cleanVsPolePct': rnd(med([x['cleanVsPolePct'] for x in races if x['race'] == 'dry' and x['quali'] == 'dry']), 2),
    'fastestLapVsPolePct': rnd(med([(x['fastestLap']['t'] / x['pole'] - 1) * 100 for x in races if x['race'] == 'dry' and x['quali'] == 'dry']), 2),
}
meta = {'warning': 'Calibración interna: resultados reales de 2026. No mostrar al jugador ni empaquetar en el juego.',
        'source': f'f1db {F1DB_TAG} (CC BY 4.0) + vueltas de TracingInsights (Apache-2.0)',
        'teamGap': '[déficit % del tiempo que clasificó al mejor auto vs. pole, déficit % vs. el mejor de su misma tanda (sin evolución de pista; usar éste como ritmo del auto)]',
        'pGap': 'déficit % vs. pole por posición de clasificación', 'winnerAvgLap': 'tiempo total / vueltas, con SC y paradas; null si hubo bandera roja',
        'winnerCleanLap': 'mediana de vueltas del ganador con pista verde y sin parada', 'firstStopLap': 'mediana; excluye paradas hasta la vuelta 3',
        'summary': 'teamGap: medianas de clasificaciones secas; r1_6, r7_12, r13_18, r19_23 = déficit vs. misma tanda por tramo del año'}
standings = {'drivers': [[did(x['driverId']), num(x['points'])] for x in db['seasons'][YEAR]['driver-standings']],
             'constructors': [[TEAMS[x['constructorId']], num(x['points'])] for x in db['seasons'][YEAR]['constructor-standings']]}
dump('calib2026.json', {'meta': meta, 'summary': summary, 'standings': standings, 'races': races})
