# herramientas — progreso (cerrado por cupo, 24-12-2026)
Lo sigue un agente nuevo. Leer primero docs/HERRAMIENTAS.md. Los aspectos 1, 2 y 3 NO están cerrados y no se avisó a main de cierre.

Hecho: WebGL2 contra WebGPU medido; cielo y nubes elegidos y probados (takram); cielo horneado a cubo como prototipo; licencias y fechas de los candidatos gráficos.

Falta, en este orden (audio y arte esperan 2 y 3):
1. Voces: leer MODEL_CARD de cada voz Piper en español y licencias de Kokoro, F5, XTTS y Chatterbox; generar muestras, medir velocidad en CPU, mirar espectrogramas, transcribir una muestra; cadena de radio.
2. Sonido: síntesis V6 en AudioWorklet, granular, reverberación, bancos CC0, música con licencia libre, mezcla adaptativa.
3. Gráficos pendientes: sol bajo (<6°) y noche en el cielo; las seis caras del cubo y su refresco en marcha; AO, CSM, sondas de luz, instancias con LOD, asfalto mojado y reflejos, lluvia, spray, gotas, humo, público, terreno, TAA en WebGL2; hojas de ez-tree; licencia de three-good-godrays; KTX2 y WASM en el alojamiento.
4. Aspectos 4 a 8 completos.
5. Informe final: peso real en el paquete de las dependencias recomendadas.

Scratchpad (puede borrarse): /tmp/claude-0/s/446207330628/scratchpad/herramientas/
- repo.sh: último commit y licencia de un repo. web/run.cjs: abre una página y guarda captura.
- web/bench.js (WebGL contra WebGPU), web/sky.js (cielos), web/cubo.js (cielo a cubo), web/escena.js (pista con autos), web/shots/ (capturas).
- Servidor: `npx vite --port 5291 --host 127.0.0.1` dentro de web/ (quedó apagado).
