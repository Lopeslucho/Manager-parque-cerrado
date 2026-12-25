"""Junta las vistas de arboles.py en public/tracks/comun/arboles_{c,n}.webp + arboles.json. Uso: python arboles_atlas.py <carpeta de vistas> [px]"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
D, PX = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 320
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'public/tracks/comun')
ESP = [s for s in ('roble', 'platano', 'alamo', 'pinonero', 'cipres', 'arbusto', 'palmera', 'jaca', 'abeto', 'pino') if os.path.exists(f'{D}/{s}/a-48-3.png')]
COLS = 12; C = np.zeros((len(ESP) * PX, COLS * PX, 4), np.uint8); N = np.zeros((len(ESP) * PX, COLS * PX, 3), np.uint8); info = []
to = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 0) ** (1 / 2.4) - .055)
ld = lambda p: np.asarray(Image.open(p).convert('RGBA').resize((PX, PX), Image.LANCZOS)).astype(np.float32) / 255
for r, s in enumerate(ESP):
    I = json.load(open(f'{D}/{s}/info.json')); info.append(dict(id=s, alto=round(I['alto'], 3), medio=round(I['medio'], 3), capa=r * COLS))
    for k in range(COLS):
        t = f'5-{k}' if k < 8 else f'48-{k - 8}'; c, n, a = (ld(f'{D}/{s}/{q}-{t}.png') for q in 'cna'); al = c[..., 3]
        # el color se extiende hacia afuera: sin halo oscuro en los niveles de detalle
        m = al > .35; ix = ndi.distance_transform_edt(~m, return_distances=False, return_indices=True); rgb = np.clip(c[..., :3], 0, 1)[ix[0], ix[1]]; nn = n[..., :3][ix[0], ix[1]]; ao = ndi.gaussian_filter(np.where(m, a[..., 0], 1), .7)[ix[0], ix[1]]
        y, x = slice(r * PX, (r + 1) * PX), slice(k * PX, (k + 1) * PX); C[y, x, :3] = (to(rgb) * 255 + .5).clip(0, 255); C[y, x, 3] = (al * 255 + .5).clip(0, 255); N[y, x] = np.dstack([nn[..., :2], ao]).clip(0, 1) * 255 + .5
Image.fromarray(C, 'RGBA').save(f'{OUT}/arboles_c.webp', quality=80, alpha_quality=82, method=6, exact=True); Image.fromarray(N).save(f'{OUT}/arboles_n.webp', quality=78, method=6); json.dump(dict(px=PX, cols=COLS, especies=info), open(f'{OUT}/arboles.json', 'w'))
print(ESP, [round(os.path.getsize(f'{OUT}/{f}') / 1024) for f in ('arboles_c.webp', 'arboles_n.webp')], 'KB'); Image.alpha_composite(Image.new('RGBA', (COLS * PX, len(ESP) * PX), (120, 150, 180, 255)), Image.fromarray(C, 'RGBA')).convert('RGB').resize((1920, len(ESP) * 160)).save(f'{D}/atlas.jpg')
