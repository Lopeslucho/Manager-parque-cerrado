# guion-prensa: nota de progreso (25/12/2026)

Dueño de `src/content` y `tests/content`; en nada más se escribe (salvo esta nota y `PENDIENTES.md`). Contratos de claves y variables: `src/content/INDICE-PRENSA.md`, `types.ts` y `src/core/mgmt/world/content.ts`.

## Estado por punto del encargo
| # | Punto | Estado |
|---|---|---|
| 1 | Claves sin texto | Hecho. `labels.ts`, `explain.ts` (unas 400 claves), `documentary.ts` |
| 2 | Ruedas de prensa | Hecho. 190 preguntas, 3 o 4 respuestas cada una, en `press/` |
| 3 | Noticias y comentarios | Hecho. 187 claves, 969 variantes, 273 comentarios, en `news/` |
| 4 | Radio y relato (`race/`) | Hecho y conectado. Unas 800 frases, 15 decisiones, campeonato en vivo. Sin voz: `audio-frases.md` |
| 5 | Ayuda, glosario, guía (`help/`) | Hecho. 150 términos, guía de 12 pasos, consejos y ayudas; cifras comparadas con `regs.json` y con los PDF de la FIA |
| 6 | Historias y sucesos | Hecho. 182 sucesos (128 nuevos), 26 cadenas con consecuencia a largo plazo, arreglos anotados resueltos |
| 7 | Agenda y logros | Hecho. 23 actividades, 259 frases; un texto por logro, con las cifras del motor |

Verificado el 25/12: `npx vitest run tests/content --maxWorkers=2` da 40 de 40 (35 s), `npx tsc --noEmit` limpio, y en el navegador salen carrera, glosario, correo y agenda sin errores de consola.

## Cómo listar lo que falta
- Claves de explicación: `npx vitest run tests/content/claves.test.ts` recorre `src/core` y una partida de 230 días; el fallo enumera las que no tienen texto. Hoy, ninguna.
- Claves de noticias: `npx vitest run tests/content/news.test.ts` (busca `emitNews`, `addRumor` y parecidos en `world`, `business`, `people` y `tech`). Hoy, ninguna. Ojo: deja pasar claves `press.x`, `fin.x` y `boss.x` de dos partes que no reconozca, porque se confunden con las de `explain.ts`.
- Para leer lo que sale en partida: `VER=/ruta/archivo.txt npx vitest run tests/content/news.test.ts` (o `press.test.ts`, que además deja `archivo.txt.banco`).

## Formatos, con ejemplo
Plantillas (`text.ts`): `{var}`, `{^var}` mayúscula, `{g:piloto|o|a}`, `{n|punto|puntos}` número y palabra, `{n:k|uno|varios}` sólo palabra, `{?k|sí|no}`. Sin llaves anidadas.

**Noticia** (`news/<familia>.ts`): clave, tono de -1 a 1, ánimo de los comentarios, una variante por renglón `medio ~ título ~ cuerpo`; `true` al final = nota grande.
```ts
'race.oneTwo': N(0.7, 'gana', `
previa ~ Uno y dos de {equipo} en {lugar} ~ {piloto} ganó el {gp} y {companero} terminó segundo.
...`),
```
Si falta una variable (o llega vacía), esa variante se descarta. Agregar siempre al final: `variant` es la posición y queda guardada en la partida. `pl` vale 1 cuando `pieza` es plural. `causa` cruda del motor se traduce con `ROTURA` (`press/facts.ts`). Los `rum.*` se publican como `rumor.*` y algunos traen sólo `piloto` y `equipo`.

**Comentarios** (`news/reacciones.ts`): `REACCIONES[ánimo]`, uno por renglón. Usuarios inventados en `USUARIOS`.

**Pregunta** (`press/*.ts`, atajos en `press/_kit.ts`): `p(id, contextos, quien, medio, peso, texto(s), [C|B|H|E|A(respuesta, titular, ...efectos)], condición)`. `quien`: `''` general, `'d'` piloto, `'t'` equipo rival. C calmo, B audaz, H honesto, E evasivo, A ataque. Condición: `racha>=3 !enCasa pos<meta`, con nombres de `press/facts.ts`. El titular usa sólo variables de `actorVars`.

**Suceso** (`events/*.ts`): formato y atajos en `docs/progreso/guion-historias.md`, `events/_kit.ts` y `fx.ts`.

## Tono
Rioplatense, oficio de cronista. Cada medio tiene su voz (`outlets.ts`). Sin medios reales, sin nada privado ni ofensivo sobre personas reales (tampoco infancia, familia o anécdotas inventadas). No afirmar detalles que el motor no pasa (quién frenó más tarde, cuándo llovió). No cerrar siempre con remate ni repetir la misma forma.

## Trampas
- **Primero los archivos, después el import en el índice.** Un import a un archivo que no existe rompe el juego en el navegador para todos.
- Se activan solos por `import.meta.glob` (`world/wire.ts`): `press/index.ts`, `news/index.ts`, `agenda.ts`, `achievements.ts`, `documentary.ts`. En la interfaz (`ui/kit/text.ts`): `labels.ts`, `explain.ts`, `help/index.ts`.
- La rueda posterior a la carrera corre con la fecha todavía `live`: usar `ultima(s)` de `vars.ts`, no `lastDoneRound`.
- `companero` es apellido en las noticias y nombre completo en `vars.ts` (ahí el apellido es `companeroApellido`).
- `INDICE-PRENSA.md` quedó viejo en tres nombres: el banco se llama `PREGUNTAS` (o `PRESS`), `NEWS[clave]` es `{tono, grande, animo, variantes}`, y no hay `news/alias.ts` (los alias están en `news/index.ts`).

## Qué falta, en orden
1. Correos de plantilla (`inbox/`, vacía): formato propuesto en `guion-historias.md`.
2. Escenarios y dueños: sin textos propios.
3. Que la interfaz muestre `help/` y los logros, y que gestión use `agenda.ts` en las reuniones de negocio (líneas en `PENDIENTES.md`).
4. Grabar las frases de `audio-frases.md`.

## Flojo
- Noticias: en la partida de prueba salen unas 75 de las 187 claves; las otras sólo se probaron con datos de muestra. Las notas de «Vuelta Previa» ya tienen dos oraciones y los análisis de «Tercera Cuerda» no suponen lo que el motor no pasa, pero no se releyó el banco entero.
- Prensa: 42 preguntas no salieron en las tres partidas de la prueba (piden hechos raros). El contexto `launch` no tiene quien lo dispare.
- Sucesos: en cuatro partidas de dos años salieron 161 de los que hay; los demás piden situaciones raras y sólo pasaron por la prueba de datos. Los efectos respetan las escalas, pero nadie midió su peso en la economía a diez años.
