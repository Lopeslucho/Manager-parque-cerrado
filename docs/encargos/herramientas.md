# Encargo: herramientas (explorador de repos y herramientas)

Objetivo: encontrar y **probar** los mejores repos, bibliotecas, recursos y herramientas para cada aspecto del juego, y dejar `docs/HERRAMIENTAS.md` como guía que usen los demás agentes. Sólo escribís `docs/HERRAMIENTAS.md`, `docs/progreso/herramientas.md` y tu scratchpad.

Antes: leé `docs/REGLAS-AGENTES.md`, `docs/REGLAS-DEL-JUEGO.md`, `docs/DESIGN.md`, `package.json` y los encargos de `docs/encargos/` (así sabés qué necesita cada uno).

Límites técnicos: sitio estático en navegador, sin servidores externos en tiempo de juego, sin service workers; medios sólo PNG/JPEG/GIF/WebP, MP3/WAV, MP4/WebM; three.js 0.187 (postprocessing exige <0.188). El preprocesado se hace en este contenedor: Linux, 4 núcleos, sin GPU, Python y Blender por `bpy`.

Aspectos a cubrir (en este orden):
1. **Gráficos en tiempo real**: cielo y nubes, clima (lluvia, asfalto mojado, spray, gotas en cámara), sombras en escenas grandes, GI/AO, TAA/upscaling, humo y partículas, vegetación y público instanciados, asfalto y terreno PBR, reflejos, LOD, compresión (meshopt, KTX2), WebGPU/TSL contra WebGL2: qué conviene hoy.
2. **Sonido**: síntesis de motores en Web Audio/AudioWorklet (V6 turbo híbrido 2026), granular, reverberación por convolución, bancos CC0, música con licencia libre o generada, mezcla adaptativa.
3. **Voces en español**: TTS que corran en CPU (Piper, Kokoro, F5, XTTS, Chatterbox, los que haya hoy), licencia del modelo y de la voz, calidad en español rioplatense o latino, velocidad real medida acá; cadena de efecto radio.
4. **Modelado y arte**: Blender por código, texturas CC0, HDRI, generación de retratos ficticios con licencia clara, íconos.
5. **Simulación de carrera**: simuladores abiertos (TUMFTM race-simulation y otros), modelos de neumáticos, optimización de estrategia, conjuntos de datos abiertos.
6. **Juegos de gestión abiertos**: arquitectura, economía, IA de mercado, generación de historias (ink, yarn y similares), qué copiar como idea.
7. **Interfaz**: tablas grandes, gráficos, mapas SVG animados, transiciones, mando y teclado, accesibilidad.
8. **Pruebas y rendimiento**: pruebas visuales, perfiles, simulación masiva, detectores de fugas de memoria en three.js.

Por cada aspecto: compará al menos tres opciones, verificá en la fuente licencia, último commit y versión, y **hacé una prueba real** de la elegida cuando se pueda correr acá (los paquetes instalalos en tu scratchpad con `--ignore-scripts`, nunca en el repo). Escuchá/mirá los resultados por el medio que tengas (espectrogramas, capturas).

`docs/HERRAMIENTAS.md` por aspecto: elegida y por qué en dos líneas, alternativa, licencia, cómo se usa (fragmento corto que probaste), trampas encontradas y **a qué agente le sirve**. Separá con claridad lo probado de lo que sólo leíste. Escribilo por secciones a medida que cerrás cada aspecto; no esperes al final.

Cuando cierres los aspectos 1, 2 y 3, avisá a `main` con SendMessage: hay agentes de render y audio esperando eso.
Informe final: la lista de dependencias npm nuevas que recomendás, con peso y motivo, y lo que recomendás NO usar aunque sea popular.
