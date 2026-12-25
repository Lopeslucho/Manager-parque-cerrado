import sys
from PIL import Image, ImageDraw
# hoja.py salida.jpg cols ancho fondo archivos...
out, cols, w, bg = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
fs = sys.argv[5:]; ims = []
for f in fs:
    im = Image.open(f).convert('RGBA'); h = round(im.height * w / im.width); im = im.resize((w, h), Image.LANCZOS); ims.append((f, im))
rows = [ims[i:i+cols] for i in range(0, len(ims), cols)]; H = sum(max(i.height for _, i in r) + 4 for r in rows)
S = Image.new('RGB', (cols * (w + 4), H), bg); y = 0; d = ImageDraw.Draw(S)
for r in rows:
    for k, (f, im) in enumerate(r):
        S.paste(im, (k * (w + 4), y), im); d.text((k * (w + 4) + 6, y + 4), f.split('/')[-1], fill='#fff', stroke_width=2, stroke_fill='#000')
    y += max(i.height for _, i in r) + 4
S.save(out, quality=86); print(S.size)
