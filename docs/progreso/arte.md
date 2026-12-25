# arte (imágenes: auto, ambientes, cascos, trofeos, safety car, campus)
**Cola de renders (un solo comando, reanudable, saltea lo hecho, no deja correr dos a la vez):**
`cd /home/user/manager-parque-cerrado && HILOS=2 nohup /tmp/claude-0/s/446207330628/scratchpad/auto3d/venv/bin/python tools/blender/cola.py >> /tmp/claude-0/s/446207330628/scratchpad/arte/cola.log 2>&1 &`
Estado: mismo comando con `--lista`. Filtrar: `--solo=ambientes/`. Repetir: `--rehacer=ferrari-side`. Escribe webp en `public/img` y los `index.json` de `car`, `ambientes`, `cascos`, `trofeos`; el juego las toma solas. Si está congelada (la freno mientras pruebo): `/tmp/claude-0/s/446207330628/scratchpad/arte/pausa.sh cont`.
Si `/tmp` se borró: venv con `bpy==5.3.1 numpy pillow scipy fonttools brotli` (Python 3.13), `python tools/blender/bajar.py` (CC0 de Poly Haven) y las fuentes Archivo a ttf en `TMP/cache/archivo-{normal,italic}.ttf` (de `node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-*.woff2` con fontTools, `flavor=None`). `ARTE_TMP` cambia la carpeta temporal.
## Guiones (tools/blender)
- `librea.py`: libreas por posición 3D en UV0 (11 equipos en `equipo()`, los 8 patrones del juego en `patron()`), leyendas con patrocinadores ficticios, juntas y tornillos. `hornear.py`: AO, mapa normal y máscaras por equipo.
- `autos.py`: render del auto (side, 34, studio, title, capa). `portada.py`: escena de la portada.
- `taller.py`: caja de herramientas. `ambientes.py` y `ambientes2.py`: escenas (exposición automática, ajuste fino en `EXPO`). `pistaviva.py`: vista de pista para pantallas. Prueba: `/tmp/claude-0/s/446207330628/scratchpad/arte/amb.sh <hoja> 760 28 oficina:dia muro` → `t/hoja_<hoja>.jpg`.
- `cascos.py` (base + 8 patrones por capas), `trofeos.py` (8 piezas): escritos, sin mirar.
## Conectado en la interfaz (src/ui/kit)
`ambiente.tsx` (foto detrás del título de cada pantalla, tabla `LUGAR`), `tenido.ts` (tiñe renders por capas: auto propio y cascos), `f1.tsx` (`CarImage` y `HelmetAvatar` los usan; sin archivo, sigue el dibujo).
