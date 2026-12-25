# arte (imágenes: auto, ambientes, cascos, trofeos, safety car, campus)
**Cola de renders (un solo comando, reanudable, saltea lo hecho, no deja correr dos a la vez):**
`cd /home/user/manager-parque-cerrado && HILOS=2 nohup /tmp/claude-0/s/446207330628/scratchpad/auto3d/venv/bin/python tools/blender/cola.py >> /tmp/claude-0/s/446207330628/scratchpad/arte/cola.log 2>&1 &`
**Estado al cerrar (25/12, 13:21 UTC): la cola está corriendo** (sólo ella; no quedó ninguna prueba mía). Hechas 4 de 107: perfiles de McLaren, Mercedes, Red Bull y Ferrari. Si se corta, el comando de arriba sigue donde quedó.
Orden: 11 perfiles, título, portada, oficina, muro, túnel, nave, 18 cascos, 11 trofeos, directorio, prensa, simulador, montaje; después lo que nadie miró: capas de perfil, AO/normal/máscaras (`public/models`), tres cuartos, garaje, cfd, oficina de tarde y de noche, perfiles de estudio y capas 34.
Cuánto tarda: cada perfil llevó unos 195 s con 2 hilos y pruebas al lado. El total no está medido; a ojo, de 3 a 6 horas con 4 hilos.
Hilos: manda el número escrito en `/tmp/claude-0/s/446207330628/scratchpad/arte/hilos` (quedó en 4, vale desde la próxima imagen). Si vuelve a trabajar otro agente: `echo 2 >` a ese archivo, sin frenar la cola.
Estado: mismo comando con `--lista`. Filtrar: `--solo=ambientes/`. Repetir: `--rehacer=ferrari-side`. Escribe webp en `public/img` y los `index.json` de `car`, `ambientes`, `cascos`, `trofeos`; el juego las toma solas. Si está congelada (la freno mientras pruebo): `/tmp/claude-0/s/446207330628/scratchpad/arte/pausa.sh cont`.
Si `/tmp` se borró: venv con `bpy==5.3.1 numpy pillow scipy fonttools brotli` (Python 3.13), `python tools/blender/bajar.py` (CC0 de Poly Haven) y las fuentes Archivo a ttf en `TMP/cache/archivo-{normal,italic}.ttf` (de `node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-*.woff2` con fontTools, `flavor=None`). `ARTE_TMP` cambia la carpeta temporal.
## Guiones (tools/blender)
- `librea.py`: libreas por posición 3D en UV0 (11 equipos en `equipo()`, los 8 patrones del juego en `patron()`), leyendas con patrocinadores ficticios, juntas y tornillos. `hornear.py`: AO, mapa normal y máscaras por equipo.
- `autos.py`: render del auto (side, 34, studio, title, capa). `portada.py`: escena de la portada.
- `taller.py`: caja de herramientas. `ambientes.py` y `ambientes2.py`: escenas (exposición automática, ajuste fino en `EXPO`). `pistaviva.py`: vista de pista para pantallas. Prueba: `/tmp/claude-0/s/446207330628/scratchpad/arte/amb.sh <hoja> 760 28 oficina:dia muro` → `t/hoja_<hoja>.jpg`.
- `cascos.py` (base + 8 patrones por capas, mirados: bien), `trofeos.py` (11 piezas, miradas: bien; al de podio se le cambiaron las piezas flotantes por aros, mirado).
- `librea.py --control`: avisa qué leyenda cae sobre dos colores. Correlo cada vez que toques una decoración. Lo único que queda es el alerón trasero de Cadillac, partido al medio a propósito (blanco y negro). Si cambia el guion, las texturas se repintan solas.
- `safetycar.py` + `pack_sc.mjs` → `public/models/safetycar.glb` (200 KB). Falta la línea en `src/render/world/safetycar.ts`: está en PENDIENTES.
## Conectado en la interfaz
- `src/ui/kit/ambiente.tsx`: foto detrás del título de cada pantalla (tabla `LUGAR`; `ALTO` es la altura del recorte). `indice.ts` (`useImagenes`): lee el `index.json` de cada carpeta, así no se pide nada que falte.
- `tenido.ts`: tiñe renders por capas. `f1.tsx`: `CarImage` y `HelmetAvatar` los usan; sin archivo, sigue el dibujo. `logros/Trofeo.tsx`: usa los renders de `img/trofeos`.
## Falta, en orden
1. Mirar los finales a medida que salen de la cola y repetir los flojos con `--rehacer=`. Vistos y bien: McLaren y Mercedes finales; en baja, los otros equipos salvo Red Bull y Ferrari con las leyendas corregidas, título, portada, cascos teñidos, trofeos, oficina de día, muro, túnel, nave, directorio, simulador, montaje, garaje y cfd. Hay que mirar: Red Bull y Ferrari finales, Audi (leyendas ahora blancas sobre rojo), prensa (se bajó la luz; sólo se vio en la captura de pantalla), simulador (se corrigió el color de la goma en la pista), oficina de tarde y noche, AO/normal/máscaras, capas del auto propio, tres cuartos y estudio.
2. `titulo.webp` ya está conectado en `src/ui/screens/titulo` (con la prueba en baja se ve bien): aparece solo cuando la cola lo saque. Falta verlo con el auto 3D encima en un navegador con WebGL.
3. Capturas con las imágenes finales en 1440, 1920 y 390, y consola limpia. Hasta ahora, a 1440 y con pruebas en baja: título, escritorio, fábrica, directorio, desarrollo, finanzas, prensa y logros, sin errores de consola.
4. Mirar el auto propio y los cascos teñidos dentro del juego; `safetycar.glb` en three.js.
5. Comparar contra fotos reales (no se hizo) y medir el peso de `public/img` (tope 25 MB).
6. Campus en 3D (punto 5 del pedido): sin empezar.
## Trampas
- `cola.log` marca `FALLA` con el error y sigue con la próxima; al volver a correr la cola, la reintenta.
- No relances con `--rehacer=` si no querés borrar: borra la imagen antes de rehacerla, y mientras tanto el juego muestra el dibujo.
- Al cambiar una escena, la imagen vieja queda: hay que pedirla con `--rehacer=`. La cola lee cada guion al arrancar cada imagen, pero su lista de trabajos sólo al arrancar ella.
- Las pruebas que corren junto con la cola le sacan procesador: cada perfil pasa de unos 2,5 a 12 minutos.
