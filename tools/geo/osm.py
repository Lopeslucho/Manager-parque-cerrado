"""OpenStreetMap vía Overpass: ejes highway=raceway, boxes, tribunas, árboles, barreras (ODbL)."""
from __future__ import annotations
import json, os, sys, time
from overture import _s

HOSTS = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
         'https://overpass.private.coffee/api/interpreter']
UA = {'User-Agent': 'circuit-geo-pipeline/1.0'}


def q(name, query, cache, tries=9):
    fn = f'{cache}/osm/{name}.json'
    if os.path.exists(fn):
        return json.load(open(fn))['elements']
    err = ''
    for i in range(tries):
        h = HOSTS[i % len(HOSTS)]
        try:
            r = _s.post(h, data={'data': query}, headers=UA, timeout=240)
            if r.status_code == 200 and r.text.lstrip().startswith('{'):
                d = r.json()
                if not (d.get('remark') or '').startswith('runtime error'):
                    os.makedirs(f'{cache}/osm', exist_ok=True)
                    open(fn, 'w').write(r.text)
                    time.sleep(1)
                    return d['elements']
                err = d['remark']
            else:
                err = f'{r.status_code} {r.text[:100]}'
        except Exception as e:
            err = repr(e)[:150]
        time.sleep(3 + 3 * i)
    raise RuntimeError(f'overpass {name}: {err}')


def raceway(cid, bb, cache):
    """bb = (lat0, lon0, lat1, lon1)"""
    b = ','.join(f'{v:.6f}' for v in bb)
    return q(f'{cid}-race', f'[out:json][timeout:120];(way["highway"="raceway"]({b});way["raceway"]({b});node["raceway"]({b});'
             f'node["highway"="raceway"]({b});way["service"="pit_lane"]({b});relation["type"="circuit"]({b});relation["route"="racetrack"]({b}););out geom tags;', cache)


if __name__ == '__main__':
    import axis
    from circuits import BAC
    for c in (sys.argv[1:] or BAC):
        p = axis.bacinger(BAC[c])
        m = .004
        try:
            r = raceway(c, (p[:, 1].min() - m, p[:, 0].min() - m, p[:, 1].max() + m, p[:, 0].max() + m), axis.CACHE)
            print(c, len(r), sum(len(e.get('geometry', [])) for e in r), sorted({(e.get('tags') or {}).get('name') or '-' for e in r})[:14], flush=True)
        except Exception as e:
            print(c, 'ERROR', e, flush=True)
