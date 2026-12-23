"""Elevación: teselas terrarium (AWS/Mapzen/Tilezen) y Copernicus GLO-30 (COG en S3)."""
from __future__ import annotations
import io, math, os
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from overture import http_range, _s, THREADS

T = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
COP = ('https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_{ns}{la:02d}_00_{ew}{lo:03d}_00_DEM/'
       'Copernicus_DSM_COG_10_{ns}{la:02d}_00_{ew}{lo:03d}_00_DEM.tif')


def merc(lon, lat, z):
    n = 256 * 2 ** z
    la = np.radians(lat)
    return (np.asarray(lon) + 180) / 360 * n, (1 - np.log(np.tan(la) + 1 / np.cos(la)) / math.pi) / 2 * n


def _tile(z, x, y, cache):
    fn = f'{cache}/terrarium/{z}-{x}-{y}.png'
    if not os.path.exists(fn):
        r = _s.get(T.format(z=z, x=x, y=y), timeout=60)
        if r.status_code != 200:
            return None
        os.makedirs(os.path.dirname(fn), exist_ok=True)
        open(fn, 'wb').write(r.content)
    a = np.asarray(Image.open(fn).convert('RGB')).astype(np.float64)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def bilinear(A, fx, fy):
    x0 = np.clip(np.floor(fx).astype(int), 0, A.shape[1] - 2)
    y0 = np.clip(np.floor(fy).astype(int), 0, A.shape[0] - 2)
    u = np.clip(fx - x0, 0, 1); v = np.clip(fy - y0, 0, 1)
    return (A[y0, x0] * (1 - u) * (1 - v) + A[y0, x0 + 1] * u * (1 - v)
            + A[y0 + 1, x0] * (1 - u) * v + A[y0 + 1, x0 + 1] * u * v)


def terrarium(lon, lat, cache, z=14):
    lon, lat = np.asarray(lon, float), np.asarray(lat, float)
    px, py = merc(lon, lat, z)
    x0, x1 = int((px.min() - 2) // 256), int((px.max() + 2) // 256)
    y0, y1 = int((py.min() - 2) // 256), int((py.max() + 2) // 256)
    ks = [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
    with ThreadPoolExecutor(THREADS) as ex:
        ts = list(ex.map(lambda k: _tile(z, *k, cache), ks))
    A = np.full(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.nan)
    for (x, y), t in zip(ks, ts):
        if t is not None:
            A[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = t
    return bilinear(A, px - x0 * 256 - .5, py - y0 * 256 - .5)


def copernicus(lon, lat, cache):
    import rasterio
    lon, lat = np.asarray(lon, float), np.asarray(lat, float)
    out = np.full(lon.shape, np.nan)
    for la in range(math.floor(lat.min()), math.floor(lat.max()) + 1):
        for lo in range(math.floor(lon.min()), math.floor(lon.max()) + 1):
            url = COP.format(ns='N' if la >= 0 else 'S', la=abs(la), ew='E' if lo >= 0 else 'W', lo=abs(lo))
            m = (np.floor(lat) == la) & (np.floor(lon) == lo)
            if not m.any():
                continue
            fn = f'{cache}/cop/{la}_{lo}.tif'
            if not os.path.exists(fn):
                os.makedirs(os.path.dirname(fn), exist_ok=True)
                r = _s.get(url, timeout=300)
                if r.status_code != 200:
                    continue
                open(fn, 'wb').write(r.content)
            with rasterio.open(fn) as d:
                A = d.read(1).astype(float)
                iv = ~d.transform
                fx, fy = iv * (lon[m], lat[m])
                out[m] = bilinear(A, np.asarray(fx) - .5, np.asarray(fy) - .5)
    return out
