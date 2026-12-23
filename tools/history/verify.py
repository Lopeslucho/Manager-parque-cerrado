"""Control de los JSON generados. Uso: python3 -I verify.py <carpeta con f1db-drivers.json y f1db-constructors.json del release v2025.24.2>
Compara los totales propios con los precalculados por f1db (hasta fin de 2025) y con hechos conocidos."""
import json, os, sys
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src/core/data/json')
J = lambda p: json.load(open(p, encoding='utf-8'))
H, S, C = (J(os.path.join(OUT, f)) for f in ('history.json', 'strategyStats.json', 'calib2026.json'))
bad = 0
NAME = {'carlos-sainz-jr': 'Carlos Sainz', 'lotus-f1': 'Lotus F1 Team', 'lotus-racing': 'Lotus Racing'}
def ck(name, got, want):
    global bad
    if got != want: bad += 1; print('MAL', name, 'da', got, 'y debería ser', want)

n = 0
if len(sys.argv) > 1:
    F = {'wins': 'totalRaceWins', 'podiums': 'totalPodiums', 'poles': 'totalPolePositions', 'fastestLaps': 'totalFastestLaps', 'points': 'totalPoints', 'starts': 'totalRaceStarts', 'titles': 'totalChampionshipWins'}
    for kind, f in (('driverRecords', 'f1db-drivers.json'), ('constructorRecords', 'f1db-constructors.json')):
        R = {}
        for x in J(os.path.join(sys.argv[1], f)): R.setdefault(NAME.get(x['id'], x['name']), []).append(x)
        for m, rows in H[kind].items():
            for r in rows:
                f = 'totalChampionshipPoints' if kind == 'constructorRecords' and m == 'points' else F[m]  # escuderías: puntos netos del campeonato
                n += 1; vals = [round(x[f], 2) for x in R[r['name']]]
                if m == 'starts' and kind == 'constructorRecords': continue  # f1db cuenta autos, acá se cuentan GP
                if min(abs(v - r['value']) for v in vals) > 0.02: ck(f"{kind}.{m} {r['name']}", r['value'], vals)
            allv = sorted((round(x[F[m]], 2) for v in R.values() for x in v), reverse=True)
            if kind == 'constructorRecords' and m == 'points': continue
            if not (m == 'starts' and kind == 'constructorRecords'): ck(f'{kind}.{m} orden', [round(r['value']) for r in rows], [round(v) for v in allv[:len(rows)]])

d = {m: {x['name']: x['value'] for x in v} for m, v in H['driverRecords'].items()}
for k, v in {'Michael Schumacher': 7, 'Lewis Hamilton': 7, 'Juan Manuel Fangio': 5, 'Max Verstappen': 4, 'Alain Prost': 4, 'Sebastian Vettel': 4, 'Ayrton Senna': 3, 'Lando Norris': 1}.items(): ck('títulos ' + k, d['titles'][k], v)
for k, v in {'Lewis Hamilton': 105, 'Michael Schumacher': 91, 'Max Verstappen': 71, 'Ayrton Senna': 41}.items(): ck('victorias ' + k, d['wins'][k], v)
for k, v in {'Lewis Hamilton': 104, 'Michael Schumacher': 68, 'Ayrton Senna': 65, 'Max Verstappen': 48, 'Charles Leclerc': 27}.items(): ck('poles ' + k, d['poles'][k], v)
ck('puntos Hamilton', d['points']['Lewis Hamilton'], 5018.5)
Y = {s['year']: s for s in H['seasons']}
ck('temporadas', sorted(Y), list(range(1950, 2026))); ck('GP disputados', sum(s['races'] for s in Y.values()), 1149)
for y, (p, c) in {1950: ('Nino Farina', None), 1958: ('Mike Hawthorn', 'Vanwall'), 1976: ('James Hunt', 'Ferrari'), 1994: ('Michael Schumacher', 'Williams'), 2008: ('Lewis Hamilton', 'Ferrari'),
                  2009: ('Jenson Button', 'Brawn'), 2021: ('Max Verstappen', 'Mercedes'), 2024: ('Max Verstappen', 'McLaren'), 2025: ('Lando Norris', 'McLaren')}.items():
    ck(f'campeón {y}', (Y[y]['driverChampion']['name'], Y[y]['constructorChampion']), (p, c))
ck('puntos 2025', [(x['name'], x['points']) for x in Y[2025]['driversTop10'][:3]], [('Lando Norris', 423), ('Max Verstappen', 421), ('Oscar Piastri', 410)])
ck('nada posterior a 2025', max(w['year'] for v in H['gpWinners'].values() for w in v), 2025)
ck('circuitos', len(H['gpWinners']), 37)
q = {x['key']: x['top'][0] for x in H['curiosities']}
for k, v in {'season_wins': 19, 'season_poles': 15, 'streak_wins': 10, 'streak_points': 48, 'win_from_back': 22, 'closest_finish': 0.01, 'starts_to_first_win': 190, 'team_streak_wins': 15, 'team_season_wins': 21, 'fewest_finishers': 3}.items(): ck(k, q[k]['value'], v)
a = H['ageRecords']
ck('ganador más joven', (a['youngest']['win'][0]['name'], a['youngest']['win'][0]['age']), ('Max Verstappen', '18 años y 228 días'))
ck('campeón más joven', (a['youngest']['title'][0]['name'], a['youngest']['title'][0]['age']), ('Sebastian Vettel', '23 años y 134 días'))
# estadística de carrera
ck('carreras 2026', [r['round'] for r in C['races']], list(range(1, 24)))
for r in C['races']:
    pos = [x[3] for x in r['result'] if isinstance(x[3], int)]; ck(f"llegadas {r['gp']}", sorted(pos), list(range(1, len(pos) + 1)))
    ck(f"mejor déficit {r['gp']}", min(v[0] for v in r['teamGap'].values()), 0)
for c, b in S['circuits'].items():
    if b['n'] and b['stops']: ck(f'reparto de paradas {c}', abs(sum(b['stops']['dist']) - 100) < 0.5, True)
print(f'{n} valores comparados con f1db; diferencias: {bad}'); sys.exit(1 if bad else 0)
