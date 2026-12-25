# pista3d — mundo 3D de los circuitos (src/render/{world,core,geo})

**Hecho** (25/12/2026)
- `core/`: motor (`RenderEngine`: niveles, resolución dinámica, posproceso N8AO + bloom + SMAA + revelado AgX propio), sol y sombras (3 cascadas en un atlas, centradas en lo que mira la cámara), cielo propio (atmósfera física + nubes volumétricas horneadas a cubo HDR por partes).
- `world/`: `corridor` (barreras, escapatorias, pianos, boxes), `cameraSpots` (41-57 por circuito), malla de pista, materiales (asfalto, suelo, pianos, boxes), `arch` (material único de lo construido + atlas de 32 marcas ficticias), `barriers`, `pit`, `stands`, `props`, `terrain`, y `TrackWorld` que arma todo.
- Prueba: `tools/render/world.html`; varias cámaras con una sola carga: `node tools/render/world.mjs <carpeta> "id=monza&q=media" nombre "s=820&d=-24&h=7&at=70&fov=40" …`

**En curso:** `RaceView` (src/render/index.ts). **Después:** escenas reales (tools/geo/scene.py), árboles, noche, lluvia con espejo, medición por nivel.

**Trampas**
- `d` positivo = izquierda de la marcha. `s=0` es la línea de cronometraje. `runoff` se mide desde el borde de pista.
- En boxes el motor deja `CarFrame.d` con el valor de pista: RaceView lo recalcula en su copia.
- Las texturas de suelo van divididas por su color medio (`LM` en materials.ts): el color lo pone el material. Si se regeneran con `tools/render/texturas.py`, recalcular `LM`.
- Temporales: `/tmp/claude-0/s/446207330628/scratchpad/render-mundo/`.
