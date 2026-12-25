# arte (imágenes: auto, ambientes, cascos, trofeos, safety car, campus)
**Cola de renders (un solo comando, reanudable, saltea lo hecho, no deja correr dos a la vez):**
`cd /home/user/manager-parque-cerrado && HILOS=2 nohup /tmp/claude-0/s/446207330628/scratchpad/auto3d/venv/bin/python tools/blender/cola.py >> /tmp/claude-0/s/446207330628/scratchpad/arte/cola.log 2>&1 &`
**Estado (25/12, agente `visual`):** revisados en hojas los perfiles, tres cuartos, ambientes, cascos, trofeos, capas de perfil, AO, normal y máscaras: bien. Los únicos flojos eran `oficina-tarde` y `oficina-noche` (iguales a la de día): guion corregido, se rehacen con `--rehacer=ambientes/oficina-tarde --rehacer=ambientes/oficina-noche`.
Cuánto tarda con 2 hilos y otro agente midiendo: perfil 200 s, capa 34 unos 350 s.
Hilos: manda el número escrito en `/tmp/claude-0/s/446207330628/scratchpad/arte/hilos` (quedó en 4, vale desde la próxima imagen). Si vuelve a trabajar otro agente: `echo 2 >` a ese archivo, sin frenar la cola.
Estado: mismo comando con `--lista`. Filtrar: `--solo=ambientes/`. Repetir: `--rehacer=ferrari-side`. Escribe webp en `public/img` y los `index.json` de `car`, `ambientes`, `cascos`, `trofeos`; el juego las toma solas. Si está congelada (la freno mientras pruebo): `/tmp/claude-0/s/446207330628/scratchpad/arte/pausa.sh cont`.
Si `/tmp` se borró: venv con `bpy==5.3.1 numpy pillow scipy fonttools brotli` (Python 3.13), `python tools/blender/bajar.py` (CC0 de Poly Haven) y las fuentes Archivo a ttf en `TMP/cache/archivo-{normal,italic}.ttf` (de `node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-*.woff2` con fontTools, `flavor=None`). `ARTE_TMP` cambia la carpeta temporal.
## Guiones (tools/blender)
- `librea.py`: libreas por posición 3D en UV0 (11 equipos en `equipo()`, los 8 patrones del juego en `patron()`), leyendas con patrocinadores ficticios, juntas y tornillos. `hornear.py`: AO, mapa normal y máscaras por equipo.
- `autos.py`: render del auto (side, 34, studio, title, capa). `portada.py`: escena de la portada.
- `taller.py`: caja de herramientas. `ambientes.py` y `ambientes2.py`: escenas (exposición automática, ajuste fino en `EXPO`). `pistaviva.py`: vista de pista para pantallas. Prueba: `/tmp/claude-0/s/446207330628/scratchpad/arte/amb.sh <hoja> 760 28 oficina:dia muro` → `t/hoja_<hoja>.jpg`.
- `cascos.py` (base + 8 patrones por capas, mirados: bien), `trofeos.py` (11 piezas, miradas: bien; al de podio se le cambiaron las piezas flotantes por aros, mirado).
- `librea.py --control`: avisa qué leyenda cae sobre dos colores. Correlo cada vez que toques una decoración. Lo único que queda es el alerón trasero de Cadillac, partido al medio a propósito (blanco y negro). Si cambia el guion, las texturas se repintan solas.
- `safetycar.py` + `pack_sc.mjs` → `public/models/safetycar.glb` (200 KB). Lo carga `src/render/world/safetycar.ts`.
## Conectado en la interfaz
- `src/ui/kit/ambiente.tsx`: foto detrás del título de cada pantalla (tabla `LUGAR`; `ALTO` es la altura del recorte). `indice.ts` (`useImagenes`): lee el `index.json` de cada carpeta, así no se pide nada que falte.
- `tenido.ts`: tiñe renders por capas. `f1.tsx`: `CarImage` y `HelmetAvatar` los usan; sin archivo, sigue el dibujo. `logros/Trofeo.tsx`: usa los renders de `img/trofeos`.
- `ambiente.tsx`: la oficina sigue el reloj de quien juega (día, tarde desde las 17, noche desde las 20).
- En 3D: `src/render/cars/decoracion.ts` (decoración, leyendas y acabado de cada equipo) + máscaras de `public/models/liveries`; el auto propio usa el diseño y los patrocinadores del jugador.
## Mirado en el juego (25/12)
A 1440, 1920 y 390 con las imágenes finales: título, escritorio, fábrica, prensa, logros, desarrollo, pilotos y auto propio. Texto legible, sin desbordes, consola limpia.
## Falta
1. Comparar contra fotos reales (no se hizo).
2. El auto del título y de «Cargar» sale siempre con el diseño «flecha» en equipos propios (línea en PENDIENTES).
## Trampas
- `cola.log` marca `FALLA` con el error y sigue con la próxima; al volver a correr la cola, la reintenta.
- No relances con `--rehacer=` si no querés borrar: borra la imagen antes de rehacerla, y mientras tanto el juego muestra el dibujo.
- Al cambiar una escena, la imagen vieja queda: hay que pedirla con `--rehacer=`. La cola lee cada guion al arrancar cada imagen, pero su lista de trabajos sólo al arrancar ella.
- Las pruebas que corren junto con la cola le sacan procesador: cada perfil pasa de unos 2,5 a 12 minutos.
