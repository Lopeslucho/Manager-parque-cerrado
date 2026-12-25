# arte (imágenes: auto, ambientes, cascos, trofeos, safety car, campus)
**Cola de renders (un solo comando, reanudable, saltea lo hecho, no deja correr dos a la vez):**
`cd /home/user/manager-parque-cerrado && HILOS=2 nohup /tmp/claude-0/s/446207330628/scratchpad/auto3d/venv/bin/python tools/blender/cola.py > /tmp/claude-0/s/446207330628/scratchpad/arte/cola.log 2>&1 &`
Ver estado: mismo comando con `--lista`. Filtrar: `--solo=ambientes/`. Repetir una imagen: `--rehacer=ferrari-side`. Escribe webp directo en `public/img` y actualiza `public/img/car/index.json`; el juego las toma solas.
Si `/tmp` se borró: venv con `bpy==5.3.1 numpy pillow scipy fonttools brotli` (Python 3.13), `python tools/blender/bajar.py` (CC0 de Poly Haven) y las fuentes Archivo pasadas a ttf (`librea.py` las espera en `TMP/cache/archivo-{normal,italic}.ttf`; salen de `node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-*.woff2` con fontTools, `flavor=None`). `ARTE_TMP` cambia la carpeta temporal.
## Guiones (tools/blender)
- `librea.py`: libreas por posición 3D en UV0 (11 equipos en `equipo()`, los 8 patrones del juego en `patron()`), leyendas, relieve de juntas y tornillos.
- `autos.py`: render del auto (side, 34, studio, title, capa). `portada.py`: escena de la portada.
- `taller.py`: caja de herramientas de ambientes. `ambientes.py` y `ambientes2.py`: las escenas. Prueba rápida: `/tmp/claude-0/s/446207330628/scratchpad/arte/amb.sh <hoja> 760 28 oficina:dia muro` → `t/hoja_<hoja>.jpg`.
