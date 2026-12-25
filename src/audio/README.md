# Audio

`src/app/audio.ts` es la única puerta de la interfaz: `sfx(nombre)`, `music(escena)`, `raceAudio(vivo | null)`, `raceView(vista | null)`. Con el primer gesto carga `AudioDirector` (`index.ts`).

| Archivo | Qué hace |
|---|---|
| `mezcla.ts` | buses (`music sfx engines radio voice ambience`), volúmenes, baja al hablar, reverberación, limitador, paquetes de clips |
| `motores.ts` + `public/audio/motor.js` | hasta 8 autos (5 en PC chica, 3 en celular): elige los que se oyen y se los manda al AudioWorklet |
| `carrera.ts` | cose la sesión en vivo: micrófono de transmisión con mapa 2D, cámara con vista 3D, público, clima, paradas, radio |
| `frases.ts` | texto de pantalla → frases del guion. Sin nombres propios: dice una versión equivalente |
| `radio.ts` | cola con prioridad (4 bandera, 3 orden, 2 tu auto, 1 charla), voces, cadena de radio |
| `efectos.ts`, `musica.ts` | golpes sueltos, ambientes en bucle, música con fundido |

Los motores se oyen hasta ×2; más rápido, queda el rumor del circuito.

## Rehacer los archivos
```
node tools/audio/motor-prueba.mjs <trabajo>/pruebas              # barrido, pasada, a bordo, pelotón, rumor
python tools/audio/efectos.py <trabajo>/fx "" <trabajo>/pruebas/rumor.wav
python tools/audio/musica.py <trabajo>/musica [pista]
python tools/audio/guion.py > tools/audio/guion.json
python tools/audio/voces.py <ZONOS3> <parakeet> tools/audio/refs <trabajo>/voz [personas]    # sólo graba lo que falta
python tools/audio/referencias.py <VoxCPM2> <carpeta>            # sólo para inventar voces nuevas
python tools/audio/empacar.py <trabajo>                          # → public/audio
```
## Probar
- `node tools/audio/prueba.mjs`: prueba automática (nivel, armónicos, Doppler, paneo, archivos). Página con todos los sonidos: `/tools/audio/demo.html` en el servidor de desarrollo.
- `npx tsx tools/audio/frases-prueba.mts -v`: qué se dice para cada texto de la radio; avisa si algo queda mudo.
- `node tools/audio/probar.mjs salida.wav 40 '/?muestra#carrera/simulacro' '<js>'`: graba lo que suena en el juego.
- En desarrollo, `window.audioDirector` (por ejemplo `audioDirector.say({ papel: 'ing', claves: ['ad.8', 'ahora'] })`).

Si cambia un texto en `carrera/relato.ts` o `textos.ts`, correr la prueba de frases.
