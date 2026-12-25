# pista3d — mundo 3D de los circuitos (src/render/{world,core,geo})

**Hecho** (25/12/2026)
- `core/`: motor (`RenderEngine`: niveles, resolución dinámica, posproceso N8AO + bloom + SMAA + revelado AgX propio), sol y sombras (3 cascadas en un atlas, centradas en lo que mira la cámara), cielo propio (atmósfera física + nubes volumétricas horneadas a cubo HDR por partes).
- `world/`: `corridor` (barreras, escapatorias, pianos, boxes), `cameraSpots` (41-57 por circuito), malla de pista, materiales (asfalto, suelo, pianos, boxes), `arch` (material único de lo construido + atlas de 32 marcas ficticias), `barriers`, `pit`, `stands`, `props`, `terrain`, y `TrackWorld` que arma todo.
- Prueba: `tools/render/world.html`; varias cámaras con una sola carga: `node tools/render/world.mjs <carpeta> "id=monza&q=media" nombre "s=820&d=-24&h=7&at=70&fov=40" …`

- `src/render/index.ts`: `RaceView` andando con `FakeSession` (TV, a bordo, persecución y helicóptero mirados). Falta probarlo con el motor real.
- `world/fx.ts`: agua, humo, tierra, chispas, lluvia que cae y huellas (sin mirar todavía).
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
El canvas sólo necesita tamaño por CSS: RaceView lo sigue con ResizeObserver. `setQuality('auto'|'baja'|'media'|'alta'|'ultra')`, `cameraState()` y `audioCars()` para el sonido.

**En curso:** escenas reales (tools/geo/scene.py) y árboles. **Después:** noche, lluvia con espejo, niebla, medición por nivel, rondas de crítica.

**Trampas**
- `d` positivo = izquierda de la marcha. `s=0` es la línea de cronometraje. `runoff` se mide desde el borde de pista.
- En boxes el motor deja `CarFrame.d` con el valor de pista: RaceView lo recalcula en su copia.
- Las texturas de suelo van divididas por su color medio (`LM` en materials.ts): el color lo pone el material. Si se regeneran con `tools/render/texturas.py`, recalcular `LM`.
- Temporales: `/tmp/claude-0/s/446207330628/scratchpad/render-mundo/`.
