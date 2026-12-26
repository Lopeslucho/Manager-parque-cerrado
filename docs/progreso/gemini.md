# Informe de trabajo en `gemini/pulido`

Entorno: VM remota Linux (Intel Xeon @ 2.30 GHz, 4 núcleos, **sin placa de video `/dev/dri` ni parlantes**). Las pruebas de navegador corren en Chromium headless con Playwright (Python) usando `--autoplay-policy=no-user-gesture-required --use-gl=angle --use-angle=swiftshader`.

> **Tarea 1 (fluidez 3D / `quality.ts`):** en espera. No se tocó `src/render/core/quality.ts` ni se tomaron mediciones de FPS por software; queda esperando los FPS reales de tu PC.

---

## Preparación (`b0d55f0`)
- Excluí `tools/borradores/**` en `vite.config.ts` manteniendo `configDefaults.exclude` (`**/node_modules/**`, `**/.git/**`) y `**/dist/**`, sin tocar ningún archivo de `tests/`.
- Resultado: `npm run typecheck` limpio y `npx vitest run` en verde (`21/21` suites, `250/250` pruebas).

---

## Tarea 3 — Sonido y radio de pilotos

### Diagnóstico
Los 9 paquetes Ogg Opus de `public/audio/voz/` (`dir`, `ing1`–`ing3`, `pil1`–`pil4`, `rel`) están íntegros (`886` clips totales, `0` corruptos al validar cabecera `OggS` y rangos de bytes). Además, `tools/audio/demo.html` y `/audio/indice.json` dieron bien (`21` archivos, `19,89 MB`, `0` faltantes; Doppler `0,628` contra `0,629` esperado; paneo izq/der `+11,9` / `+12,9 dB`).

Las voces de piloto (`pil1`–`pil4`) no llegaban a sonar por tres causas combinadas en `src/audio/carrera.ts`:
1. **`this.d.velocidad` congelada al pausar o finalizar:** sólo se actualizaba en `pintor(..., v)`, que deja de ejecutarse cuando `!playing`. Así, `reposo()` seguía llamando `this.hablar(this.d.velocidad)` con el último `v` (p. ej. `16`), descartando las frases finales del piloto (`fin.podio`, `fin.nada`) aun con la bandera a cuadros ya caída.
2. **Prioridad baja para pilotos (`peso = 2`):** en `hablar()`, casi todas las líneas de `y.papel === 'pil'` quedaban en `peso = 2` (incluso `falla`, `gomaFin`, `sucio`, `lockup`, `decepcion`). A `16×` (`v > 8.5`), el filtro `if (v > 8.5 && peso < 3) continue;` descartaba el 100 % de las frases de piloto.
3. **Vencimiento corto en cola (`vale: 6` y `copiado` con `vale: 3`):** detrás de partes largos del ingeniero, las líneas de piloto podían expirar antes de reproducirse; además `copiado` se disparaba para cualquier clave que contuviera `box` (pudiendo duplicarse entre `boxEsta` y `box`).

### Cambios
- `src/audio/carrera.ts`:
  - En `reposo()`: si pasaron >260 ms sin cuadros **o** `!this.s.loop.ui.getState().playing`, resetea `this.d.velocidad = 0` y llama `this.hablar(0)`.
  - En `hablar()`: eleva a `peso = 3` las frases de `y.papel === 'pil'` (y las propias con `x.peso >= 3`, manteniendo `grave = 4` arriba), sube `vale` de `6` a `12` s para `pil`, y limita la respuesta automática `copiado` a `/^box(#|$)/` con `vale: 8` s.

### Mediciones antes y después (Chrome headless, Alpine en Baréin, consola limpia `[]`)

| Métrica | Antes (`audio_check.py`) | Después (`audio_verify_drivers.py`) |
|---|---|---|
| `bus.music` (RMS pico) | `0,1165` (`0,0036` en escritorio) | `0,0787` |
| `bus.sfx` (RMS pico) | `0,3793` (`0,0107` en escritorio) | `0,3443` |
| `bus.engines` (RMS pico) | `0,3809` | `0,4001` |
| `bus.ambience` (RMS pico) | `0,1729` | `0,2170` |
| `bus.voice` (relator, RMS pico) | `0,1686` | `0,2694` |
| `bus.radio` (RMS pico) | **`0,0000`** | **`0,3221`** |
| `salida` (RMS pico) | `0,3211` | `0,2694` |
| Voces emitidas (`alHablar`) | `rel` | `ing2`, `ing3`, `pil1`, `pil4`, `rel` |
| Frases de piloto en carrera | 4 en pantalla, **0 llamadas** | 3 en vivo + 1 final: `pil4` (`falla`, V13 a `16×`), `pil1` (`sucio#2`, V37 a `16×`), `pil1` (`decepcion`, V57 con `vel: 0`) |

Nota honesta: en la segunda corrida de verificación (con `vitest` cargando la CPU en paralelo), el simulacro corto no alcanzó a emitir banderas ni a correr entero en 38 s; en Baréin no coincidieron ventanas en vivo con `dir` ni con una parada de `car 18` (`ing1`), aunque las 9 personas tienen sus `.pak` íntegros y `ing1`/`dir` ya figuraban probados en `docs/progreso/audio.md`.

### Qué tenés que escuchar vos en tu PC (lista corta — acá no hay parlantes)
1. **Mezcla radio vs. motores a `1×`:** verificá que al hablar ingeniero o piloto los motores bajen bien y la frase se entienda sin saturar.
2. **Filtro de casco de los pilotos (`pil1`–`pil4`):** escuchá si el timbre y el ruido de fondo del casco suenan creíbles y si las voces de los dos pilotos se distinguen claramente.
3. **Transición de velocidad `2×` → `4×`/`8×`:** comprobá que el corte de motores cercanos hacia el rumor de pista resulte natural.
4. **Música de bordes:** escuchá el volumen y el fundido en título, escritorio, grilla de largada y final (podio o derrota).
5. **Nivel del relator y efectos:** revisá que `rel`, las luces de largada y las pistolas de boxes no queden ni muy fuertes ni tapados.

### Qué quedó flojo / dudas para Claude
- En `tools/audio/demo.html`, el caso `peloton` sin limitador marca pico `1,393` (en la mezcla real pasa por el compresor/limitador de `Mezcla`). Conviene revisarlo al escuchar en PC.
- Conviene confirmar si a `16×` las frases de piloto en vivo (`goma`, `sucio`, `lockup`) no se sienten demasiado frecuentes si se corre toda la carrera acelerada, o si así (3–4 por carrera) queda justo.

---

## Tarea 4 — Celular (390 px) y rediseño para el pulgar

### Cambios
- `src/content/labels.ts`: agregué `MURO_MOVIL` con los rótulos cortos del muro táctil.
- `src/ui/screens/carrera/Barra.tsx`: barra superior compacta en una sola fila (46 px) en celular con bandera capitalizada (`Verde`, `SC virtual`, etc.) y clima compacto; exporté `Tiempo` para ubicarlo en la zona del pulgar arriba de las solapas.
- `src/ui/screens/carrera/Auto.tsx` y `src/ui/screens/carrera/Garaje.tsx`: exporté `MasOrdenes`, `estadoGaraje` y `ArmarSalida` para reutilizar los mismos modales desde el mando de pulgar sin duplicar lógica ni perder funciones.
- `src/ui/screens/carrera/Pulgar.tsx` (nuevo):
  - `TiraPosiciones`: cinta horizontal deslizable con los 22 autos, puesto, color, código, goma, diferencia/estado, línea de corte en Q/SQ y salto a la torre completa.
  - `MandoPulgar`: cajón plegable con selector de tus dos autos (alertas/batería/estado), brechas tocables, `A boxes`/`Cancelar`/`Órdenes`, botoneras táctiles de `Ritmo` y `Batería` en carrera, y en `FP`/`Q` botones `Que salga`/`Que vuelva`, modal `Puesta a punto` (con `hold`), `Frenar tanda`/`Seguir tanda` e interruptor `Ingeniero`.
- `src/ui/screens/carrera/Muro.tsx`: integré `TiraPosiciones`, `MandoPulgar`, `Tiempo` abajo, `Subtitulo` también en mapa 2D móvil y `AutosMovil` (selector de 1 auto a la vez en `Tus autos` con botón directo a `Puesta a punto` en `FP`). Escritorio intacto (`>= 760px`).
- `src/ui/screens/carrera/carrera.css`: grilla `.car.es-movil` con `barra` / `tira` / `cuerpo` / `pulgar` / `tiempo` / `solapas`, menú `Saltos` abriendo hacia arriba, subtítulo 2D en línea sobre la brújula, espaciado en `.car-autos-sel` y compactación en `@media (max-height: 700px)` para teléfonos bajos (`360×640`).
- `src/ui/screens/finde/finde.css`: en `@media (max-width: 759px)`, `.fin-hora` dejó de forzar scroll horizontal de `660 px` y pasó a tarjetas envueltas al 100 % con el botón `+` alineado en la fila del piloto.
- `src/ui/screens/prensa/prensa.css`: corregí el desborde horizontal de `#prensa` en celular (`417 px` en `KURVENBLATT` por especificidad de `.es-aleman > header strong`) usando `clamp(24px, 8vw, 36px)` y `overflow: hidden` en `.pre-tapa`.

### Qué se midió y qué se vio en pantalla (Playwright + `view_file`)
- Flujo completo en `390×844` (Alpine): `#titulo` → `#nueva` → firma → Australia `#finde` (previa de `FP1` con edición de tandas) → `FP1` en vivo (modal `Puesta a punto`, menú `Saltos` abriendo hacia arriba `bottom: 723 <= trTop: 723`, 16 cambios de solapa) → `Q` en vivo (`Corte`, toggle `Ingeniero`, 12 cambios de solapa) → `RACE` completa (58 vueltas, `Ritmo`, `Batería`, `Órdenes`, `A boxes`, cajón plegado, vuelta 36 y `.car-final`) → `#finde/informe` → semana siguiente entera (`2026-03-08` a `2026-03-13`) por 16 pantallas.
- Resultado: `steps=36 ov_steps=[] bad_tabs=0 errors=0`; todos los objetivos táctiles del muro móvil `>= 40 px` (`sm=0`); el canvas del mapa volvió sano tras cada cambio rápido de solapa (`FP1_c0: 3954`, `Q_c0: 3293`, `RACE_c0: 5006` px no transparentes).
- Hallazgos corregidos tras mirar capturas: bandera en minúscula (`verde` → `Verde`), botón `+` desalineado en `.fin-hora-auto`, `.car-autos-sel` pegado a la línea azul de foco, subtítulo 2D sobre la brújula, cabezal `KURVENBLATT` en `#prensa` (`417 px` → `390/390`) y compactación de `.car-due`/tira/pulgar en `360×640` (`360/360`).
- Escritorio `1440×900` verificado visualmente sin regresiones.

### Qué quedó flojo / dudas para Claude
- En pantallas muy bajas (`360×640`), si aparece el cartel de duelo (`.car-due`) con el cajón de pulgar abierto el mapa queda más chico; plegando el cajón se ve entero.
- En la vista `18_post_escritorio.png` pos-Australia seguía visible `Primeros` (`Paso 1 de 12: Fijate qué te piden`), que se corrige en la Tarea 5.

