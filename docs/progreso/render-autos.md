# render-autos (autos, cámaras, efectos, RaceView) — traspaso
**Estado:** `cars/` funciona y está verificado en captura (vista previa). `camera/`, `cars/animator`, `cars/history`, `fx/simpleWorld` y `tools/render/fakeSession` compilan pero NUNCA se ejecutaron. No existen partículas, `src/render/index.ts` ni `RaceView`.
## Cómo está armado
- `cars/carModel.ts`: lee car.glb y pasa todos los vértices al espacio del auto en reposo. `aSkin` = (nodo, nodo2, peso, tipo de superficie). 16 nodos (NODES); los brazos mezclan chasis y mangueta por |x|. Cada LOD = 2 mallas (pintura, piezas) + vidrio en LOD0.
- `cars/materials.ts`: un material de pintura y otro que resuelve fibra, goma, llanta, freno, luces, buzo y visor según `aSkin.w`. Datos por auto en una textura de 64 columnas (0-47 matrices, el resto en `COL`). Escamas, barniz, mugre, agua, corte de alerón, goma pinchada y giro difuminado van en el shader.
- `cars/livery.ts`: pinta en GPU una capa de textura por auto, con patrón y leyendas proyectados en 3D (8 decoraciones de `liveries.ts`). `setMask(id, tex)` acepta máscaras de blender-auto (R secundario, G acento, B fibra); falta cargarlas de `public/liveries`.
- `cars/fleet.ts`: instancias, LOD, origen flotante, sombras con LOD1, capas 4096 para los autos grandes, `nodeWorld`/`toWorld` para enganchar cámaras, `pick`. Entrada: `poses[i]` (CarPose).
- `cars/history.ts` + `animator.ts`: dibujan un tick (0,1 s) atrás para interpolar C1; dejan `states[i]` (CarState) para cámaras, efectos y audio. Copiar los cuadros del motor con `copyFrame` (frame() reutiliza el objeto).
- `camera/`: `rig.ts` (CameraRig + gestos), `director.ts` (TvDirector), `shots.ts` (tomas), `spots.ts` (emplazamientos si el circuito no trae `cameraSpots`).
- `cars/preview.ts`: `renderCarPreview`; ya lo usa `src/ui/kit/car3d.tsx`.
## Cómo se prueba
`node node_modules/vite/bin/vite.js --port 5377 --strictPort --host 127.0.0.1` (esperar a que responda el puerto; guardar el PID y frenarlo) y `node tools/render/shot.mjs salida.png "tools/render/car.html?team=ferrari&livery=ola&focus=frontWing"`; también `az`, `el`, `d`, `finish`, `tyre`. Playwright sale de /opt/node-tools. Tarda ~2 min por captura con la máquina cargada: correrla en segundo plano.
## Qué falta, en orden
1. `src/render/index.ts` con RaceView: history.push(prev/next) → animator.update(t−0,1) → rig.update → fleet.update → contactShadow → render. API pedida en docs/encargos/render-autos.md. Empezar con SimpleWorld + FakeSession y `tools/render/race.html`; después el motor real (`createSession` en src/core/engine) y TrackWorld/RenderEngine.
2. `fx/`: diseño ya decidido, sin escribir. Un solo InstancedBufferGeometry circular con movimiento analítico en el shader y mezcla premultiplicada (humo y chispas en una llamada); spray emitido por metro recorrido, no por segundo; marcas de goma en búfer circular de cintas con polygonOffset; vórtices en cintas desde `points.rwTips`; restos instanciados. Disparadores: `CarState.scrape` (chispas), `lock`, `slip`, `surface`.
3. Boxes con mecánicos de arte-pista (mechanic.glb: hornear huesos a textura; cuelgan de `prop_R` y `prop_wheel`; tiempos en props.json), Safety Car, podio, modo foto, repeticiones (el historial guarda 45 s), sondas de reflejo (`uEnvB`/`uEnvMix` listos, falta definir CAR_PROBES en el material), tablero del volante (`setDash`).
4. Las 10 rondas de captura y crítica: hecha 1. Medir llamadas y triángulos: sin medir.
## Trampas
- three 0.187: el PMREM es cubo (`textureLod(envMap…)`), PCFSoftShadowMap ya no existe, y `uv1` lo declara el prefijo sólo con USE_UV1 (por eso el atributo se llama `uv1x`).
- `world/api.ts` importa `corridor` y `cameraSpots`, que render-circuito no escribió: importar sólo tipos hasta que existan. SimpleWorld usa `world/path.ts` y anda sin ellos.
- blender-auto cambia forma y atlas UV, no nombres ni pivotes. Las leyendas están ubicadas a ojo en metros sobre el auto actual: revisarlas si cambia la carrocería.
- Un pass con override de material (normales) rompe los autos: necesitan su shader de vértices. No pasarles `overrideMaterial`.
## Criterios reales ya investigados
- TV (Dean Locke, F1): no hacer zoom detrás del auto que se va, latigazos, cámaras en frenadas y al ras del piano (Autosport, 13/8/2020).
- Luces 2026 (The Race, 18/2/2026): 1 destello = MGU-K por debajo de 350 kW; 2 = sin entregar; rápido = recargando a fondo; ámbar en espejos por debajo de 20 km/h.
