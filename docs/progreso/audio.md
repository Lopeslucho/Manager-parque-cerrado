# audio — sonido, voces y música (src/audio, src/app/audio.ts, public/audio, tools/audio)

Uso y cómo se rehace cada archivo: `src/audio/README.md`. Elección de herramientas y voces: `docs/HERRAMIENTAS.md` 2 y 3. Créditos: `docs/creditos/audio.md`.

## Hecho (25/12/2026)
- **Conexión:** `src/app/audio.ts` carga `AudioDirector` con el primer gesto. `carrera/index.tsx` llama `raceAudio(vivo)` y `Vista3D.tsx` llama `raceView(vista)`.
- **Interfaz, efectos y ambientes:** 14 sonidos de interfaz, efectos de carrera y cuatro bucles (público, rumor, lluvia, viento).
- **Motores** (`public/audio/motor.js`): hasta 8 autos en PC. Calibrados contra una grabación real de F1 (Imola 2022, dominio público, sólo para medir).
- **Música:** ocho piezas propias, 12,3 MB. En carrera suena sólo en la grilla y con el resultado.
- **Radio:** cola con prioridades, cadena de radio, `frases.ts` pasa el texto de pantalla a frases del guion (332 frases en `tools/audio/guion.json`). Al ganar o perder un puesto también habla el ingeniero.

## Voces
Generadas por computadora; ninguna imita a una persona real. Timbre inventado con VoxCPM2 y frases dichas con ZONOS3-Mini, los dos Apache-2.0.
VOCES_ESTADO
Si falta una persona, habla otra del mismo papel. `empacar.py` sólo incluye las que se le dan en `trabajo/voz/`.

## Medido
- Doppler 0,628 contra 0,629 de la cuenta. Un auto cuesta de 2 a 4 % de un núcleo en Node.
- Armónicos 1.º a 5.º del motor: real 2 0 −4 −15 −12 dB, síntesis 3 0 −1 −22 −14 (con 98° de encendido; quedó en 101° y no se volvió a medir).
- Carrera real de Baréin con clics, desde la grilla: consola limpia, −13 LUFS, pico 0,76. La pausa baja a −40 dB y la pestaña oculta corta el sonido.
- Radio del ingeniero grabada en el juego y transcripta: se entiende entera, con frases unidas.
- 124 textos de radio probados: los 3 «sin voz» son restos de plantilla o un pinchazo de otro equipo, no textos propios de pantalla.

## Sin comprobar
- Nadie lo escuchó: todo está medido o transcripto, no oído.
- El nivel de la radio: medía −9,4 LUFS, muy alto; se bajó unos 5 dB y no se volvió a medir.
- Silencio (`mute`) en el juego: la prueba falló por un error del guion de prueba, no se repitió.
- Sonido con la vista 3D: suena sin errores, pero acá el 3D va por software y cae al mapa; falta probarlo con placa.
- Música de podio y derrota al final de la carrera: conectada, sin verificar.
- Celular y Safari (Ogg Opus desde 18.4).

## Falta, en orden
1. Grabar las voces que faltan (abajo) y empacar.
2. Volver a medir radio contra motores y corregir en `cadena()` de `radio.ts`.
3. Comprobar podio, derrota y silencio.
4. Escuchar todo con oídos de verdad: niveles, voces y mezcla.

## Seguir con las voces
Todo está en `/tmp/claude-0/s/446207330628/scratchpad/audio/` (`<s>`, temporal: puede borrarse). Modelos en `<s>/hf` y `<s>/dl`; entornos `<s>/venv` (medir, empacar, música), `<s>/venvt` (ZONOS3), `<s>/venvv` (VoxCPM2).
- `bash <s>/guiones/lanza.sh pil2,ing3,ing2,pil3,pil4` sigue donde quedó (unas 12 frases por minuto con 2 hilos); después `<s>/venv/bin/python tools/audio/empacar.py <s>/trabajo`.
- Si se borró el temporal: bajar los modelos, usar las referencias de `tools/audio/refs/` y correr `tools/audio/voces.py`. Para inventar voces nuevas, `tools/audio/referencias.py`.

## Trampas
- Probar con `tools/audio/probar.mjs`: graba la salida real y corta la recarga de Vite. `GUION=tools/audio/carrera-real.mjs` entra a una carrera.
- VoxCPM2 ocupa 6,5 GB y ZONOS3 hasta 10: nunca juntos. Las descripciones de voz van en inglés: en español las ignora.
- ZONOS3 tarda ~30 s en codificar cada referencia; queda en `.npy`. Sin eso cada frase tarda 50 s en vez de 3.
- No empacar una persona a medias: la radio usa sólo las frases que esa persona grabó.
