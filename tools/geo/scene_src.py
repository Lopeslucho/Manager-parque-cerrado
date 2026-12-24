"""Descarga y caché de las fuentes de la escena (Overture, OSM, WorldCover, DEM) por circuito."""
from __future__ import annotations
import json, math, os, pickle, sys
import numpy as np
import axis, dem, osm, overture as ov
from build_track import OUT

NEAR = 1500      # m más allá del bbox de pista: escena cercana
FAR = 11000      # m de semilado: horizonte


def load(cid):
    J = json.load(open(f'{OUT}/{cid}/track.json'))
    g = J['geo']
    return J, axis.Proj(g['lat0'], g['lon0'], g['scale'])


def boxes(J):
    x0, z0, x1, z1 = J['bbox']
    h = max(x1 - x0, z1 - z0) / 2 + NEAR
    h = math.ceil(max(h, 2500) / 50) * 50
    return h


def ll_box(pr, h):
    lon, lat = pr.inv(np.array([-h, h, h, -h, 0, 0]), np.array([-h, -h, h, h, h, -h]))
    return float(min(lon)), float(min(lat)), float(max(lon)), float(max(lat))


OV = {
    'building': ('theme=buildings/type=building', ['id', 'height', 'num_floors', 'subtype', 'class', 'names', 'roof_shape', 'roof_color', 'facade_color', 'roof_material', 'is_underground', 'geometry']),
    'water': ('theme=base/type=water', ['id', 'subtype', 'class', 'names', 'geometry']),
    'segment': ('theme=transportation/type=segment', ['id', 'subtype', 'class', 'subclass', 'names', 'geometry', 'road_flags', 'level_rules', 'width_rules']),
    'infra': ('theme=base/type=infrastructure', ['id', 'subtype', 'class', 'names', 'height', 'surface', 'source_tags', 'geometry']),
    'landuse': ('theme=base/type=land_use', ['id', 'subtype', 'class', 'names', 'surface', 'geometry']),
    'land': ('theme=base/type=land', ['id', 'subtype', 'class', 'names', 'geometry']),
}


def overture(cid, pr, h):
    fn = f'{axis.CACHE}/ov-{cid}.pkl'
    if os.path.exists(fn):
        return pickle.load(open(fn, 'rb'))
    bb = ll_box(pr, h)
    out = {k: ov.query(t, bb, cols, axis.CACHE) for k, (t, cols) in OV.items()}
    out['waterfar'] = ov.query(OV['water'][0], ll_box(pr, FAR), ['id', 'subtype', 'class', 'geometry'], axis.CACHE)
    pickle.dump(out, open(fn, 'wb'))
    return out


def osm_near(cid, pr, J):
    x0, z0, x1, z1 = J['bbox']
    m = 1000
    lon, lat = pr.inv(np.array([x0 - m, x1 + m, x0 - m, x1 + m]), np.array([-z0 + m, -z0 + m, -z1 - m, -z1 - m]))
    b = f'{min(lat):.6f},{min(lon):.6f},{max(lat):.6f},{max(lon):.6f}'
    q = (f'[out:json][timeout:180];(way["building"="grandstand"]({b});relation["building"="grandstand"]({b});way["leisure"="bleachers"]({b});'
         f'way["building"="bleachers"]({b});way["man_made"="grandstand"]({b});way["tourism"="grandstand"]({b});'
         f'node["natural"="tree"]({b});way["natural"="tree_row"]({b});way["man_made"~"pier|tower|breakwater|bridge|groyne"]({b});node["man_made"~"tower|mast|crane"]({b});'
         f'way["bridge"]["highway"]({b});way["tunnel"]["highway"]({b});way["attraction"]({b});node["attraction"]({b});way["tourism"="attraction"]({b});'
         f'way["roller_coaster"]({b});way["leisure"="marina"]({b});way["barrier"~"wall|fence|guard_rail|retaining_wall|city_wall"]({b});'
         f'way["natural"~"sand|scrub|heath|wood|beach|bare_rock"]({b});way["landuse"~"forest|grass"]({b});way["surface"~"gravel|sand|fine_gravel|artificial_turf"]["highway"!~"."]({b});'
         f'way["amenity"="parking"]({b});way["area:highway"]({b});way["raceway"]({b});way["leisure"="track"]({b});'
         f'node["tourism"="viewpoint"]({b});way["aeroway"="helipad"]({b});node["aeroway"="helipad"]({b}););out geom tags;')
    return osm.q(f'{cid}-near', q, axis.CACHE)


def worldcover(pr, h, n):
    """Clases ESA WorldCover 2021 en grilla n×n (fila 0 = norte) del cuadro ±h."""
    import rasterio
    from rasterio.env import Env
    c = (np.arange(n) + .5) / n * 2 * h - h
    E, N = np.meshgrid(c, -c)
    lon, lat = pr.inv(E.ravel(), N.ravel())
    lon, lat = np.asarray(lon), np.asarray(lat)
    out = np.zeros(n * n, np.uint8)
    for la in {math.floor(v / 3) * 3 for v in (lat.min(), lat.max())}:
        for lo in {math.floor(v / 3) * 3 for v in (lon.min(), lon.max())}:
            m = (np.floor(lat / 3) * 3 == la) & (np.floor(lon / 3) * 3 == lo)
            if not m.any():
                continue
            t = f"{'N' if la >= 0 else 'S'}{abs(la):02d}{'E' if lo >= 0 else 'W'}{abs(lo):03d}"
            url = f'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{t}_Map.tif'
            with Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MAX_RETRY=4, GDAL_HTTP_RETRY_DELAY=2, CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt'):
                with rasterio.open('/vsicurl/' + url) as d:
                    iv = ~d.transform
                    c0, r0 = iv * (lon[m].min(), lat[m].max()); c1, r1 = iv * (lon[m].max(), lat[m].min())
                    from rasterio.windows import Window
                    w = Window(int(c0) - 1, int(r0) - 1, int(c1 - c0) + 3, int(r1 - r0) + 3)
                    A = d.read(1, window=w, boundless=True, fill_value=0)
                    cc, rr = iv * (lon[m], lat[m])
                    out[m] = A[np.clip((np.asarray(rr) - w.row_off).astype(int), 0, A.shape[0] - 1), np.clip((np.asarray(cc) - w.col_off).astype(int), 0, A.shape[1] - 1)]
    return out.reshape(n, n)


def dem_grid(pr, h, n):
    """Alturas Copernicus (o terrarium) en nodos de una grilla n×n que cubre ±h (fila 0 = norte)."""
    c = np.linspace(-h, h, n)
    E, N = np.meshgrid(c, -c)
    lon, lat = pr.inv(E.ravel(), N.ravel())
    lon, lat = np.asarray(lon), np.asarray(lat)
    z = dem.copernicus(lon, lat, axis.CACHE)
    if np.isnan(z).any():
        t = dem.terrarium(lon, lat, axis.CACHE, 13 if h < 8000 else 11)
        z = np.where(np.isnan(z), t, z)
    return z.reshape(n, n)


if __name__ == '__main__':
    import collections, time
    for cid in sys.argv[1:]:
        t = time.time()
        try:
            J, pr = load(cid)
            h = boxes(J)
            o = overture(cid, pr, h)
            print(cid, 'h', h, {k: len(v) for k, v in o.items()}, round(time.time() - t), 's', flush=True)
            e = osm_near(cid, pr, J)
            cnt = collections.Counter()
            for q in e:
                g = q.get('tags', {})
                for k in ('building', 'leisure', 'natural', 'man_made', 'attraction', 'barrier', 'tourism', 'bridge', 'raceway', 'landuse', 'surface', 'amenity'):
                    if k in g:
                        cnt[k + '=' + g[k]] += 1; break
            print('   osm', len(e), dict(cnt.most_common(26)), flush=True)
            wc = worldcover(pr, h, 512); dg = dem_grid(pr, h, 257); dem_grid(pr, FAR, 129)
            print('   wc', dict(zip(*[a.tolist() for a in np.unique(wc, return_counts=True)])), 'dem', round(np.nanmin(dg), 1), round(np.nanmax(dg), 1), round(time.time() - t), 's', flush=True)
        except Exception as ex:
            import traceback; print(cid, 'ERROR'); traceback.print_exc()
