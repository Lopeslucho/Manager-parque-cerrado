"""Arma public/tracks/index.json a partir de los track.json que existan."""
import json, os, sys
import numpy as np
from build_track import OUT
from circuits import C, BAC


def main():
    out = []
    for cid in BAC:
        fn = f'{OUT}/{cid}/track.json'
        if not os.path.exists(fn):
            continue
        J = json.load(open(fn))
        x, z = np.array(J['x']), np.array(J['z'])
        w, h = np.ptp(x), np.ptp(z)
        k = 96 / max(w, h)
        ox, oy = 50 - (x.min() + x.max()) / 2 * k, 50 - (z.min() + z.max()) / 2 * k
        P = np.c_[x * k + ox, z * k + oy]
        m = 200
        I = np.unique(np.round(np.linspace(0, J['n'], m, endpoint=False)).astype(int))
        # sumar puntos donde hay curva cerrada
        kk = np.abs(J['k'])
        I = np.unique(np.r_[I, np.where(kk > 1 / 45)[0][::2]])
        d = 'M' + 'L'.join(f'{a:.1f},{b:.1f}' for a, b in P[I]) + 'Z'
        at = lambda s: [round(float(v), 2) for v in P[int(s / J['ds']) % J['n']]]
        by = sum(os.path.getsize(f'{OUT}/{cid}/{f}') for f in os.listdir(f'{OUT}/{cid}'))
        out.append(dict(id=cid, name=C[cid].get('name', cid), lengthM=J['lengthM'], elevation=J['maxY'], corners=len(J['corners']), clockwise=J['clockwise'],
                        bytes=by, outline=d, vb=[0, 0, 100, 100], start=[*at(0), round(J['start']['heading'], 4)],
                        sectors=[at(J['sectors'][0]), at(J['sectors'][1])], cornersXY=[[c['n'], *at(c['s'])] for c in J['corners']]))
    json.dump(out, open(f'{OUT}/index.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    print(len(out), 'circuitos en index.json', os.path.getsize(f'{OUT}/index.json') // 1024, 'KB')


if __name__ == '__main__':
    main()
