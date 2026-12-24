"""Baja a GEO_SRC y GEO_CACHE las fuentes fijas: ejes de bacinger y TUMFTM, y numeración de curvas de MultiViewer.
Lo demás (OpenF1, Overpass, Overture, DEM, WorldCover) lo baja y guarda cada módulo la primera vez que hace falta."""
import io, json, os, sys, time, zipfile
import requests
import axis
from of1 import KEY

s = requests.Session()
s.headers['User-Agent'] = 'circuit-geo-pipeline/1.0'


def get(u):
    r = s.get(u, timeout=120)
    r.raise_for_status()
    return r


def main():
    p = f'{axis.SRC}/bacinger/f1-circuits.geojson'
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p, 'wb').write(get('https://raw.githubusercontent.com/bacinger/f1-circuits/master/f1-circuits.geojson').content)
    p = f'{axis.SRC}/tumftm'
    if not os.path.exists(p + '/racetrack-database-master/tracks'):
        z = zipfile.ZipFile(io.BytesIO(get('https://github.com/TUMFTM/racetrack-database/archive/refs/heads/master.zip').content))
        z.extractall(p, [n for n in z.namelist() if n.endswith('.csv') or n.endswith('LICENSE')])
    os.makedirs(f'{axis.CACHE}/mv', exist_ok=True)
    for c, k in KEY.items():
        fn = f'{axis.CACHE}/mv/{c}.json'
        if os.path.exists(fn):
            continue
        for y in range(2026, 2019, -1):
            r = s.get(f'https://api.multiviewer.app/api/v1/circuits/{k}/{y}', timeout=60)
            time.sleep(.4)
            if r.status_code == 200 and 'corners' in r.text:
                d = r.json(); d['_year'] = y
                json.dump(d, open(fn, 'w'))
                break
        else:
            print(c, 'sin datos en MultiViewer', file=sys.stderr)


if __name__ == '__main__':
    main()
