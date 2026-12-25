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
- Los 25 circuitos + Imola tienen `public/tracks/<id>/{escena.bin,suelo.webp,foto.webp,lejos.webp}` (0,3 a 1,1 MB cada uno; 29 MB en total con lo común). Formato: `tools/geo/FORMATO.md`. Regenerar: `cd <scratch>/circuitos && . ./env.sh && python tools/geo/scene_src.py <id> && python tools/geo/scene.py <id>` (10-30 s con la caché).
- `geo/sceneFormat.ts` lee; `world/forest.ts` (árboles: una sola malla instanciada, atlas `public/tracks/comun/arboles_{c,n}.webp`), `world/city.ts` (edificios, puentes, estacionados, barcos), `world/water.ts`, `world/terrain.ts`. Sin escena, el circuito se dibuja igual con tribunas y árboles de relleno.
- Árboles: `tools/render/arboles.py` (bpy) hornea vistas, `arboles_atlas.py` arma el atlas e iguala la luz por especie. Falta `pino` (17 M polígonos, no entra en memoria): se reparte entre las otras especies.

## Noche, lluvia, niebla
- `world/night.ts`: máscara de luz de las torres (la luz direccional sólo llega cerca de la pista), halos y luces de ciudad. Ventanas, neón y resplandor de calle salen de `uNight` en `arch.ts` y `materials.ts`.
- `world/mirror.ts`: reflejo real del piso mojado con cámara espejada en el plano local (niveles alta y ultra; `spec.mirror`). En baja y media refleja sólo el cielo.
- La niebla sube con la lluvia y la bruma del estilo del circuito.

## Hitos por circuito (`world/landmarks.ts`)
Las Vegas (Sphere animada y High Roller), Singapur (terraza de Marina Bay Sands y Flyer), Bakú (Flame Towers), Austin (torre), Montreal (Biosphère), Bahréin (torre Sakhir), Yas Marina (malla del hotel), Shanghái (alas sobre la recta), Monza (peralte viejo sobre su trazado de OSM, `public/tracks/monza/peralte.json`). La orientación de las ruedas y las alas es aproximada. Falta la noria de Suzuka (OSM no trae su posición).

## Gente, paddock y Safety Car
- `world/people.ts`: banderilleros en los puestos y mecánicos que salen del garaje cuando un auto suyo entra a boxes (`garageOf` llega desde `RaceView`), atienden la parada y vuelven. Todo instanciado; a más de 420 m de boxes no se dibuja.
- `world/paddock.ts`: camiones y casas rodantes con los colores de cada equipo detrás de los garajes, sólo donde no hay un edificio real ni pista.
- `world/safetycar.ts`: cupé propio sin marca con barra de luces; sigue a `frame.sc`.
- En los autódromos permanentes, los edificios a menos de 95 m de la pista o dentro del circuito salen como pabellones claros (`venue` en `buildCity`), no como casas de barrio.
- El suelo «construido» genérico de WorldCover sólo se pinta de pavimento donde la foto satelital es gris; el resto queda como pasto o tierra.

**Trampas**
- `d` positivo = izquierda de la marcha. `s=0` es la línea de cronometraje. `runoff` se mide desde el borde de pista.
- En boxes el motor deja `CarFrame.d` con el valor de pista: RaceView lo recalcula en su copia.
- Las texturas de suelo van divididas por su color medio (`LM` en materials.ts): el color lo pone el material. Si se regeneran con `tools/render/texturas.py`, recalcular `LM`.
- No editar `src/` mientras corre una captura: Vite recarga la página y la corta.
- Todo lo emisivo se escala con `uExpo` (la exposición cambia ×10 entre día y noche).
- `mar` en `scene.py` se calcula contra el relieve, no contra `y0` (en Mónaco `y0` viene en alturas elipsoidales).
- Memoria: un solo Chromium a la vez si está corriendo otra cosa pesada.
- Temporales: `/tmp/claude-0/s/446207330628/scratchpad/render-mundo/`.
