"""Lectura selectiva de Overture Maps (GeoParquet en S3 público) sin DuckDB.

Se bajan sólo los pies de los archivos (una vez, quedan en caché), se arma un índice de
bbox por row group y después se piden por HTTP Range las columnas de los grupos que tocan
el recuadro pedido.
"""
from __future__ import annotations
import io, os, pickle, re, struct, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import pyarrow as pa
import pyarrow.parquet as pq
import requests

BASE = 'https://overturemaps-us-west-2.s3.amazonaws.com/'
RELEASE = os.environ.get('OVERTURE_RELEASE', '2026-12-16.0')
THREADS = 3
_s = requests.Session()


def http_range(url: str, a: int, b: int, tries: int = 5) -> bytes:
    for i in range(tries):
        try:
            r = _s.get(url, headers={'Range': f'bytes={a}-{b}'}, timeout=90)
            if r.status_code in (200, 206):
                return r.content
            if r.status_code in (403, 404):
                r.raise_for_status()
        except (requests.ConnectionError, requests.Timeout):
            pass
        time.sleep(1.5 * (i + 1))
    raise RuntimeError(f'no pude bajar {url} [{a}-{b}]')


def ls(prefix: str) -> list[tuple[str, int]]:
    out, tok = [], None
    while True:
        p = {'list-type': 2, 'prefix': prefix}
        if tok:
            p['continuation-token'] = tok
        r = _s.get(BASE, params=p, timeout=60)
        r.raise_for_status()
        out += [(k, int(z)) for k, z in re.findall(r'<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>', r.text)]
        m = re.search(r'<NextContinuationToken>([^<]+)', r.text)
        if not m:
            return out
        tok = m.group(1).replace('&amp;', '&')


class Sparse(io.RawIOBase):
    """Archivo de sólo lectura armado con pedazos descargados."""

    def __init__(self, size: int):
        self.size, self.pos, self.parts = size, 0, []

    def add(self, off: int, data: bytes):
        self.parts.append((off, data))

    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.pos

    def seek(self, o, w=0):
        self.pos = o if w == 0 else (self.pos + o if w == 1 else self.size + o)
        return self.pos

    def read(self, n=-1):
        if n < 0:
            n = self.size - self.pos
        a = self.pos
        for off, d in self.parts:
            if off <= a and a + n <= off + len(d):
                self.pos += n
                return d[a - off:a - off + n]
        raise IOError(f'rango sin bajar {a}+{n}')

    def readinto(self, b):
        d = self.read(len(b))
        b[:len(d)] = d
        return len(d)


def _footer(k: str, z: int) -> bytes:
    tail = http_range(BASE + k, max(0, z - 700_000), z - 1)
    n = struct.unpack('<I', tail[-8:-4])[0]
    if n + 8 > len(tail):
        tail = http_range(BASE + k, z - 8 - n, z - 1)
    return tail[-(n + 8):]


def index(theme_type: str, cache: str) -> dict:
    """{'files': [(key,size)], 'fi': int[], 'rg': int[], 'bbox': float[n,4]}"""
    os.makedirs(f'{cache}/overture', exist_ok=True)
    fn = f"{cache}/overture/{RELEASE}-{theme_type.replace('/', '_').replace('=', '-')}.idx"
    if os.path.exists(fn):
        return pickle.load(open(fn, 'rb'))
    files = [f for f in ls(f'release/{RELEASE}/{theme_type}/') if f[0].endswith('.parquet')]
    with ThreadPoolExecutor(THREADS) as ex:
        feet = list(ex.map(lambda f: _footer(*f), files))
    fi, rg, bb = [], [], []
    for i, ft in enumerate(feet):
        md = pq.read_metadata(io.BytesIO(b'PAR1' + ft))
        names = [md.schema.column(j).path for j in range(md.num_columns)]
        ix = [names.index(f'bbox.{c}') for c in ('xmin', 'ymin', 'xmax', 'ymax')]
        for g in range(md.num_row_groups):
            r = md.row_group(g)
            st = [r.column(j).statistics for j in ix]
            fi.append(i); rg.append(g)
            bb.append([st[0].min, st[1].min, st[2].max, st[3].max])
    d = {'files': files, 'feet': feet, 'fi': np.array(fi), 'rg': np.array(rg), 'bbox': np.array(bb)}
    pickle.dump(d, open(fn, 'wb'))
    return d


def query(theme_type: str, bbox, columns: list[str], cache: str) -> list[dict]:
    """Filas cuyo bbox toca `bbox` = (lon0, lat0, lon1, lat1). `columns` son columnas raíz."""
    ix = index(theme_type, cache)
    b = ix['bbox']
    hit = np.where((b[:, 0] <= bbox[2]) & (b[:, 2] >= bbox[0]) & (b[:, 1] <= bbox[3]) & (b[:, 3] >= bbox[1]))[0]
    cols = list(dict.fromkeys(columns + ['bbox']))

    def one(h):
        i, g = int(ix['fi'][h]), int(ix['rg'][h])
        k, z = ix['files'][i]
        ft = ix['feet'][i]
        md = pq.read_metadata(io.BytesIO(b'PAR1' + ft))
        r = md.row_group(g)
        rng = []
        for j in range(r.num_columns):
            c = r.column(j)
            if c.path_in_schema.split('.')[0] in cols:
                o = c.data_page_offset
                if c.dictionary_page_offset:
                    o = min(o, c.dictionary_page_offset)
                rng.append([o, o + c.total_compressed_size])
        rng.sort()
        mer = [rng[0]]
        for a, e in rng[1:]:
            if a - mer[-1][1] < 300_000:
                mer[-1][1] = max(e, mer[-1][1])
            else:
                mer.append([a, e])
        sp = Sparse(z)
        sp.add(z - len(ft), ft)
        for a, e in mer:
            sp.add(a, http_range(BASE + k, a, e - 1))
        t = pq.ParquetFile(sp, metadata=md, pre_buffer=False).read_row_group(g, columns=cols, use_threads=False)
        bbx = t.column('bbox').combine_chunks()
        f = lambda n: np.asarray(bbx.field(n))
        m = (f('xmin') <= bbox[2]) & (f('xmax') >= bbox[0]) & (f('ymin') <= bbox[3]) & (f('ymax') >= bbox[1])
        return t.filter(pa.array(m)).to_pylist()

    out = []
    with ThreadPoolExecutor(THREADS) as ex:
        for rows in ex.map(one, hit):
            out += rows
    return out
