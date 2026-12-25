# audio — sonido, voces y música (src/audio, src/app/audio.ts, public/audio, tools/audio)

Cómo se usa y cómo se rehace cada archivo: `src/audio/README.md`. Elección de herramientas y voces: `docs/HERRAMIENTAS.md` 2 y 3. Créditos: `docs/creditos/audio.md`.

## Hecho (25/12/2026)
- `AudioDirector` conectado al juego por `src/app/audio.ts`: arranca con el primer gesto, volúmenes, silencio, pestaña oculta, sigue si falta un archivo. `carrera/index.tsx` llama `raceAudio(vivo)`.
- Interfaz (14 sonidos), efectos de carrera, cuatro ambientes en bucle.
- Motores: `public/audio/motor.js`, calibrado contra una grabación real (Imola 2022, dominio público, sólo para medir). Doppler medido 0,628 contra 0,629 de la cuenta. Un auto cuesta ~2 % de un núcleo.
- Música: ocho piezas propias, 12,3 MB. En carrera suena sólo en la grilla y con el resultado (podio o derrota).
- Radio: cola con prioridades, cadena de radio, `frases.ts` traduce el texto de pantalla a frases del guion (124 textos probados, ninguno queda mudo).
- Probado en el juego con clics: interfaz, simulacro y carrera real de Baréin desde la grilla. Consola limpia, −13 a −14 LUFS, pico 0,76.

## En curso
Grabación de las voces: `trabajo/voz/log.jsonl` dice qué va. Si se corta, `bash <scratch>/guiones/lanza.sh` sigue donde quedó. Al terminar: `empacar.py`.

## Trampas
- Probar en el juego con `tools/audio/probar.mjs`: graba la salida real y corta la recarga de Vite, porque otro agente edita.
- VoxCPM2 ocupa 6,5 GB y ZONOS3 hasta 10: nunca juntos. Las descripciones de voz van en inglés: en español las ignora.
- En ZONOS3 la referencia se codifica una vez (~30 s) y queda en `.npy`; sin eso cada frase tarda 50 s en vez de 2.
- `<scratch>` = `/tmp/claude-0/s/446207330628/scratchpad/audio/`: `guiones/`, `refs/` (30 referencias de voz), `fx/`, `trabajo/` (lo que lee `empacar.py`).
