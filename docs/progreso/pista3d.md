# pista3d — mundo 3D de los circuitos (src/render/{world,core,geo})

**Hecho** (25/12/2026)
- `core/`: motor (`RenderEngine`: niveles, resolución dinámica, posproceso N8AO + bloom + SMAA + revelado AgX propio), sol y sombras (3 cascadas en un atlas, centradas en lo que mira la cámara), cielo propio (atmósfera física + nubes volumétricas horneadas a cubo HDR por partes).
- `world/`: `corridor` (barreras, escapatorias, pianos, boxes), `cameraSpots` (41-57 por circuito), malla de pista, materiales (asfalto, suelo, pianos, boxes), `arch` (material único de lo construido + atlas de 32 marcas ficticias), `barriers`, `pit`, `stands`, `props`, `terrain`, y `TrackWorld` que arma todo.
- Prueba: `tools/render/world.html`; varias cámaras con una sola carga: `node tools/render/world.mjs <carpeta> "id=monza&q=media" nombre "s=820&d=-24&h=7&at=70&fov=40" …`

- `src/render/index.ts`: `RaceView` andando con `FakeSession` (TV, a bordo, persecución y helicóptero mirados). 
- `world/fx.ts`: agua, humo, tierra, chispas, lluvia que cae y huellas (mirado con lluvia en Spa).
- Prueba con autos: `PAGE=tools/render/race.html node tools/render/world.mjs <carpeta> "id=monza&q=media" r1 "cam=tv&t=8" r2 "cam=onboard&auto=3&t=6"`.

## Cómo lo monta `carrera`
```ts
const { RaceView, optionsFor, CAMERA_MODES } = await import('@render/index');          // import diferido: pesa
const view = await RaceView.create(canvas, optionsFor(cfg, teams, drivers, { event: 'Gran Premio de Italia' }), (p) => setCarga(p));
vivo.pintores.add(view.pintor);          // misma firma que los demás pintores; dibuja en cada cuadro
view.setCamera('tv');                    // automática. view.setCamera('onboard', idx) y el resto de CAMERA_MODES
view.events(sucesos);                    // pasarle los de RaceLoop.onEvents: guían la transmisión, humo y choques
view.onPick((idx) => …); view.onShot = (s) => …;   // auto tocado; auto y toma en pantalla
view.overlay(idx) → {x,y,dist,visible}   // para etiquetas HTML encima del canvas
vivo.pintores.delete(view.pintor); view.dispose();
```
El canvas sólo necesita tamaño por CSS: RaceView lo sigue con ResizeObserver. `setQuality('auto'|'baja'|'media'|'alta'|'ultra')` (cambia resolución y posproceso; densidad, espejo y texturas se eligen al crear la vista), `setPrefs({ shake, blur, fpsCap })` para las opciones `cameraShake`, `motionBlur` y `fpsCap`, `cameraState()` y `audioCars()` para el sonido.

## Escenas reales
- Los 25 circuitos (Imola incluido) tienen `public/tracks/<id>/{escena.bin,suelo.webp,foto.webp,lejos.webp}` (0,3 a 1,1 MB cada uno; 29 MB en total con lo común). Formato: `tools/geo/FORMATO.md`. Regenerar: `cd <scratch>/circuitos && . ./env.sh && python tools/geo/scene_src.py <id> && python tools/geo/scene.py <id>` (10-30 s con la caché).
- `geo/sceneFormat.ts` lee; `world/forest.ts` (árboles: una sola malla instanciada, atlas `public/tracks/comun/arboles_{c,n}.webp`), `world/city.ts` (edificios, puentes, estacionados, barcos), `world/water.ts`, `world/terrain.ts`. Sin escena, el circuito se dibuja igual con tribunas y árboles de relleno.
- Árboles: `tools/render/arboles.py` (bpy) hornea vistas, `arboles_atlas.py` arma el atlas e iguala la luz por especie. Falta `pino` (17 M polígonos, no entra en memoria): se reparte entre las otras especies.

## Noche, lluvia, niebla
- `world/night.ts`: máscara de luz de las torres (la luz direccional sólo llega cerca de la pista), halos y luces de ciudad. Ventanas, neón y resplandor de calle salen de `uNight` en `arch.ts` y `materials.ts`.
- `world/mirror.ts`: reflejo real del piso mojado con cámara espejada en el plano local (niveles alta y ultra; `spec.mirror`). En baja y media se aproxima: a ras del piso el reflejo se oscurece como si hubiera árboles y tribunas.
- La niebla sube con la lluvia y la bruma del estilo del circuito.

## Hitos por circuito (`world/landmarks.ts`)
Las Vegas (Sphere animada y High Roller), Singapur (terraza de Marina Bay Sands y Flyer), Bakú (Flame Towers), Austin (torre), Montreal (Biosphère), Bahréin (torre Sakhir), Yas Marina (malla del hotel), Shanghái (alas sobre la recta), Monza (peralte viejo sobre su trazado de OSM, `public/tracks/monza/peralte.json`). La orientación de las ruedas y las alas es aproximada. Falta la noria de Suzuka (OSM no trae su posición).

## Gente, paddock y Safety Car
- `world/people.ts`: banderilleros en los puestos y mecánicos que salen del garaje cuando un auto suyo entra a boxes (`garageOf` llega desde `RaceView`), atienden la parada y vuelven. Todo instanciado; a más de 420 m de boxes no se dibuja.
- `world/paddock.ts`: camiones y casas rodantes con los colores de cada equipo detrás de los garajes, sólo donde no hay un edificio real ni pista.
- En los autódromos permanentes, los edificios a menos de 95 m de la pista o dentro del circuito salen como pabellones claros (`venue` en `buildCity`), no como casas de barrio.
- El suelo «construido» genérico de WorldCover sólo se pinta de pavimento donde la foto satelital es gris; el resto queda como pasto o tierra.

## Ciudad: calles, torres y boxes separados (25/12, agente `visual`)
- `tools/geo/calles.py` → `public/tracks/<id>/calles.bin` (los 25, 15-79 KB): calles, parques, plazas y arena de Overture. `world/streets.ts` arma con eso un mapa de distancias (una vez, al cargar) que `groundMaterial` usa para asfalto, cordón, veredas, sendas y carriles; además pone faroles, arbolado, autos junto al cordón, carpas y contenedores en los lotes vacíos. Sin `calles.bin`, el suelo queda como antes.
- Regenerar: `cd <scratch>/circuitos && . ./env.sh && python tools/geo/calles.py <ids>` (1 s cada uno).
- `scene.py`: en circuitos callejeros un edificio que pisa la pista ahora se recorta en vez de borrarse (volvió el casino de Mónaco).
- Torres: cinco familias de fachada en `arch.ts` (`K.glass` con `aM.x >= 1`: semilla y alto), con remate, pisos técnicos y neón en Las Vegas, Singapur y Shanghái. Techos planos: `K.roof`.
- Boxes encimados: `separatePit` (`world/api.ts`) corre la calle hacia los garajes hasta dejar 6,4 m entre el borde de pista y su eje. Es sólo del dibujo: `track.json` y el motor no cambian. Medido en los 25: ninguno queda por debajo (Mónaco no se toca, sus garajes van al revés). `corridor.pitPush` corre las esquinas de los edificios que quedarían sobre boxes.
- Costo en media, Bakú: de 212-221 a 233-240 llamadas, de 1,6-2,1 a 2,3-2,8 M de triángulos y 1,1 s más de carga.
- Safety Car: usa `models/safetycar.glb`; el dibujado por código queda hasta que carga.

## Sede del equipo en 3D (`src/render/campus/`)
- `edificios.ts`: las ocho instalaciones por código, del nivel 1 al 10 (crecen en largo, pisos y equipos), más grúa, andamio y estructura si hay obra. `index.ts`: `CampusView` (mismo cielo, sol, calles, suelo y árboles que los circuitos; dibuja sólo si algo cambia). `Sede.tsx`: componente con rótulos y toque.
- Se hizo por código en vez del `campus.glb` del encargo: no se descarga nada, se tiñe con los colores del equipo y cada nivel se nota.
- Medido en media: 76-84 llamadas y 0,15 M de triángulos. Al cerrar quedan 0 geometrías y 0 texturas.
- Prueba: `PAGE=tools/render/campus.html node tools/render/world.mjs <carpeta> "q=media" a "n=5&az=.5" b "n=10&obra=cfd&sel=hq&foco=hq"`; el componente, en `tools/render/sede.html`.
- Falta conectarla en la pantalla de la fábrica: el código está en PENDIENTES. De noche la luz queda pobre; de día y al atardecer, bien.

## Cámaras que no miran paredes (`world/sight.ts`)
Al terminar de armar el mundo, `Sight` pasa a una grilla los muros, barreras y copas de árbol cercanos a la pista (menos de 0,1 s por software) y `CameraRig` recorta cada emplazamiento al tramo que de verdad ve, o lo descarta. `forest.ts` además poda delante de cada cámara. Parte de la vuelta cubierta por cámaras de pista: Spa 99 %, Bakú 90 %, Monza 89 %, Mónaco 82 %; el resto va con helicóptero o a bordo.

## Mirado (25/12, agente `visual`)
- Los 25 circuitos con una vista aérea en media tras calles, boxes, bosque y cámaras: cargan todos sin errores; 178-346 llamadas y 1,7-3,1 M de triángulos.
- Alta: Monza a bordo (258 llamadas, 2,5 M) y Mónaco en persecución (205, 2,8 M). **Ultra no se miró nunca** (por software no llega a cargar en Mónaco): hay que verla en una PC con placa.
- Bahréin en el juego: tocar un auto lo sigue, al salir quedan 0 geometrías, 0 texturas y 0 lienzos. En celular el toque no se probó.
- No se miró: lluvia sobre las calles nuevas; las calles de Las Vegas lejos de las torres quedan oscuras de noche.

## Niveles de calidad (`core/quality.ts`)
Medido en Spa con 22 autos, 1600×900 (alta y ultra a 960×540), seco y con lluvia. Llamadas de dibujo / millones de triángulos por cuadro, sombras incluidas:

| nivel | llamadas | triángulos | qué suma |
|---|---|---|---|
| baja | 184-219 | 1,8 | sin AO ni bloom, 35 % de público y árboles |
| media | 211-247 | 2,8-3,0 | bloom, SMAA, sombras de 1536 |
| alta | 321-324 | 3,0 sin contar el pasto | MSAA 4×, AO, espejo del piso mojado, pasto con hojas |
| ultra | 336-345 | 3,5 sin contar el pasto | AO alta, sombras de 4096, desenfoque de foco, espejo a 75 % |

`detectQuality` elige por placa y el motor corrige con los tiempos medidos (primero resolución, después nivel). No se midieron fps: acá WebGL corre por software.
- `world/grass.ts`: pasto con hojas cerca de la cámara (alta y ultra); el alcance crece con el zoom, así también aparece en las tomas de teleobjetivo. Medido en Monza con la densidad de media: 4-12 llamadas y menos de 0,1 M de triángulos más. Mirado ahí; en alta y ultra todavía no.

**Trampas**
- `d` positivo = izquierda de la marcha. `s=0` es la línea de cronometraje. `runoff` se mide desde el borde de pista.
- En boxes el motor deja `CarFrame.d` con el valor de pista: RaceView lo recalcula en su copia.
- Las texturas de suelo van divididas por su color medio (`LM` en materials.ts): el color lo pone el material. Si se regeneran con `tools/render/texturas.py`, recalcular `LM`.
- No editar `src/` mientras corre una captura: Vite recarga la página y la corta.
- Todo lo emisivo se escala con `uExpo` (la exposición cambia ×10 entre día y noche).
- `mar` en `scene.py` se calcula contra el relieve, no contra `y0` (en Mónaco `y0` viene en alturas elipsoidales).
- Memoria: un solo Chromium a la vez si está corriendo otra cosa pesada.
- Las pruebas en segundo plano comparten la máquina: con otra cosa pesada corriendo, una captura de carrera pasa de 1 a 4 minutos.
- Temporales: `/tmp/claude-0/s/446207330628/scratchpad/render-mundo/` (se borran solos).

## Probado
- `tsc` limpio y consola sin errores (sólo avisos de lectura de píxeles de las capturas).
- Con el motor real en Monza: largada, primera vuelta, persecución y a bordo. Con cuadros falsos: boxes con mecánicos y Safety Car. Para repetirlo: `npx tsx tools/render/cfg.ts monza /tmp/x/cfg.json` y `CFG=/tmp/x/cfg.json PAGE=tools/render/race.html node tools/render/world.mjs <carpeta> "id=monza&motor=1&t=3" a "cam=tv&salto=60"`.
- Crear y cerrar la vista deja 0 geometrías y 0 texturas en la placa.
- Mirados en captura los 25 circuitos, casi todos desde uno o dos puntos y en nivel media: no hay una recorrida completa de cada vuelta. Baja, alta y ultra, sólo en Spa.

## Qué falta, en orden
1. Ya está montado en la pantalla de carrera (`pantallas-carrera.md`, «Vista 3D»). Medir fps en una PC con placa de verdad: los niveles y la detección están puestos por estimación.
2. Con el motor real ya se miraron parada, choque, fila detrás del Safety Car, roja y repetición, en Baréin y en baja. Falta ver el Safety Car de cerca.
3. Circuitos callejeros: quedan explanadas grises vacías entre la pista y los edificios (Mónaco, Bakú, Singapur).
4. Safety Car y mecánicos: se ven bien a distancia de transmisión, simples de cerca. El Safety Car pide un modelo propio en Blender.
5. Los edificios altos salen con ventanas parecidas entre sí; en Singapur las tres torres del hotel se leen como una sola pared.
6. `pino` liviano para Zandvoort y Barcelona, noria de Suzuka, podio.
