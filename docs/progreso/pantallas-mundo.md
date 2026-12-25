# pantallas-mundo (12 pantallas de `src/ui/screens`)

Carpetas mías: finanzas, patrocinadores, directorio, agenda, prensa, politica, clasificacion, rivales, historia, logros, cuaderno, documental. No toco nada más.

## Estado
1. **clasificacion**: hecha. Probado con clic «Respaldar a Colapinto». Falta mirar: 390 px, sin carreras, Ferrari/Mercedes, 1920.
2. **finanzas**: hecha (Caja y tope / Presupuesto / Conseguir plata / Libro). Probado con clic: cambiar 2 partidas, pedir a los dueños, préstamo. Falta: crisis, exceso de tope, 390 px.
3. **agenda**: hecha (planificador de papel, reparto exacto de resultados, lo que queda afuera). Probado: anotar 3, sacar 1, avanzar 3 días.
4. **patrocinadores**: hecha (auto con calcos de cada marca, ficha, oferta con regateo, vencimientos). Probado: cortar, oferta, pedir más, firmar.
5. **directorio**: hecha (carta de los dueños, escalera confianza→aviso→plazo→afuera, qué pasa según el puesto final). Probado: anotar reunión, plazo forzado, renunciar.
6. **politica**: hecha (hemiciclo de la Comisión con FIA y FOM como llaves, pasillo, proponer, comisarios). Probado: votar, pasillo, proponer, protestar.
7. **rivales**: hecha (carriles por equipo con ritmo y estrenos por fecha; `#rivales/<equipo>` con duelo fecha por fecha pasado y calculado, zonas, operaciones, memoria). Probado: mandar fotos, entrar por fila.
8. **prensa**: hecha (conferencia con frases, contradicciones y promesas avisadas antes de contestar; tapa por edición con cabezal propio de cada medio; lo que dijiste; trato de cada medio). Probado: 3 respuestas, navegar notas, tapa llena y con una sola nota.
9. **cuaderno**: hecha (puntería: cada decisión como punto entre «mucho peor» y «mucho mejor»; promesas con plazo y pedir un cambio). Recalcula el juicio porque `core/mgmt/decisions.ts` lo da vuelta en `biz:pos` y `standing.team` (anotado en PENDIENTES).
10. **historia**: hecha (cinta de campeones 1950 a hoy, `#historia/1975`; `#historia/records` con «a punto de pasar a», ganadores por circuito y datos curiosos; `#historia/vos` con tu camino, oficio y rasgos, lo que se va a recordar y la cuenta de la suerte). Anda sin equipo. Probado: elegir año con clic, las tres solapas. **Sin mirar:** el gráfico de la suerte con datos (se forzó, quedó fuera de la captura), y la última pasada de retoques (etiquetas de la cinta por apellido, camino más angosto) sólo se verificó sin errores.
11. **logros**: SIN EMPEZAR (sigue el cartel «se está armando»).
12. **documental**: SIN EMPEZAR (sigue el cartel).

Las diez hechas cargan sin errores de consola ni desborde a 1440×900 y `npx tsc --noEmit` no da errores en mis carpetas.

## Qué falta y plan
1. **logros** (pregunta: «¿qué me falta ganar?»): vitrina con estantes y trofeos dibujados en SVG, los ganados con fecha y los que faltan en silueta con lo que piden. Datos: `query('achievementsList', …)` → `{id,title,desc,done,date?}[]`; definiciones en `core/mgmt/world/achievements.ts`. Tiene que andar sin equipo y con cero logros.
2. **documental** (pregunta: «¿cómo fue tu año?»): escenas a pantalla completa, con avance solo, pausa y línea de tiempo abajo. Datos: `documentary(s, año, 'season'|'fired')` de `@core/mgmt/world` → `{year,title,scenes:[{date,title,text,weight}],costs,gone,closing}`. El correo de estreno enlaza con el parámetro `<año>:season` o `<año>:fired`. El título «Una escena» es genérico: no mostrarlo (historia ya lo oculta). Prever año con menos de 3 escenas.
3. **politica**: las decisiones que llegan por correo (defensa, apelación, directiva, favor, Concordia: `choices[].action` con `w:defend:`, `w:appeal:`, `w:directive:`…) hoy se contestan sólo en Correo. Falta traerlas a la pantalla, como hace directorio con `chooseInbox`.
4. **Voces de la fábrica y clima**: `VOICE_TITLE`, `memoryText`, `climateMods`, `climateOf` y `raceBoosts` no se muestran en ninguna pantalla.
5. **390 px**: ninguna mirada (directorio tiene captura sin desborde, sin mirar). **1920**: ninguna.
6. **Estados sin mirar**: clasificacion sin carreras; finanzas en crisis y pasada del tope; agenda en fin de semana y sin equipo; directorio con pedido pendiente; politica con casos abiertos, con más de una propuesta y con palabra dada; rivales sin equipo; prensa sin equipo y con reacciones; cuaderno vacío.
7. Pasada de mejora (regla 18) contra las mejores referencias: sin hacer.

## Consultas
Ninguna abierta. Dos elecciones mías para revisar: los colores de las marcas históricas de `historia/anios.ts` son tonos propios, no oficiales; la chance de que salga una votación (`politica/votos.ts`) es un cálculo mío con lo que el jugador puede saber (0,94 / 0,40 / 0,03 por lectura), no sale del motor ni está calibrado.

## Decisiones
- Una pregunta por pantalla y una forma distinta para cada una. Finanzas: «¿Llego a diciembre?» (caja con franja) y «¿Entro en el tope?» (barra por tramos).
- `clasificacion/comun.ts` tiene las ayudas compartidas: `mio`, `ask`, `chance`, `outlook`, `sandbox` (copia para preguntar «¿y si…?»), `odds` (prueba en copias).
- `outlook` lleva ruido (DRIFT .65, LIFT .4) calibrado con 3 temporadas archivadas: error 1,72 sin ruido, 1,13 con ruido.

## Cómo probar
Servidor único en :5317. Herramientas en `/tmp/claude-0/s/446207330628/scratchpad/pantallas-mundo/`: `gen.mjs` (arma partidas), `shot.mjs <fixture> "ruta1,ruta/param" pc|m|hd` (capturas, desborde, errores), `act.mjs` (clics). Partidas: alpine-jul, ferrari-abr, alpine-despido, merc-28.
Si `src/content/press` está a medias (lo escribe guion-prensa) la app no carga: `SINPRENSA=1 node shot.mjs …` pone un suplente sólo en ese navegador.

Más detalle de los guiones: `node gen.mjs <equipo> <hasta> <salida> <semilla>` (5 s por media temporada); `FULL=1` captura la página entera; `act.mjs <partida> <ruta> <nombre> [tamaño]` lee por la entrada estándar código con `p, shot(n), val("expresión con s y t"), click(texto), btn(nombre), log()`. Las capturas van a `cap/`. Partidas: alpine-pr (la más nueva, con prensa real), alpine-jul, ferrari-abr, alpine-despido, merc-28 (sin equipo, 2 años archivados). Esa carpeta es temporal: si no está, se rehace con Playwright, `http://localhost:5317/?muestra` y `window.pc` (`useApp`, `navigate`). Para forzar una situación: `import('/src/core/mgmt/…')` dentro de la página y después `window.pc.useApp.setState((x) => ({ rev: x.rev + 1 }))`.

## Trampas
- `run` y `useGame` salen de `@app/store`; `query`, de `@app/api`; `say`, de `@ui/kit`. Para importar de `@core/mgmt/...` va primero `import '@core/mgmt/api'`.
- El color de un equipo puede ser igual al rojo de «mal» o al del rival: en rivales, `propio()` cambia el tuyo si se confunden.
- `r.country` es el nombre; `Flag` usa `r.nat`. `raced()` y `togo()` devuelven listas.
- `finde` también usa clases `.fin-`: no repetir nombres con finanzas.
- Los selectores `.xxx header` alcanzan los `header` de `Panel`: usar `> header`.
- `ranking` y `estimatedRatings` son estimaciones con margen; no mostrar `carRatings` de un rival, que es la verdad.
- Las noticias de carrera (`content/news`) las estaba escribiendo guion-prensa: la tapa llena se probó con notas inventadas en el navegador.
