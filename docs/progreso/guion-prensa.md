# guion-prensa: nota de progreso (25/12/2026)

Dueño de `src/content` y `tests/content`; en nada más se escribe (salvo esta nota y `PENDIENTES.md`). Contratos de claves y variables: `src/content/INDICE-PRENSA.md`, `types.ts` y `src/core/mgmt/world/content.ts`.

## Estado por punto del encargo
| # | Punto | Estado |
|---|---|---|
| 1 | Claves sin texto | Hecho. `labels.ts`, `explain.ts` (unas 400 claves), `documentary.ts` |
| 2 | Ruedas de prensa | Hecho. 190 preguntas, 3 o 4 respuestas cada una, en `press/` |
| 3 | Noticias y comentarios | Hecho. 187 claves, 969 variantes, 273 comentarios, en `news/` |
| 4 | Radio y relato (`race/`) | Hecho y conectado. Unas 800 frases, 15 decisiones, campeonato en vivo. Sin voz: `audio-frases.md` |
| 5 | Ayuda, glosario, guía (`help/`) | **Sin empezar** (carpeta vacía) |
| 6 | Historias y sucesos | **Sin empezar** lo encargado: faltan 76 o más sucesos y cuatro arreglos (abajo) |

Verificado el 25/12: `npx vitest run tests/content --maxWorkers=2` da 24 de 24 (40 s) y `npx tsc --noEmit` no marca nada en `content`. Después de esa corrida sólo cambió una frase de `news/carrera.ts`.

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
1. **`race/`**: `commentary(ev, ctx, rnd)`, `ticker(ev, ctx)`, `decisionText(ev.decision, ctx)`, `setupText(fb, rnd)` en `index.ts` y `radioFor(ev, ctx)` en `radioMap.ts`; 6 a 12 variantes por evento, subtítulos cortos. Eventos en `src/core/engine/EVENTOS.md`. `ui/screens/carrera/textos.ts` ya tiene un texto propio por suceso, decisión y devolución (`fb.*`), y **hoy no importa `content/race`**: sólo lo menciona en un comentario (ver `PENDIENTES.md`).
2. **`help/index.ts`**: `GLOSSARY` (90 o más; cada uno `id, title, short, long`; la interfaz ya tiene `tope-gastos`, `atr` y `parque-cerrado`), `ONBOARDING` (12 pasos), `SCREEN_TIPS[pantalla]`, `ATTR_HELP`, `TRAIT_INFO`, `PART_HELP`, `FACILITY_HELP`, `MODE_HELP`, `COMPOUND_HELP`, `AREA_HELP`. Pantallas: escritorio correo agenda calendario cuaderno auto desarrollo fabrica motor pilotos mercado personal academia boxes finanzas patrocinadores directorio prensa politica rivales clasificacion historia documental logros finde carrera opciones cargar titulo nueva desafios creditos.
3. **Historias**: 76 o más sucesos (previstos `events/gente, caminos, dinero, fia, aficion, academia`), y subir el mínimo en `story.test.ts` (hoy 54, meta 130); `maqueta-dedo` y `estacionamiento` no citan un hecho; tipografía en `correlacion/finSuerte` (`storylines/`); `juvenil-tentado` (sacar `promise:seat` de `PENDIENTES` en `story.test.ts`); Marta Lindqvist (`cast.ts`, `VOICE_NAMES.cabinet`) pasa a otro nombre en todos los textos, por ejemplo Greta.
4. `agenda.ts` (`AGENDA`: `{name, hint, good[], ok[], bad[]}`) y `achievements.ts`.

## Flojo
- Noticias: en la partida de prueba salieron 74 de las 187 claves; las otras sólo se probaron con datos de muestra, y varias no las emite nadie todavía. Leí una muestra al azar de 32 notas, no el banco entero. Quedan análisis de «Tercera Cuerda» y «Cuaderno de Carga» que suponen detalles que el motor no pasa. Muchas notas de «Vuelta Previa» tienen una sola frase, y el encargo pedía de 2 a 4.
- Prensa: 42 preguntas no salieron en las tres partidas de la prueba (piden hechos raros); sus variables sí se validaron. El contexto `launch` no tiene quien lo dispare.
