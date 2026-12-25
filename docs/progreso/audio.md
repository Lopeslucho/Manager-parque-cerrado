# audio — sonido, voces y música (src/audio, src/app/audio.ts, public/audio, tools/audio)

Uso y cómo se rehace cada archivo: `src/audio/README.md`. Elección de herramientas y voces: `docs/HERRAMIENTAS.md` 2 y 3. Créditos: `docs/creditos/audio.md`.

## Hecho (25/12/2026)
- **Conexión:** `src/app/audio.ts` carga `AudioDirector` con el primer gesto. `carrera/index.tsx` llama `raceAudio(vivo)` y `Vista3D.tsx` llama `raceView(vista)`.
- **Interfaz, efectos y ambientes:** 14 sonidos de interfaz, efectos de carrera y cuatro bucles (público, rumor, lluvia, viento).
- **Motores** (`public/audio/motor.js`): hasta 8 autos en PC. Calibrados contra una grabación real de F1 (Imola 2022, dominio público, sólo para medir).
- **Música:** ocho piezas propias, 12,3 MB. En carrera suena sólo en la grilla y con el resultado.
- **Radio:** cola con prioridades, cadena de radio, `frases.ts` pasa el texto de pantalla a frases del guion (339 frases en `tools/audio/guion.json`). Al ganar o perder un puesto también habla el ingeniero.

## Voces
Generadas por computadora; ninguna imita a una persona real. Timbre inventado con VoxCPM2 y frases dichas con ZONOS3-Mini, los dos Apache-2.0.
- **Las nueve personas están grabadas y en el juego (6,6 MB):** `ing1` (ingeniero, 186 frases), `ing2` e `ing3` (196, con las 10 del muro), `pil1` a `pil4` (55 cada uno), `dir` (dirección de carrera, 46) y `rel` (relator, 42). Las 886 frases se transcribieron: sólo 5 difieren en más del 12 % de las letras, cuatro por «Voy» oído como «Boy» u «Oi» y una por ortografía («ciento siete» → «107»).
- Las cinco últimas (`ing2`, `ing3`, `pil2`, `pil3`, `pil4`) se empacaron el 25/12 sin probarlas dentro del juego: falta comprobar que cada auto tenga su ingeniero y su piloto, y que el muro hable.
Si falta una persona, habla otra del mismo papel. `empacar.py` sólo incluye las que se le dan en `trabajo/voz/`.

## Medido
- Doppler 0,628 contra 0,629 de la cuenta. Un auto cuesta de 2 a 4 % de un núcleo en Node.
- Armónicos 1.º a 5.º del motor: real 2 0 −4 −15 −12 dB, síntesis 3 0 −1 −22 −14 (con 98° de encendido; quedó en 101° y no se volvió a medir).
- Carrera real de Baréin con clics, desde la grilla: consola limpia, −13 LUFS, pico 0,76. La pausa baja a −40 dB y la pestaña oculta corta el sonido.
- Radio en carrera, con motores de fondo: de 10 frases, la transcripción recuperó 8 bien y 2 con una palabra cambiada («Largaron las luces» y «¿Qué pasó?» por «Te pasó»). Con la radio hablando casi sin parar, −13,8 LUFS y pico 0,72.
- Final de carrera: suena `derrota` al terminar 13.º y 16.º. Silencio: baja a −120 dB y vuelve.
- `public/audio` pesa 15,6 MB. `npx tsc --noEmit` y `tools/audio/prueba.mjs` pasan.
- 124 textos de radio probados: los 3 «sin voz» son restos de plantilla o un pinchazo de otro equipo, no textos propios de pantalla.

## Sin comprobar
- Nadie lo escuchó: todo está medido o transcripto, no oído.
- La radio medida sola, sin motores, después de bajarla unos 5 dB (antes −9,4 LUFS).
- `demo.html`: carga y sirve para la prueba automática; no se apretó cada botón.
- Sonido con la vista 3D: suena sin errores, pero acá el 3D va por software y cae al mapa; falta probarlo con placa.
- Música de podio: usa el mismo camino que `derrota`, pero no se vio sonar.
- Celular y Safari (Ogg Opus desde 18.4).

## Falta, en orden
1. Grabar `ing3` (trae la voz del muro), `pil2`, `ing2`, `pil3`, `pil4` y empacar: unos 50 minutos de máquina.
2. Escuchar todo con oídos de verdad: niveles, voces y mezcla.
3. Probar con placa la vista 3D, a bordo incluido.
4. Más variantes en `guion.py`, siempre al final, en `MAS`.

## Seguir con las voces
Todo está en `/tmp/claude-0/s/446207330628/scratchpad/audio/` (`<s>`, temporal: puede borrarse). Modelos en `<s>/hf` y `<s>/dl`; entornos `<s>/venv` (medir, empacar, música), `<s>/venvt` (ZONOS3), `<s>/venvv` (VoxCPM2).
- Están todas grabadas. Para agregar frases: sumarlas a `tools/audio/guion.json`, correr `bash <s>/guiones/lanza.sh <personas>` (sólo hace las que faltan) y después `<s>/venv/bin/python tools/audio/empacar.py <s>/trabajo`.
- Si se borró el temporal: bajar los modelos, usar las referencias de `tools/audio/refs/` y correr `tools/audio/voces.py`. Para inventar voces nuevas, `tools/audio/referencias.py`.

## Trampas
- Probar con `tools/audio/probar.mjs`: graba la salida real y corta la recarga de Vite. `GUION=tools/audio/carrera-real.mjs` entra a una carrera.
- VoxCPM2 ocupa 6,5 GB y ZONOS3 hasta 10: nunca juntos. Las descripciones de voz van en inglés: en español las ignora.
- ZONOS3 tarda ~30 s en codificar cada referencia; queda en `.npy`. Sin eso cada frase tarda 50 s en vez de 3.
- No empacar una persona a medias: la radio usa sólo las frases que esa persona grabó.
