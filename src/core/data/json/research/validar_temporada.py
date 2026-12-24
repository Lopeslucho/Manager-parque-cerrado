#!/usr/bin/env python3
"""Valida teams, pu, drivers, staff, regs y sponsors. Uso: python3 src/core/data/json/research/validar_temporada.py"""
import json, re, sys
from collections import Counter
from pathlib import Path
J = Path(__file__).resolve().parent.parent
bad = []
def ck(ok, msg):
    if not ok: bad.append(msg)
def load(n):
    try: return json.loads((J / n).read_text(encoding='utf-8'))
    except FileNotFoundError: return None
T, P, D, S, R, X = (load(n + '.json') for n in ('teams', 'pu', 'drivers', 'staff', 'regs', 'sponsors'))
HEX, ISO, DATE = re.compile(r'^#[0-9A-Fa-f]{6}$'), re.compile(r'^[A-Z]{2}$'), re.compile(r'^\d{4}-\d\d-\d\d$')
CAR = 'aeroLow aeroMid aeroHigh dragEff mech brakes tyreDeg tyreWarm cooling following reliability'.split()
DA = 'pace racePace tyreMgmt wet overtaking defending consistency starts energyMgmt feedback adaptability composure fitness'.split()
SA = 'aero mech innovation leadership strategy communication negotiation scouting reliability'.split()
ROLES = 'teamPrincipal technicalDirector headAero chiefDesigner headPerformance headStrategy sportingDirector raceEngineer pitCrewChief commercialDirector academyDirector scout headPU'.split()
TRAITS = set('rainMaster qualyBeast tyreWhisperer lateBraker streetFighter crasher iceCold hothead teamPlayer egoist fanFavourite techSavvy slowStarter rocketStart comebackKid moneyDriven loyal partyLife workaholic politician mediaShy mentor injuryProne sundaySpecialist consistentPoints homeHero'.split())
OBJ = {'finishAbove', 'pointsInRace', 'podiums', 'wins', 'qTop10', 'constructorsPos', 'beatTeam', 'media', 'noDnf'}
STYLE = {'premium', 'juvenil', 'tecnologico', 'masivo', 'sustentable', 'tradicional', 'audaz'}
REGION = {'europa', 'norteamerica', 'latinoamerica', 'asia', 'medio-oriente', 'oceania', 'africa', 'global'}
def uniq(a, n): 
    d = [k for k, v in Counter(x['id'] for x in a).items() if v > 1]; ck(not d, f'{n}: ids repetidos {d}'); return {x['id']: x for x in a}
def rng(o, keys, who, lo=0, hi=100):
    for k in keys: ck(isinstance(o.get(k), (int, float)) and lo <= o[k] <= hi, f'{who}: {k}={o.get(k)}')
t, p, d, s, x = uniq(T, 'teams'), uniq(P, 'pu'), uniq(D, 'drivers'), uniq(S, 'staff'), uniq(X, 'sponsors')
ck(len(t) == 11, f'{len(t)} equipos')
for a in T:
    ck(a['pu'] in p, f"{a['id']}: pu {a['pu']}"); rng(a['car'], CAR, a['id'] + '.car'); rng(a['facilities'], 'windTunnel cfd simulator factory designOffice pitTraining academy hq'.split(), a['id'], 1, 10)
    ck(all(HEX.match(c) for c in a['colors'].values()), a['id'] + ': colores'); ck(1.9 <= a['pitStopAvg'] <= 4, a['id'] + ': pitStopAvg'); ck(ISO.match(a['nat']), a['id'] + ': nat')
    ck(0 <= a['pace2026']['startGapPct'] <= 4 and 0 <= a['pace2026']['endGapPct'] <= 4, a['id'] + ': pace2026')
for a in P:
    w = a.get('worksTeam'); ck(not w or w in t, f"{a['id']}: worksTeam {w}")
    for c in a.get('customers') or []: ck(c in t and t[c]['pu'] == a['id'], f"{a['id']}: cliente {c}")
    rng(a['ratings'], a['ratings'].keys(), a['id'], 0, 200)
tit = Counter()
for a in D:
    i = a['id']; rng(a['attrs'], DA, i); ck(ISO.match(a['nat']) and DATE.match(a['birth']), i + ': nat/birth'); ck(not a.get('team') or a['team'] in t, i + ': equipo')
    ck(set(a.get('traits') or []) <= TRAITS, i + ': rasgos'); ck(0 <= a['potential'] <= 100, i + ': potencial'); c = a.get('contract')
    if c and a.get('team') and c['role'] != 'reserve': tit[a['team']] += 1
    if c: ck(2026 <= c['until'] <= 2032 and 0 <= c['salaryM'] <= 90, i + ': contrato')
    k = a['career']; ck(k['wins'] <= k['podiums'] <= k['starts'] and k['poles'] <= k['starts'], i + ': carrera')
ck(sum(tit.values()) == 22 and all(tit[q] == 2 for q in t), f'titulares {dict(tit)}')
ck(len({a['code'] for a in D}) == len(D), 'códigos de piloto repetidos')
titular = {a['id'] for a in D if a.get('team') and a.get('contract', {}).get('role') not in (None, 'reserve')}
eng = Counter()
for a in S:
    i = a['id']; rng(a['attrs'], SA, i); ck(a['role'] in ROLES, i + ': rol'); ck(ISO.match(a['nat']), i + ': nat'); ck(not a.get('birth') or DATE.match(a['birth']), i + ': birth')
    ck(not a.get('team') or a['team'] in t, i + ': equipo'); ck(0.05 <= a['salaryM'] <= 25, f"{i}: sueldo {a['salaryM']}"); ck(set(a.get('traits') or []) <= TRAITS, i + ': rasgos')
    ck(bool(a.get('team')) == ('until' in a), i + ': until'); e = a.get('engineerOf')
    if e: eng[e] += 1; ck(e in d and d[e].get('team') == a['team'] and a['role'] == 'raceEngineer', f'{i}: ingeniero de {e}')
ck(set(eng) == titular and max(eng.values()) == 1, f'ingenieros: {titular ^ set(eng)}')
works = {a['worksTeam'] for a in P if a.get('worksTeam')}
for q in t:
    have = {a['role'] for a in S if a.get('team') == q}; miss = [r for r in ROLES if r not in have and (r != 'headPU' or q in works)]; ck(not miss, f'{q}: sin {miss}')
free = [a for a in S if not a.get('team')]; ck({a['role'] for a in free} == set(ROLES), 'mercado sin todos los puestos')
for a in X:
    i = a['id']; ck(a['tier'] in ('title', 'major', 'minor', 'supplier') and a['valueM'][0] < a['valueM'][1], i + ': tier/valor'); ck(set(a['prefers']) <= OBJ and a['prefers'], i + ': prefers')
    ck(set(a['style']) <= STYLE and a['region'] in REGION and 0 <= a['risk'] <= 1, i + ': style/region/risk'); ck(len(a['colors']) == 2 and all(HEX.match(c) for c in a['colors']), i + ': colores'); rng(a, ['minReputation', 'prestige'], i)
for y in map(str, range(2026, 2031)):
    q, z = R['seasons'][y], R['sessionRules'][y]; ck(q['year'] == int(y) and len(q['atrTable']) == 11 and q['points'][0] == 25, y + ': temporada')
    n = [g['advance'] for g in z['qualiSegments']]; ck(n == [16, 10, 0] and [g['advance'] for g in z['sprintQualiSegments']] == [16, 10, 0], y + ': clasificación')
    ck(set(q['reset']) <= set(CAR) and all(.5 <= v <= 1 for v in q['reset'].values()), y + ': reset')
for b in ('sporting', 'technical', 'financial', 'aero'):
    ck(R[b].get('source', '').startswith('http'), b + ': source')
    for k, v in R[b].items(): ck(k == 'source' or (isinstance(v, dict) and v.get('source')), f'{b}.{k}: sin source')
for yy, top in R['financial']['prizes']['history'].items(): ck(len(top) == 3 and all(q in t for q in top), f'history {yy}')
pts = R['sporting']['licencePointsStart2026']; ck(set(pts['points']) | set(pts['pendingGridDrops']) <= set(d), 'puntos de licencia')
H = load('history.json')
if H:
    for rec, rows in H['driverRecords'].items():
        for r in rows:
            if r.get('id') and r['id'] in d: ck(abs(d[r['id']]['career'][rec] - r['value']) < .01, f"history {rec} {r['id']}: {r['value']}")
            elif r.get('id'): ck(False, 'history: id desconocido ' + r['id'])
print(f'{len(T)} equipos · {len(P)} motoristas · {len(D)} pilotos ({sum(tit.values())} titulares) · {len(S)} staff ({len(free)} libres) · {len(X)} patrocinadores')
print('\n'.join('ERROR ' + b for b in bad) or 'Sin errores'); sys.exit(bool(bad))
