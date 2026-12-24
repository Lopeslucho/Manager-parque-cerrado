"""OpenF1 (api.openf1.org): posición x,y,z de los autos por sesión. Se usa sólo como patrón de medida
(línea real, altura, meta, sectores, boxes, grilla); en el juego quedan valores derivados."""
from __future__ import annotations
import datetime as dt, json, os, pickle, sys, time
import numpy as np
from overture import _s

API = 'https://api.openf1.org/v1/'
_last = [0.0]


def get(path, cache, tries=8):
    fn = f"{cache}/of1/" + ''.join(c if c.isalnum() else '_' for c in path) + '.json'
    if os.path.exists(fn):
        return json.load(open(fn))
    for i in range(tries):
        time.sleep(max(0, 2.1 - (time.time() - _last[0])))
        _last[0] = time.time()
        try:
            r = _s.get(API + path, timeout=120)
        except Exception:
            time.sleep(5); continue
        if r.status_code == 200:
            os.makedirs(os.path.dirname(fn), exist_ok=True)
            open(fn, 'w').write(r.text)
            return r.json()
        if r.status_code == 404:                       # sin datos: también se recuerda
            os.makedirs(os.path.dirname(fn), exist_ok=True)
            open(fn, 'w').write('[]')
            return []
        time.sleep(8 * (i + 1))
    raise RuntimeError(f'openf1 {path}: {r.status_code} {r.text[:200]}')


KEY = {'imola': 6, 'monza': 39, 'monaco': 22, 'spa': 7, 'albert-park': 10, 'shanghai': 49, 'suzuka': 46, 'bahrain': 63, 'jeddah': 149,
       'miami': 151, 'montreal': 23, 'barcelona': 15, 'red-bull-ring': 19, 'silverstone': 2, 'hungaroring': 4, 'zandvoort': 55,
       'madring': 153, 'baku': 144, 'singapore': 61, 'cota': 9, 'mexico': 65, 'interlagos': 14, 'las-vegas': 152, 'lusail': 150,
       'yas-marina': 70, 'portimao': 147, 'istanbul': 59, 'sepang': 12}


def ts(s):
    d = dt.datetime.fromisoformat(s)
    if d.tzinfo is None:
        d = d.replace(tzinfo=dt.timezone.utc)
    return d.timestamp()


def iso(t):
    return dt.datetime.fromtimestamp(t, dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S')


def sessions(cid, cache, name):
    r = [x for x in get(f'sessions?circuit_key={KEY[cid]}', cache) if x['session_name'] == name and not x.get('is_cancelled')]
    now = time.time()
    return sorted([x for x in r if ts(x['date_end']) < now], key=lambda x: x['date_start'], reverse=True)


def clean(A):
    """Quita la posición fija 'sin dato' que algunas sesiones repiten (lejos de la pista)."""
    if len(A) < 30:
        return A
    u, i, c = np.unique(A[:, 1:3], axis=0, return_inverse=True, return_counts=True)
    m = int(np.argmax(c))
    if c[m] > 8 and len(u) > 5:
        o = np.delete(u, m, 0)
        if np.hypot(*(o - u[m]).T).min() > 60:
            return A[i.ravel() != m]
    return A


def loc(sk, drv, cache, a=None, b=None):
    q = f'location?session_key={sk}&driver_number={drv}' + (f'&date>={iso(a)}&date<={iso(b)}' if a else '')
    r = [p for p in get(q, cache) if p['x'] or p['y'] or p['z']]
    if not r:
        return np.zeros((0, 4))
    A = np.array([(ts(p['date']), p['x'], p['y'], p['z']) for p in r])
    A[:, 1:] /= 10.0
    return clean(A[np.argsort(A[:, 0])])


def race(r, cache):
    out = {}
    laps = get(f"laps?session_key={r['session_key']}", cache)
    l1 = [ts(l['date_start']) for l in laps if l['lap_number'] == 2 and l.get('date_start')]
    g = get(f"starting_grid?session_key={r['session_key']}", cache) or get(f"starting_grid?meeting_key={r['meeting_key']}", cache)
    t2 = [ts(l['date_start']) for l in laps if l['lap_number'] == 1 and l.get('date_start')]
    t0 = min(t2) if t2 else (min(l1) - 95 if l1 else ts(r['date_start']) + 200)
    G = get(f"location?session_key={r['session_key']}&date>={iso(t0 - 45)}&date<={iso(t0 + 20)}", cache)
    if G:
        xy = [(p['x'], p['y']) for p in G]
        md = max(set(xy), key=xy.count)
        o = np.array([q for q in set(xy) if q != md and (q[0] or q[1])])
        if len(o) and np.hypot(*(o - np.array(md)).T).min() > 600:
            G = [p for p in G if (p['x'], p['y']) != md]
    out['grid'] = {'t0': t0, 'rows': [(ts(p['date']), p['driver_number'], p['x'] / 10, p['y'] / 10, p['z'] / 10) for p in G if p['x'] or p['y']],
                   'pos': {x['driver_number']: x['position'] for x in g}, 'year': r['year']}
    dur = lambda p: p.get('pit_duration') or p.get('lane_duration') or 99
    ps = [p for p in get(f"pit?session_key={r['session_key']}", cache) if dur(p) < 45 and p['lap_number'] > 1]
    drv = {d['driver_number']: d['team_name'] for d in get(f"drivers?session_key={r['session_key']}", cache)}
    seen, out['pits'] = {}, []
    for p in sorted(ps, key=dur):
        tm = drv.get(p['driver_number'])
        if seen.get(tm):
            continue
        t = ts(p['date'])
        A = loc(r['session_key'], p['driver_number'], cache, t - 60, t + 60)
        if len(A) >= 60:
            seen[tm] = 1
        out['pits'].append({'team': tm, 't': t, 'dur': dur(p), 'loc': A, 'raw': p})
        if len(out['pits']) > 16:
            break
    return out


_mem = {}


def fetch(cid, cache, nq=6):
    if cid in _mem:
        return _mem[cid]
    fn = f'{cache}/of1-{cid}.pkl'
    if os.path.exists(fn):
        _mem[cid] = pickle.load(open(fn, 'rb'))
        return _mem[cid]
    o = _fetch(cid, cache, nq)
    if o['q'] and len(o['pits']) >= 5:
        pickle.dump(o, open(fn, 'wb'))
    _mem[cid] = o
    return o


def _fetch(cid, cache, nq=6):
    out = {'q': [], 'grid': [], 'pits': []}
    qs = sessions(cid, cache, 'Qualifying')
    if qs:
        q = qs[0]
        laps = [l for l in get(f"laps?session_key={q['session_key']}", cache) if l.get('lap_duration') and l.get('date_start')]
        best = {}
        for l in laps:
            d = l['driver_number']
            if d not in best or l['lap_duration'] < best[d]['lap_duration']:
                best[d] = l
        for d in sorted(best, key=lambda d: best[d]['lap_duration'])[:nq]:
            A = loc(q['session_key'], d, cache)
            ls = sorted([l for l in laps if l['driver_number'] == d], key=lambda l: l['lap_duration'])
            ls = [l for l in ls if l['lap_duration'] < 1.02 * best[d]['lap_duration']][:4]
            out['q'].append({'drv': d, 'loc': A, 'laps': [(ts(l['date_start']), l['lap_duration'], l['duration_sector_1'], l['duration_sector_2'], l['duration_sector_3'], l.get('st_speed')) for l in ls], 'year': q['year']})
    best = None
    for r in sessions(cid, cache, 'Race')[:3]:
        g = race(r, cache)
        ok = sum(len(p['loc']) >= 60 for p in g['pits'])
        g['ok'] = ok
        if best is None or ok > best['ok']:
            best = g
        if ok >= 7:
            break
    if best:
        out['grid'], out['pits'] = best['grid'], best['pits']
    return out


if __name__ == '__main__':
    from axis import CACHE
    for c in (sys.argv[1:] or KEY):
        try:
            o = fetch(c, CACHE)
            print(c, 'Q', [(x['drv'], len(x['loc']), len(x['laps'])) for x in o['q']], 'grid', len(o['grid'] and o['grid']['rows']), 'pits', len(o['pits']), flush=True)
        except Exception as e:
            print(c, 'ERROR', repr(e)[:300], flush=True)
