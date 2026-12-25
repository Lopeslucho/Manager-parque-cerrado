# audio — sonido, voces y música (src/audio, src/app/audio.ts, public/audio, tools/audio)

**Hecho (25/12/2026)**
- `AudioDirector` (src/audio/index.ts) conectado al juego por `src/app/audio.ts`: arranca con el primer gesto, volúmenes, silencio, pestaña oculta, sigue si falta un archivo. `carrera/index.tsx` llama `raceAudio(vivo)`; la vista 3D tiene que llamar `raceView(view)` (línea en PENDIENTES).
- Interfaz: 14 sonidos propios. Efectos de carrera: pistolas, gato, caída, choque, toque, chirrido, bloqueo, trueno, ovación, susto, alarma, luces. Ambientes en bucle: público, rumor del circuito, lluvia, viento.
- Motores: `public/audio/motor.js` (AudioWorklet), 8 autos en PC, ~2 % de un núcleo cada uno. Calibrado contra una grabación real de F1 (Imola 2022, dominio público, sólo para medir).
- Radio: cola con prioridades, cadena de radio, `frases.ts` traduce el texto de pantalla a frases del guion.

**En curso**: voces (referencias con VoxCPM2, frases con ZONOS3-Mini) y música.

**Trampas**
- Probar en el juego con `tools/audio/probar.mjs` (graba la salida real); corta la recarga de Vite porque otro agente edita.
- VoxCPM2 ocupa 6,5 GB: nunca a la vez que ZONOS3 (se queda sin memoria). Las descripciones de voz van en inglés: en español las ignora.
- Temporales: `/tmp/claude-0/s/446207330628/scratchpad/audio/` (`guiones/` lo nuestro, `cola/` pedidos de voz, `clips/`, `fx/`, `trabajo/`).
