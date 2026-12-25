"""Baja texturas CC0 (Poly Haven, ambientCG) y arma las tiras de suelo del mundo 3D.
Salida: public/tracks/comun/suelo_c.webp (color normalizado a media 0,5 lineal→sRGB) y suelo_n.webp (normal xy + rugosidad).
Uso: python texturas.py <carpeta de descargas>   (Pillow, numpy)
"""
import io, json, os, sys, urllib.request, zipfile
import numpy as np
from PIL import Image
DL = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), '../../public/tracks/comun'); S = 1024
# orden = capa en el shader (src/render/world/materials.ts)
CAPAS = [('ph', 'asphalt_track'), ('acg', 'Grass004'), ('ph', 'gravel_floor_02'), ('ph', 'concrete_wall_008'), ('ph', 'forest_ground_04'), ('ph', 'sandy_gravel')]
UA = {'User-Agent': 'Mozilla/5.0 (texture fetch)'}
def get(url, fn):
    fn = os.path.join(DL, fn)
    if not os.path.exists(fn):
        d = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read(); open(fn, 'wb').write(d)
    return fn
def ph(a):
    j = json.load(open(get(f'https://api.polyhaven.com/files/{a}', a + '.json')))
    im = {}
    for k, names in (('c', ['Diffuse', 'diff', 'col']), ('n', ['nor_gl']), ('r', ['Rough', 'rough']), ('d', ['Displacement', 'disp'])):
        n = next((q for q in names if q in j), None)
        if n: im[k] = Image.open(get(j[n]['1k']['jpg']['url'], f'{a}_{k}.jpg'))
    return im
def acg(a):
    z = zipfile.ZipFile(get(f'https://ambientcg.com/get?file={a}_1K-JPG.zip', a + '.zip')); im = {}
    for n in z.namelist():
        for k, t in (('c', '_Color.'), ('n', '_NormalGL.'), ('r', '_Roughness.'), ('d', '_Displacement.')):
            if t in n: im[k] = Image.open(io.BytesIO(z.read(n)))
    return im
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
C, N = [], []
for src, a in CAPAS:
    im = ph(a) if src == 'ph' else acg(a)
    c = lin(np.asarray(im['c'].convert('RGB').resize((S, S), Image.LANCZOS)) / 255.)
    # quita manchas grandes (se notan al repetir) y deja la media de cada canal en 0,5·tinte
    small = np.asarray(Image.fromarray((np.clip(c, 0, 1) * 255).astype('uint8')).resize((8, 8), Image.BOX).resize((S, S), Image.BICUBIC)) / 255.
    m = c.mean((0, 1)); c = c * (m / np.maximum(small, .01)) ** .8
    tint = m / m.max(); c = c / c.mean((0, 1)) * .32 * tint / tint.mean()
    C.append(srgb(np.clip(c, 0, 1))); n = np.asarray(im['n'].convert('RGB').resize((S, S), Image.LANCZOS)) / 255.
    r = np.asarray(im['r'].convert('L').resize((S, S))) / 255.; N.append(np.dstack([n[..., 0], n[..., 1], r])); print(a, im['c'].size, 'media lineal', m.round(3), 'rug', r.mean().round(2))
sv = lambda A, f, q: Image.fromarray((np.clip(np.vstack(A), 0, 1) * 255 + .5).astype('uint8')).save(os.path.join(OUT, f), quality=q, method=6)
sv(C, 'suelo_c.webp', 80); sv(N, 'suelo_n.webp', 82)
for f in ('suelo_c.webp', 'suelo_n.webp'): print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
