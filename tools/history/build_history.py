"""Genera history.json (1950-2025). Uso: python3 -I build_history.py <carpeta de trabajo>"""
import collections, datetime, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from load import *
from strategy_lib import analyse

work = sys.argv[1]; db = load(work)
LAST = 2025  # la partida arranca en enero de 2026: nada posterior
RACES = [r for r in db['races'] if r['year'] <= LAST]
D, C = db['drivers'], db['constructors']
NOSTART = ('DNS', 'DNQ', 'DNPQ', 'DNP', 'EX')
GP_ES = {
    '70th-anniversary': '70.º Aniversario', 'abu-dhabi': 'Abu Dhabi', 'argentina': 'Argentina', 'australia': 'Australia', 'austria': 'Austria',
    'azerbaijan': 'Azerbaiyán', 'bahrain': 'Bahréin', 'barcelona-catalunya': 'Barcelona', 'belgium': 'Bélgica', 'brazil': 'Brasil', 'caesars-palace': 'Caesars Palace',
    'canada': 'Canadá', 'china': 'China', 'dallas': 'Dallas', 'detroit': 'Detroit', 'eifel': 'Eifel', 'emilia-romagna': 'Emilia-Romagna', 'europe': 'Europa',
    'france': 'Francia', 'germany': 'Alemania', 'great-britain': 'Gran Bretaña', 'hungary': 'Hungría', 'india': 'India', 'indianapolis': '500 Millas de Indianápolis',
    'italy': 'Italia', 'japan': 'Japón', 'korea': 'Corea', 'las-vegas': 'Las Vegas', 'luxembourg': 'Luxemburgo', 'malaysia': 'Malasia', 'mexico': 'México',
    'miami': 'Miami', 'monaco': 'Mónaco', 'morocco': 'Marruecos', 'netherlands': 'Países Bajos', 'pacific': 'Pacífico', 'pescara': 'Pescara', 'portugal': 'Portugal',
    'qatar': 'Qatar', 'russia': 'Rusia', 'sakhir': 'Sakhir', 'san-marino': 'San Marino', 'sao-paulo': 'San Pablo', 'saudi-arabia': 'Arabia Saudita',
    'singapore': 'Singapur', 'south-africa': 'Sudáfrica', 'spain': 'España', 'styria': 'Estiria', 'sweden': 'Suecia', 'switzerland': 'Suiza', 'turkey': 'Turquía',
    'tuscany': 'Toscana', 'united-states': 'Estados Unidos', 'united-states-west': 'Estados Unidos Oeste'}
CIRC_ES = {'hockenheimring': 'Hockenheim', 'marina-bay': 'Singapur', 'spa-francorchamps': 'Spa-Francorchamps', 'catalunya': 'Barcelona', 'melbourne': 'Melbourne',
           'monaco': 'Mónaco', 'montreal': 'Montreal', 'mexico-city': 'Ciudad de México', 'imola': 'Imola', 'spielberg': 'Red Bull Ring'}
def circ(cid): return CIRC_ES.get(cid, db['circuits'][cid]['name'])
def gpn(r): return f"{GP_ES[r['grandPrixId']]} {r['year']}"
def nat(cid): return db['countries'][cid]['alpha2Code']
def dname(d): return {'carlos-sainz-jr': 'Carlos Sainz'}.get(d, D[d]['name'])
CON_ES = {'lotus-f1': 'Lotus F1 Team', 'lotus-racing': 'Lotus Racing'}  # no es el Lotus histórico
def cname(c): return CON_ES.get(c, C[c]['name'])

# titulares que largan 2026 en la fecha 1: son los "activos"
def rounds_has(rs, n):
    for part in str(rs or '').split(','):
        a, _, b = part.strip().partition('-')
        if a and int(a) <= n <= int(b or a): return True
    return False
ACTIVE = {x['driverId'] for e in db['seasons'][2026]['entrants'] for x in e.get('drivers') or [] if x.get('testDriver') != 'true' and rounds_has(x.get('rounds'), 1)}
def ref(d, natl=True):
    o = {'name': dname(d)}
    if natl: o['nat'] = nat(D[d]['nationalityCountryId'])
    if d in ACTIVE: o['id'] = slug(d)
    return o

def pole(r):
    """(piloto, constructor) de la pole oficial: 1.º en la grilla; en 2022, con sprint, el más rápido de la clasificación."""
    src = r['qualifying-results'] if r['year'] == 2022 and r['sprint-race-results'] else r['starting-grid-positions']
    x = next((x for x in src if x['position'] == '1'), None)
    return (x['driverId'], x['constructorId']) if x else (None, None)

def pint(p): return int(p) if p and p.isdigit() else None
DS = collections.defaultdict(collections.Counter); CS = collections.defaultdict(collections.Counter)  # métrica -> contador
DY = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))                    # métrica -> año -> contador
CY = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))
season_con = collections.defaultdict(lambda: collections.defaultdict(lambda: collections.defaultdict(lambda: [0.0, 0])))  # año->piloto->constructor->[pts, largadas]
hist = collections.defaultdict(list)  # piloto -> [(carrera, mejor puesto, puntos, pole)] sólo largadas
chist = collections.defaultdict(list)
AGE = collections.defaultdict(list)
def add(met, yr, d=None, c=None, v=1):
    if d: DS[met][d] += v; DY[met][yr][d] += v
    if c: CS[met][c] += v; CY[met][yr][c] += v

for r in RACES:
    yr = r['year']; seen_d = collections.defaultdict(list); seen_c = collections.defaultdict(list); cset = set()
    pd, pc = pole(r)
    if pd: add('poles', yr, pd, pc); AGE['pole'].append((pd, r))
    for x in r['race-results']:
        d, c, p, pts = x['driverId'], x['constructorId'], pint(x['position']), float(x['points'] or 0)
        DS['points'][d] += pts; DY['points'][yr][d] += pts
        sc = season_con[yr][d][c]; sc[0] += pts
        if x['position'] in NOSTART: continue
        sc[1] += 1; seen_d[d].append((p, pts)); seen_c[c].append(p); cset.add((c, x['engineManufacturerId']))
    for x in r['sprint-race-results']:
        pts = float(x['points'] or 0)
        DS['points'][x['driverId']] += pts; DY['points'][yr][x['driverId']] += pts
        season_con[yr][x['driverId']][x['constructorId']][0] += pts
    for d, v in seen_d.items():
        best = min((p for p, _ in v if p), default=None); pts = sum(a for _, a in v)
        add('starts', yr, d); AGE['start'].append((d, r))
        if best == 1: add('wins', yr, d); AGE['win'].append((d, r))
        if best and best <= 3: add('podiums', yr, d); AGE['podium'].append((d, r))
        if pts > 0: AGE['points'].append((d, r))
        hist[d].append((r, best, pts, d == pd))
    for c, v in seen_c.items():
        add('starts', yr, None, c); w = [p for p in v if p]
        if 1 in w: add('wins', yr, None, c)
        n = len({p for p in w if p <= 3})  # un auto compartido por dos pilotos es un solo podio
        if n: add('podiums', yr, None, c, n)
        if 1 in w and 2 in w: add('oneTwo', yr, None, c)
        chist[c].append((r, min(w, default=None)))
    fl = {(x['driverId'], x['constructorId']) for x in r['fastest-laps'] if x['position'] == '1'}
    for d in {d for d, _ in fl}: add('fastestLaps', yr, d); AGE['fastestLap'].append((d, r))
    for _, c in fl: add('fastestLaps', yr, None, c)
    win = [x for x in r['race-results'] if x['position'] == '1']
    for x in win:
        if x['driverId'] == pd and x['driverId'] in {d for d, _ in fl}: add('hatTricks', yr, x['driverId'])
        if x.get('grandSlam') == 'true': add('grandSlams', yr, x['driverId'])

ENG = {}
def engine_name(e):
    if e not in ENG: ENG[e] = y(os.path.join(work, 'f1db/src/data/engine-manufacturers', e + '.yml'))['name']
    return ENG[e]

def main_con(yr, d):  # escudería principal del año: más puntos, después más largadas
    v = season_con[yr].get(d)
    return max(v, key=lambda c: (v[c][0], v[c][1])) if v else None

seasons = []; margins = []; winners_n = {}
for yr in range(1950, LAST + 1):
    S = db['seasons'][yr]; ds = [x for x in S['driver-standings'] if x['position'].isdigit()]; cs = [x for x in S['constructor-standings'] if x['position'].isdigit()]
    champ = ds[0]['driverId']; cc = main_con(yr, champ)
    dup = collections.Counter(x['constructorId'] for x in cs)
    def cn(x):
        c, e = x['constructorId'], x['engineManufacturerId']
        return cname(c) + (f'-{engine_name(e)}' if dup[c] > 1 and e != c else '')
    cw = collections.Counter()
    rs = [r for r in RACES if r['year'] == yr]
    for r in rs:
        for x in r['race-results']:
            if x['position'] == '1': cw[(x['constructorId'], x['engineManufacturerId'])] += 1
    DS['titles'][champ] += 1; CY['driverTitles'][yr][cc] += 1
    dec = next((r for r in rs if r.get('driversChampionshipDecider') == 'true'), rs[-1]); AGE['title'].append((champ, dec))
    for x in cs: add('points', yr, None, x['constructorId'], float(x['points']))
    if cs: add('titles', yr, None, cs[0]['constructorId'])
    margins.append((round(float(ds[0]['points']) - float(ds[1]['points']), 2), yr, champ, ds[1]['driverId']))
    winners_n[yr] = len(DY['wins'][yr])
    seasons.append({
        'year': yr, 'driverChampion': {**ref(champ), 'constructor': cname(cc)}, 'constructorChampion': cn(cs[0]) if cs else None, 'races': len(rs),
        'driversTop10': [{**ref(x['driverId']), 'constructor': cname(main_con(yr, x['driverId'])), 'points': num(x['points']), 'wins': DY['wins'][yr][x['driverId']]} for x in ds[:10]],
        'constructorsTop10': [{'name': cn(x), 'points': num(x['points']), 'wins': cw[(x['constructorId'], x['engineManufacturerId'])] if dup[x['constructorId']] > 1 else CY['wins'][yr][x['constructorId']]} for x in cs[:10]]})

METS = ('wins', 'podiums', 'poles', 'fastestLaps', 'points', 'starts', 'titles')
def top(cnt, n): return sorted(((k, rnd(v, 2)) for k, v in cnt.items() if v > 0), key=lambda kv: (-kv[1], kv[0]))[:n]
driverRecords = {m: [{**ref(d), 'value': v, 'active': d in ACTIVE} for d, v in top(DS[m], 60)] for m in METS}
constructorRecords = {m: [{'name': cname(c), 'nat': nat(C[c]['countryId']), 'value': v, **({'teamId': TEAMS[c]} if c in TEAMS else {})} for c, v in top(CS[m], 30)] for m in METS}

def totals(parts):
    """parts = [(constructorId, desde, hasta)]"""
    inn = lambda c, yr: any(c == k and a <= yr <= b for k, a, b in parts)
    yrs = [r['year'] for c in {p[0] for p in parts} for r, _ in chist.get(c, []) if inn(c, r['year'])]
    return {**{m: rnd(sum(v for yr, cnt in CY[m].items() for c, v in cnt.items() if inn(c, yr)), 2) for m in METS},
            'driverTitles': sum(v for yr, cnt in CY['driverTitles'].items() for c, v in cnt.items() if inn(c, yr)), 'firstYear': min(yrs, default=None)}
teamTotals = {}
for c, tid in TEAMS.items():
    own = [c] + (['rb'] if c == 'racing-bulls' else [])
    line = [(h['constructorId'], int(h['yearFrom']), int(h['yearTo'] or 9999)) for h in C[c].get('chronology') or []]
    chain = list(dict.fromkeys(k for k, _, _ in line if k not in own))
    teamTotals[tid] = {'name': cname(c), **totals([(k, 0, 9999) for k in own]), 'predecessors': [cname(k) for k in chain], **({'lineage': totals(line)} if chain else {})}

gpWinners = {}
for cid, f in CIRCUITS.items():
    rs = [r for r in RACES if r['circuitId'] == f and r['grandPrixId'] != 'indianapolis']  # las 500 Millas (óvalo) no cuentan para el trazado
    ny = collections.Counter(r['year'] for r in rs); L = []
    for r in reversed(rs[-12:]):
        w = next(x for x in r['race-results'] if x['position'] == '1'); p = pole(r)[0]
        L.append({'year': r['year'], 'driver': dname(w['driverId']), 'constructor': cname(w['constructorId']), 'pole': dname(p) if p else None,
                  **({'gp': GP_ES[r['grandPrixId']]} if ny[r['year']] > 1 else {})})
    gpWinners[cid] = L

# ---- edades
def born(d): return datetime.date.fromisoformat(D[d]['dateOfBirth'])
def age(d, r):
    b, t = born(d), datetime.date.fromisoformat(r['date']); a = t.year - b.year - ((t.month, t.day) < (b.month, b.day))
    try: last = b.replace(year=b.year + a)
    except ValueError: last = datetime.date(b.year + a, 3, 1)
    return (t - b).days, a, (t - last).days
def agelist(k, rev):
    best = {}
    for d, r in AGE[k]:
        n = age(d, r)
        if d not in best or (n[0] > best[d][0][0] if rev else n[0] < best[d][0][0]): best[d] = (n, r)
    v = sorted(best.items(), key=lambda kv: kv[1][0][0], reverse=rev)[:5]
    return [{**ref(d), 'days': n[0], 'age': f'{n[1]} años y {n[2]} días' if n[2] != 1 else f'{n[1]} años y 1 día', 'year': r['year'], 'gp': GP_ES[r['grandPrixId']]} for d, (n, r) in v]
KEYS = ('win', 'podium', 'pole', 'points', 'fastestLap', 'start', 'title')
ageRecords = {'youngest': {k: agelist(k, False) for k in KEYS}, 'oldest': {k: agelist(k, True) for k in KEYS}}

# ---- curiosidades
CUR = []
def cur(key, title, rows, unit=None, note=None):
    CUR.append({'key': key, 'title': title, **({'unit': unit} if unit else {}), **({'note': note} if note else {}), 'top': rows})
def row(d, v, detail=None, con=False):
    return {'name': cname(d) if con else dname(d), 'value': v, **({'detail': detail} if detail else {}), **({'id': slug(d)} if not con and d in ACTIVE else {})}
def season_top(M, m, n=5): return sorted(((v, yr, k) for yr, c in M[m].items() for k, v in c.items()), key=lambda t: (-t[0], t[1]))[:n]
IDX = {id(r): i for i, r in enumerate(r for r in RACES if r['grandPrixId'] != 'indianapolis')}
def streaks(H, ok, n=5):
    best = []
    for d, v in H.items():
        run = []; b = []; prev = None
        for e in v:
            if id(e[0]) not in IDX: continue
            if prev is not None and IDX[id(e[0])] != prev + 1: run = []
            prev = IDX[id(e[0])]
            if ok(e): run.append(e[0])
            else: run = []
            if len(run) > len(b): b = list(run)
        if b: best.append((len(b), d, b))
    best.sort(key=lambda t: (-t[0], t[2][0]['date'])); return best[:n]
span = lambda b: f'{gpn(b[0])} a {gpn(b[-1])}'

for m, t, u in (('wins', 'Más victorias en una temporada', 'victorias'), ('poles', 'Más poles en una temporada', 'poles'), ('podiums', 'Más podios en una temporada', 'podios')):
    cur('season_' + m, t, [row(d, int(v), f"{yr}, {cname(main_con(yr, d))}, {next(s['races'] for s in seasons if s['year'] == yr)} carreras") for v, yr, d in season_top(DY, m)], u)
cur('streak_wins', 'Más victorias seguidas', [row(d, n, span(b)) for n, d, b in streaks(hist, lambda e: e[1] == 1)], 'carreras')
cur('streak_poles', 'Más poles seguidas', [row(d, n, span(b)) for n, d, b in streaks(hist, lambda e: e[3])], 'carreras')
cur('streak_podiums', 'Más podios seguidos', [row(d, n, span(b)) for n, d, b in streaks(hist, lambda e: e[1] and e[1] <= 3)], 'carreras')
cur('streak_points', 'Más carreras seguidas en los puntos', [row(d, n, span(b)) for n, d, b in streaks(hist, lambda e: e[2] > 0)], 'carreras', 'La racha se corta si el piloto falta a un GP')

wins = [(r, x) for r in RACES for x in r['race-results'] if x['position'] == '1']
grid = lambda x: int(x['gridPosition']) if (x['gridPosition'] or '').isdigit() else None
road = [(r, x) for r, x in wins if r['grandPrixId'] != 'indianapolis']
v = sorted((x for x in road if grid(x[1])), key=lambda t: (-grid(t[1]), t[0]['date']))[:8]
cur('win_from_back', 'Victorias desde más atrás en la grilla', [row(x['driverId'], grid(x), gpn(r)) for r, x in v], 'puesto de largada')
g = sorted(((grid(x) - int(x['position']), r, x) for r in RACES for x in r['race-results'] if x['position'].isdigit() and grid(x) and r['grandPrixId'] != 'indianapolis' and x.get('sharedCar') != 'true'), key=lambda t: (-t[0], t[1]['date']))[:5]
cur('places_gained', 'Más puestos ganados en una carrera', [row(x['driverId'], n, f"{gpn(r)}, de {grid(x)}.º a {x['position']}.º") for n, r, x in g], 'puestos')

sec = lambda x: secs(x['gap'][1:]) if re.match(r'^\+[\d:.]+$', x['gap'] or '') else None
second = [(r, next((x for x in r['race-results'] if x['position'] == '2' ), None), w) for r, w in wins]
cl = sorted(((sec(s), r, w, s) for r, s, w in second if s and sec(s) is not None and s.get('sharedCar') != 'true' and sec(s) > 0), key=lambda t: t[0])[:6]
cur('closest_finish', 'Definiciones más ajustadas', [row(w['driverId'], s, f"sobre {dname(x['driverId'])}, {gpn(r)}") for s, r, w, x in cl], 's')
lapg = lambda x: int(re.match(r'^\+(\d+) lap', x['gap'])[1]) if re.match(r'^\+(\d+) lap', x['gap'] or '') else 0
bg = sorted(((lapg(s), r, w, s) for r, s, w in second if s and lapg(s)), key=lambda t: (-t[0], t[1]['date']))[:3]
cur('biggest_margin', 'Mayor ventaja al ganar, en vueltas', [row(w['driverId'], n, f"sobre {dname(x['driverId'])}, {gpn(r)}") for n, r, w, x in bg], 'vueltas')

cc = collections.Counter((x['driverId'], r['circuitId']) for r, x in wins)
cur('same_circuit', 'Más victorias en un mismo circuito', [row(d, n, circ(c)) for (d, c), n in cc.most_common(6)], 'victorias')
cur('grand_slams', 'Más grand slams (pole, victoria, vuelta rápida y todas las vueltas en punta)', [row(d, int(n)) for d, n in top(DS['grandSlams'], 5)])
cur('hat_tricks', 'Más hat-tricks (pole, victoria y vuelta rápida)', [row(d, int(n)) for d, n in top(DS['hatTricks'], 5)])

run = lambda r: sum(1 for x in r['race-results'] if x['position'].isdigit() and not x['reasonRetired'])
out = lambda r: sum(1 for x in r['race-results'] if x['position'] == 'DNF' or (x['position'].isdigit() and x['reasonRetired']))
mod = [r for r in RACES if r['grandPrixId'] != 'indianapolis']
few = sorted(mod, key=lambda r: (run(r), r['date']))[:5]
cur('fewest_finishers', 'Menos autos clasificados en carrera al bajar la bandera', [{'name': gpn(r), 'value': run(r), 'detail': 'ganó ' + dname(next(x['driverId'] for x in r['race-results'] if x['position'] == '1'))} for r in few], 'autos')
mo = sorted(mod, key=lambda r: (-out(r), r['date']))[:5]
cur('most_retirements', 'Más abandonos en una carrera', [{'name': gpn(r), 'value': out(r)} for r in mo], 'abandonos')
tm = [(secs(x['time']), r, x) for r, x in road if x['time'] and x['time'][0].isdigit()]
hms = lambda s: f'{int(s // 3600)}:{int(s % 3600 // 60):02d}:{s % 60:06.3f}'
cur('longest_race', 'Carreras más largas en tiempo', [{'name': gpn(r), 'value': hms(s), 'detail': 'ganó ' + dname(x['driverId'])} for s, r, x in sorted(tm, key=lambda t: -t[0])[:4]], None, 'Las interrumpidas cuentan el tiempo detenido desde 2005')
full = [(s, r, x) for s, r, x in tm if int(r['laps']) >= 0.97 * int(r.get('scheduledLaps') or r['laps'])]
cur('shortest_race', 'Carreras completas más cortas en tiempo', [{'name': gpn(r), 'value': hms(s), 'detail': 'ganó ' + dname(x['driverId'])} for s, r, x in sorted(full, key=lambda t: t[0])[:3]])
cur('fastest_race', 'Carreras más rápidas', [{'name': gpn(r), 'value': rnd(float(r['distance']) / s * 3600, 1), 'detail': 'ganó ' + dname(x['driverId'])} for s, r, x in sorted(tm, key=lambda t: -float(t[1]['distance']) / t[0])[:5]], 'km/h')

fw = sorted(((next(i for i, e in enumerate(v) if e[1] == 1) + 1, d) for d, v in hist.items() if DS['wins'][d]), reverse=True)[:5]
cur('starts_to_first_win', 'Más largadas hasta la primera victoria', [row(d, n, gpn(hist[d][n - 1][0])) for n, d in fw], 'largadas')
cur('starts_no_win', 'Más largadas sin ganar', [row(d, n) for d, n in sorted(((d, n) for d, n in DS['starts'].items() if not DS['wins'][d]), key=lambda t: -t[1])[:5]], 'largadas')
cur('starts_no_podium', 'Más largadas sin subir al podio', [row(d, n) for d, n in sorted(((d, n) for d, n in DS['starts'].items() if not DS['podiums'][d]), key=lambda t: -t[1])[:5]], 'largadas')
cur('wins_no_title', 'Más victorias sin ser campeón', [row(d, n) for d, n in top(DS['wins'], 100) if not DS['titles'][d]][:5], 'victorias')
gaps = []
for d, v in hist.items():
    w = [i for i, e in enumerate(v) if e[1] == 1]
    for a, b in zip(w, w[1:]): gaps.append((b - a, d, v[a][0], v[b][0]))
cur('longest_wait', 'Más largadas entre una victoria y la siguiente', [row(d, n, f'{gpn(a)} a {gpn(b)}') for n, d, a, b in sorted(gaps, key=lambda t: -t[0])[:5]], 'largadas')
cur('title_margin_min', 'Campeonatos más ajustados', [row(c, num(m), f'{yr}, sobre {dname(s)}') for m, yr, c, s in sorted(margins)[:9]], 'puntos')
cur('title_margin_max', 'Campeonatos más holgados', [row(c, num(m), f'{yr}, sobre {dname(s)}') for m, yr, c, s in sorted(margins, reverse=True)[:5]], 'puntos', 'Los puntos por carrera cambiaron con los años')
cur('season_winners', 'Más ganadores distintos en una temporada', [{'name': str(yr), 'value': n} for yr, n in sorted(winners_n.items(), key=lambda t: (-t[1], t[0]))[:7]], 'pilotos')
cur('team_season_wins', 'Más victorias de una escudería en una temporada', [row(c, int(n), str(yr), True) for n, yr, c in season_top(CY, 'wins')], 'victorias')
cur('team_streak_wins', 'Más victorias seguidas de una escudería', [row(c, n, span(b), True) for n, c, b in streaks(chist, lambda e: e[1] == 1)], 'carreras')
cur('team_one_twos', 'Más dobletes (1-2)', [row(c, int(n), None, True) for c, n in top(CS['oneTwo'], 5)])
lead = []
for r in RACES:
    if r['year'] < 2019: continue
    a = analyse(r, load_ti(work, r, 'Race', D))
    if a.get('leadChanges') is not None: lead.append((a['leadChanges'], r))
cur('lead_changes', 'Más cambios de líder en una carrera', [{'name': gpn(r), 'value': n, 'detail': 'ganó ' + dname(next(x['driverId'] for x in r['race-results'] if x['position'] == '1'))} for n, r in sorted(lead, key=lambda t: (-t[0], t[1]['date']))[:5]], 'cambios', 'Desde 2019, contados en la línea de meta')

meta = {'source': f'f1db {F1DB_TAG} (CC BY 4.0); cambios de líder: TracingInsights (MIT / Apache-2.0)', 'through': LAST, 'notes': {
    'points': 'puntos sumados en carreras y sprints, sin descartes; en seasons figuran los oficiales del campeonato, con descartes hasta 1990. Los de escuderías son los del campeonato de constructores, desde 1958',
    'poles': 'pole oficial: 1.º en la grilla (en 2022 con sprint, el más rápido de la clasificación)',
    'starts': 'grandes premios largados; los de constructores cuentan GP con al menos un auto en la grilla',
    'indy500': 'las 500 Millas de Indianápolis 1950-1960 cuentan para los totales, como en la estadística oficial',
    'ages': 'edad el día de la carrera, también para la pole',
    'active': 'titulares de la primera fecha de 2026', 'constructor': 'escudería con la que más puntos sumó en el año',
    'teamTotals': 'sólo con el nombre actual (Racing Bulls incluye RB 2024); lineage suma los nombres anteriores del mismo equipo, cada uno en sus años'}}
dump('history.json', {'meta': meta, 'seasons': seasons, 'driverRecords': driverRecords, 'constructorRecords': constructorRecords, 'teamTotals': teamTotals,
                      'gpWinners': gpWinners, 'ageRecords': ageRecords, 'curiosities': CUR})
