# Herramientas — guía para los agentes

**Estado (24-12-2026): incompleta.** Cerrada por cupo. Gráficos: cielo, nubes y motor de dibujo probados; el resto sólo leído. Sonido y voces: **sin investigar**, no hay elección hecha. Aspectos 4 a 8: sin empezar.

Cómo leerla: **[probado]** = lo corrí en este contenedor (three 0.187, Chrome 159, GPU por software: los ms sirven para comparar entre sí, no como fps reales; una sola corrida por medida). **[leído]** = sólo vi fuente, versión, fecha o licencia. Nada se probó en una GPU real.

## 1. Gráficos en tiempo real

### 1.1 WebGL2 o WebGPU → seguir con WebGL2 (`WebGLRenderer`) [probado]
Sirve a: render-circuito, render-autos, arte-fabrica (campus).

Tiempo de JS por cuadro, 1500 mallas sueltas con sombra, lienzo de 96×54:

| | en movimiento | quietas |
|---|---|---|
| WebGLRenderer | 6,4 ms | 4,8 ms |
| WebGPURenderer (WebGPU) | 20,1 ms | 10,1 ms |
| WebGPURenderer con respaldo WebGL2 | 38,1 ms | no medido |
| WebGPURenderer + `BundleGroup` | no aplica | 3,2 ms |

- WebGPU sólo ganó con mallas estáticas empaquetadas. El respaldo WebGL2 fue el más lento.
- `postprocessing` y `n8ao`, ya aprobadas, son para WebGLRenderer.
- Soporte de WebGPU según caniuse: 86,7 % completo + 3,3 % parcial. Firefox: Windows y Mac con Apple Silicon; no Android. [leído]
- Lo que se pierde: en r187, `TAAUNode`, `TRAANode`, `SSGINode`, `SSRNode`, `GodraysNode`, `FSR1Node`, `MotionBlur` y las luces por grupos viven en `examples/jsm/tsl` y `lighting`, para WebGPU. [leído]
- three 0.188.0 salió el 21-12-2026. **No subir**: postprocessing 6.39.6 pide `<0.188.0`.

### 1.2 Cielo, sol y nubes → `@takram/three-atmosphere` + `@takram/three-clouds` [probado]
Sirve a: render-circuito (cielo, luz, reflejos), render-autos (entorno de la pintura).

MIT. atmosphere 0.19.1 y clouds 0.7.6 (06-05-2026); último commit del repo 27-05-2026.
Por qué: posición real del sol por fecha, latitud y longitud, y nubes volumétricas que en las capturas se ven claramente mejores que las de `Sky`. Sin React: importar de la raíz del paquete, nunca de `/r3f`.
Alternativa para calidad baja: `three/addons/objects/Sky.js`, que en r187 ya trae nubes 2D (`cloudCoverage`, `cloudDensity`, `cloudElevation`). [probado: correcta, más plana]

| 960×540, por software | ms por cuadro |
|---|---|
| atmósfera sin nubes | 29 |
| nubes `medium`, cada cuadro | 119 a 278 según carga de la máquina |
| nubes `high` horneadas, por cara de 512² | 239, una sola vez por cara |

**Uso recomendado: hornear el cielo a un cubo**, una cara por cuadro, y usarlo de fondo y de entorno de reflejos. Razones: el costo se reparte, y el autor avisa que el reescalado temporal deja estelas, algo que esperaría ver en cada corte de cámara de TV. Probado a 33° de sol: sin costuras en la vista mirada y con las nubes en la pintura de los autos. No revisé las seis caras ni medí el refresco en marcha.

```ts
// mundo: x = este, y = arriba, z = sur
const pos = new Geodetic(radians(lon), radians(lat), alt).toECEF();
Ellipsoid.WGS84.getEastNorthUpVectors(pos, E, N, U);
const w2e = new Matrix4().makeBasis(E, U, N.clone().negate()).setPosition(pos);
const sunE = getSunDirectionECEF(new Date('2026-09-06T14:30:00Z')); // hora UTC
const tex = await new PrecomputedTexturesLoader({ format: 'binary', type: HalfFloatType,
  combinedScattering: true, higherOrderScattering: false }).loadAsync('atmosphere');

const cam90 = new PerspectiveCamera(90, 1, 1, 1e6);
const ap = new AerialPerspectiveEffect(cam90, { correctGeometricError: false });
ap.sky = true; ap.sun = false; ap.worldToECEFMatrix.copy(w2e); ap.sunDirection.copy(sunE);
Object.assign(ap, tex);
const cl = new CloudsEffect(cam90);
cl.qualityPreset = 'high'; cl.lightShafts = false; cl.temporalUpscale = false; cl.coverage = 0.35;
cl.worldToECEFMatrix.copy(w2e); cl.sunDirection.copy(sunE); Object.assign(cl, tex);
cl.events.addEventListener('change', e => {
  if (e.property === 'atmosphereOverlay') ap.overlay = cl.atmosphereOverlay; });
// además: cl.shapeTexture, shapeDetailTexture, localWeatherTexture, turbulenceTexture, stbnTexture; ap.stbnTexture
// EffectComposer(HalfFloatType) → RenderPass(escena vacía) → EffectPass(cam90, cl, ap) → CopyPass(rt)
const D = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];      // dirección de cada cara
const A = [[0,-1,0],[0,-1,0],[0,0,1],[0,0,-1],[0,-1,0],[0,-1,0]];    // "arriba" de cada cara
// copiar rt a la cara i del WebGLCubeRenderTarget espejando en X: texture2D(t, vec2(1.-v.x, v.y))
scene.background = cubo.texture;
scene.environment = new PMREMGenerator(renderer).fromCubemap(cubo.texture).texture;
const sol = new SunDirectionalLight({ transmittanceTexture: tex.transmittanceTexture, sunDirection: sunE });
sol.worldToECEFMatrix.copy(w2e); sol.distance = 250; scene.add(sol, sol.target); sol.update();
renderer.toneMapping = NoToneMapping; renderer.toneMappingExposure = 9; // y ToneMappingEffect AGX al final
```

Trampas encontradas:
- **Las texturas por defecto se bajan de GitHub** y nuestra CSP lo bloquea: copiarlas a `public/`. De atmosphere: `scattering.bin` 8,4 MB, `transmittance.bin` 131 KB, `irradiance.bin` 8 KB. De clouds: `shape.bin` 2,1 MB, `local_weather.png` 680 KB, `turbulence.png` 50 KB, `shape_detail.bin` 33 KB. Total ~12,4 MB con la siguiente.
- `stbn.bin` (1 MB) no viene en npm y en git es un puntero LFS de 132 bytes. Se baja de `media.githubusercontent.com/media/takram-design-engineering/three-geospatial/main/packages/core/assets/stbn.bin`.
- No generar las tablas al vuelo acá: `PrecomputedTexturesGenerator` tardó 140 y 175 s por software; con los `.bin`, ~0,3 s.
- **Sol muy bajo:** a 2° aparecen píxeles negros en las nubes cerca del horizonte y el modo temporal los multiplica; a 6,4° no. Pasa con y sin `haze` y con tablas Float o Half; sin nubes no pasa. No sé si también ocurre en GPU real. Propuesta **sin probar con sol bajo**: limitar a ≥4° el sol que reciben las nubes y filtrar `isnan/isinf` al copiar la cara.
- **De noche no sirve tal cual:** a −5,7° la escena salió negra con superficies blancas quemadas. Para Singapur, Las Vegas, etc. hace falta cielo nocturno propio y apagar `SunDirectionalLight`.
- Nublado (`coverage` 0,75) da un gris parejo y la sombra del sol sigue dura: bajar esa luz a mano.
- Pide pares de React Three Fiber: instalé con `--legacy-peer-deps` y anduvo sin ellos.

Otras miradas, no corridas: `SkyeShark/Eanpa-Sky` (MIT, 12-09-2026: cielo, lluvia, charcos y rayos, sólo WebGPU, buena para leer la técnica; parte de su audio es CC BY-NC-SA, no usar) y `Michalogene/cloud-atlas` (MIT, 23-12-2026: WebGL2, exporta cielos `.hdr` de 360°, útil para fondos fijos). [leído]

### 1.3 Resto de gráficos: candidatos, sin elección [leído salvo aviso]

| Tema | Candidato | Licencia y fecha | Nota |
|---|---|---|---|
| Oclusión ambiental | `n8ao` 2.1.2 | CC0, 17-12-2026 | ya aprobada; comparar con `GTAOPass` de three |
| Sombras grandes | `three/addons/csm/CSM.js` | MIT | sin probar |
| Luz indirecta | `three/addons/lighting/LightProbeGridWebGL.js` | MIT | sondas para WebGL, sin probar |
| Reflejos | `SSRPass`, `Reflector` de three | MIT | sin probar en asfalto mojado |
| Instancias con LOD | `@three.ez/instanced-mesh` 0.3.16 | MIT, 06-10-2026 | primer candidato para árboles y público |
| Árboles | `@dgreenheck/ez-tree` 1.1.0 | MIT, 16-07-2026 | [probado] `Ash Medium` = 20.000 triángulos: sólo de cerca o para hornear impostores. En mi captura salió sin hojas y no averigüé por qué |
| Impostores | `ektogamat/octahedral-impostor-component` | MIT, 23-08-2026 | demo WebGPU, para la técnica |
| Partículas | `three.quarks` 0.18.0 | MIT, 16-11-2026 | comparar con partículas propias |
| Rayos de luz | `three-good-godrays` 0.12.2 | **sin confirmar**: leer su LICENSE | pide three `<0.188` |
| Materiales | `THREE-CustomShaderMaterial` | MIT, 12-10-2025 | alternativa a `onBeforeCompile` |
| Compresión | `meshoptimizer` 1.3.0 | MIT, 12-12-2026 | [probado] `car.glb` carga con el `MeshoptDecoder` de three |
| Texturas KTX2 | `ktx2-encoder` 0.6.0 | MIT, 19-07-2026 | el transcodificador pesa ~585 KB; falta saber si el alojamiento sirve `.ktx2` y permite WASM. Hasta entonces, WebP |

Sin mirar: lluvia, spray, gotas en cámara, asfalto mojado, humo, público, terreno, TAA en WebGL2.

### 1.4 No usar
- `realism-effects`: último commit 03-02-2024, npm de 2023. [leído]
- `WebGPURenderer` como motor principal, por lo medido en 1.1.

## 2. Sonido → síntesis propia, sin dependencias [probado]
- **Motores:** AudioWorklet propio (`public/audio/motor.js`), inspirado en la idea de Baldan y otros (2015): tren de pulsos de escape por caños. Miré `engine-sound-generator`/`SpudzzDev/en`, `DasEtwas/enginesound` (MIT, Rust, 2023) y `engine-sim`: sirven para leer; ninguno hace un V6 a 90° con tres muñequillas ni varios autos con distancia. No hizo falta ninguna dependencia.
- **Referencia real para calibrar:** «Via Malsicura, Imola» (radio aporee en archive.org, `aporee_64942_75000`, dominio público): práctica de F1 de Imola 2022, 48 kHz. Sólo para medir, no va en el juego. Los armónicos van cada 1,5 órdenes, con los tres primeros a menos de 5 dB y 25-30 dB menos al llegar al orden 13.
- **Efectos y música:** Python + numpy/scipy (`tools/audio/efectos.py`, `musica.py`). Freesound y Wikimedia limitan las búsquedas seguidas; las grabaciones de F1 con licencia libre que encontré son de V8 o anteriores.
- **Formato:** Ogg Opus con ffmpeg. `decodeAudioData` respeta el largo exacto (los bucles cierran) y a 26 kb/s la voz queda limpia. Safari lo lee desde 18.4.
- `tone` y `@elemaudio/web-renderer`: no hicieron falta.

## 3. Voces en español → VoxCPM2 (diseño de voz) + ZONOS3-Mini (grabación) [probado]
Misma frase con todas, en esta máquina sin placa, 2-3 hilos. «Entonación» es la variación del tono en semitonos: más alta, menos robot.
| Voz | Licencia (ficha leída) | Entonación | Tardanza por segundo | Veredicto |
|---|---|---|---|---|
| `openbmb/VoxCPM2` | Apache-2.0 | 3 a 5 | 6 a 12 s | Inventa una voz desde una descripción y le cambia el ánimo. Lento: sólo referencias |
| `Zyphra/ZONOS3-Mini` | Apache-2.0 | 2,6 a 3,9 | ~1 s | Sigue timbre y ánimo de la referencia. **Graba todo el guion** |
| Supertonic 3 (sherpa-onnx) | código MIT, pesos OpenRAIL-M | 1,3 a 2,5 | <1 s | Limpia pero plana |
| Kokoro multi-lang 1.0 | Apache-2.0 | 3,3 | <1 s | Tres voces en español, sin ánimo |
| Piper `es_AR-daniela-high` | datos CC BY-SA 4.0 | 1,3 | <1 s | Plana, 22 kHz |
| Piper `es_ES-davefx`, `es_MX-ald`, `es_MX-claude`, `es_ES-sharvard` | CC0, Unlicense, Apache-2.0, CC BY 3.0 | 1,8 a 3,5 | <1 s | Correctas, neutras, sin ánimo |
| Piper `es_ES-miro-high`, OmniVoice | CC BY-NC(-SA) | — | — | **No usar** |
- Trampas: VoxCPM2 ignora la descripción si va en español (todas las voces salían a ~155 Hz): escribirla en inglés. Ocupa 6,5 GB. Con `torch` 2.16 hay que reponer `torch.jit.script`. ZONOS3 necesita `soxr`.
- Transcribir para controlar: `parakeet-tdt-0.6b-v3-int8` de sherpa-onnx. Escribe «cuida» aunque se diga «cuidá»: no sirve para controlar el voseo.

## 4 a 8 — sin empezar
Modelado y arte, simulación de carrera, juegos de gestión, interfaz, pruebas y rendimiento. Poly Haven, ambientCG y Freesound responden desde acá.

## Dependencias npm
- **Recomendadas (pedir a `main`):** `@takram/three-atmosphere`, `@takram/three-clouds`, `@takram/three-geospatial`. MIT. Motivo en 1.2. Suman ~12,4 MB de datos cargables aparte; no medí el peso del JS empaquetado.
- **Candidata, falta probar:** `@three.ez/instanced-mesh`.
- Quien las sume debe anotarlas en `docs/creditos/`.

## Trucos del contenedor [probado]
- GitHub: la página web y `api.github.com/repos/…` dan 403. Andan `git clone` de repos públicos, `raw.githubusercontent.com`, la descarga de releases y el buscador de la API. Para fecha y licencia: `git clone --depth 1 --filter=blob:none --no-checkout`.
- WebGPU por software: `--enable-unsafe-webgpu --use-webgpu-adapter=swiftshader --enable-features=Vulkan --use-angle=swiftshader --enable-unsafe-swiftshader`, y abrir desde `http://127.0.0.1` (en `data:` no existe `navigator.gpu`).
- Con escenas pesadas `page.screenshot` vence por tiempo: crear el renderer con `preserveDrawingBuffer: true` y sacar la imagen con `canvas.toDataURL()`.
