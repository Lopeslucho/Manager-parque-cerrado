# Pendientes cruzados (de los informes de cierre)
- **UI:** mostrar lo que `world/index.ts` exporta fuera de `WorldApi`.
- **negocio:** leer `politics.concorde.shares`.
- **personas:** respetar `pactUntil`.
- **nucleo:** `-0` en `quickResult.ts` (inofensivo).
- **motor:** el resultado de carrera no trae órdenes de equipo, por eso las voces no las comentan.
- **guion-historias:** faltan 76+ sucesos; `maqueta-dedo` y `estacionamiento` no citan un hecho; falla de tipografía en `correlacion/finSuerte`; sacar `juvenil-tentado` de `PENDIENTES` (mundo ya agregó `promise:<tipo>`).
- **guion-prensa:** sin empezar. **Hoy el juego no tiene ruedas de prensa ni notas largas.** Cambiaron nombre y género de tres voces fijas: ver `src/content/voices.ts`.
- **render (circuito y autos):** seguir con `WebGLRenderer`; cielo y nubes con `@takram/three-atmosphere`, `three-clouds` y `three-geospatial` (MIT), resolver sol bajo y noche. Sonido y voces: sin investigar.
- **nucleo → motor:** pasar `houseRules` (ya está en `SessionConfig`) desde `weekend.ts`; usar `initialKnowledge` y `suggestSetup` de `engine/setup.ts` (si no, los autos fallan el control de plancha).
- **motor-estrategia:** paradas 2,19 contra 1,60 (entran ~16 autos por SC; `tyreWear` desparejo: Miami alto, Suzuka y Shanghái bajos); cesiones entre compañeros 2,65 por carrera (meta 0,3-0,5); intermedios en COTA con carrera configurada en seco. **Nunca probado:** decisiones con auto del jugador, cambio de goma en grilla, `whatIf`, simulacro, autopsia, bandera roja, guardar y restaurar. Falta `EVENTOS.md`, tests `strat-*` y créditos.
- **nucleo / causas:** en el informe de Baréin el texto dice «la estrategia perdió 6 puestos» y el valor al lado dice −4; las tres causas suman −5 y los dos autos ganaron 2 puestos desde la largada. Las causas tienen que cerrar con el resultado (contra lo esperado o contra la largada, y decir cuál).
- **nucleo:** correr las 12 pruebas y `season-report` a 10 años con 3 semillas; `bots.ts` nunca se ejecutó; recalibrar `quickResult`; dificultad: ancho de los informes y paciencia del directorio.
- **motor-fisica:** primero, los autos que quedan a la par (inflan pases y contactos); después, tests. Barcelona da la pole a +0,9/+1,1 s sin explicar. Sin probar: sprint, prácticas, lluvia completa, `drill`, `whatIf`, que dos autos no se superpongan. Ya están `SessionFrame.sectorWet` y `CarFrame.plan`.
- **Antes de publicar:** confirmar los términos de uso de OpenF1 (en el repo sólo hay constantes derivadas).
- **pantallas-gente:** `mercado` completa; `pilotos`, `personal`, `academia` y `boxes` siguen con el cartel (plan en su nota). Sin probar: rechazo y contraoferta, echarse atrás, mandar un ojeador, listas vacías, 1920.
- **guion-prensa:** debe los textos `neg.*`, `mkt.*`, `src.*`, `rum.*`, `sco.*` y `people.*`; hoy salen de un respaldo.
- **personas:** exponer costo y duración de los viajes de ojeadores (la pantalla los tiene copiados a mano).
- **Textos de técnica:** las claves `fac.*`, `dev.*`, `warn.*`, `concept.*`, `led.*`, `upd.*`, `dec.*` y `moment.*` (unas 75; cómo listarlas, en `tecnica.md`) no tienen texto en `src/content`.
- **pantallas-auto:** `fabrica` y `motor` siguen con el cartel (plan en su nota). Sin probar con clics: montar, reparar, emparejar autos, liberar corridas, precintar el concepto.
- **personas (de negocio, traba el balance):** el 1 de enero el relleno de butacas firma pilotos por encima de `salaryBudget(s, equipo).driversM` (Haas: Sainz 20 M con techo 17,1; Bearman 26 M con techo 14,3). Hunde al equipo chico.
- **tecnica (de negocio):** nadie lee `biz.fp1Sold.<equipo>` (práctica 1 vendida a un piloto pago).
- **tipos (de negocio):** `biz?` debería ser campo oficial de `GameState`; hoy es una ampliación en `business/state.ts`.
- **guion (de negocio):** revisar que tengan texto `dec.*`, `mom.*`, `com.*`, `board.longTerm*`, `board.demand*`, `board.promise*`, `board.moneyAsked`, `boss.left`, `led.*`, `mor.lostFp1`.
- **mundo / negocio:** posible noticia doble al firmar un patrocinador principal (`fin.sponsor.new` y la de negocio).
- **negocio:** en la semilla 7, Aston Martin (IA) cerró 2026 en 223 M con tope de 215, con un gasto técnico parecido al de Mercedes (64 contra 57 M): mirar qué otra partida lo pasa.
- **tecnica:** la filosofía audaz del auto nuevo parece algo favorecida; medir con 25 partidas antes de tocarla.
- **guion-prensa (textos de personas):** sin texto en `src/content` ni `src/ui`: `dec.` asExpected, houseRules, rulesBroken, rulesHeld, scoutHigh, scoutLow, signing, staffSigning, release; `led.` academySign, buyout, buyoutIn, juniorSeat, scoutTrip, signOn, tpc; `mom.podiumGuest`; `people.` placedNow, placedNext.
- **motor (para personas):** emitir `type:'decision'` con `{choice, recommended, right?, by?}` y `data.podiumGuest`; no volver a sumar rasgos ni moral, ya vienen en `sessionDriver`. Sin eso, la confianza del muro (I3) no se mueve.
- **main (tipos):** pasar `src/core/mgmt/people/augment.ts` a `types/api.ts`.
- **personas:** F2/F3 suben de más en 2028-29; repetir el balance de 20 años. Detalle en `personas.md`.

## De geodatos (24/12/2026)
- **Usuario/main:** decidir si se acepta OpenF1 (CC BY-NC-SA, no comercial) y MultiViewer (sin licencia conocida) como base de `public/tracks/*/track.json` en un repo público.
- **motor-fisica:** en `track.json`, s=0 es la línea de cronometraje y la largada está `startOffset` m adelante, así que `grid.slot0` puede ser > 0. `pit.limitS0/limitS1/boxS` van en metros sobre la calle de boxes, no en s de pista.
- **motor-fisica / tipos (`src/core/types/session.ts`):** sumar los campos extra `startOffset, clockwise, geo, street?, tunnels?, runoff.dl/dr, pit.width`.
- **render-circuito:** todavía no hay escenas ni lector; el formato propuesto está en `docs/progreso/geodatos.md`. En 7 circuitos la calle de boxes se encima con la pista (lista en la misma nota).

## De pantallas-carrera (24/12/2026)
- **motor-fisica (nafta, medido):** `cal.fuelLap` sobreestima lo que gastan de verdad: 1,47 contra 1,23 kg por vuelta en Baréin (rango de los 22 autos: 1,21-1,25) y 1,04 contra 0,78 en Mónaco (0,75-0,81). Por eso `fuelDelta` larga en −5/−7 vueltas («no llega»), la IA y el ingeniero levantan al máximo las primeras 20 vueltas (`strategy.ts:332`) y todos terminan con 6 a 16 kg de sobra (5 vueltas en Baréin, 13 a 15 en Mónaco). Bajar `fuelLap` al consumo real y cargar para eso. La pantalla ya no usa `fuelDelta` crudo: proyecta con lo gastado en las últimas vueltas.
- **motor-fisica:** con la bandera a cuadros, `SessionFrame.order` y `pos` ordenan por hora de cruce: un rezagado que cruza antes aparece adelante de autos con más vueltas (Baréin semilla 2: PER 2.º en el cuadro, 17.º en el resultado). El resultado está bien; la pantalla lo corrige por su cuenta.
- **motor (`insight.ts`, pronóstico de llegada):** `expectedFinish` y `whatIf` erran más que suponer que nadie se mueve. Medido el 24/12 en 22 carreras (Baréin 8, Mónaco 6, Monza 8; 6 autos por carrera, sólo los que terminan; `strategy.ts` cambió ese mismo rato, conviene repetirlo). Error medio en puestos de `expectedFinish` contra el puesto actual, al 15, 35, 55 y 75 % de carrera: Baréin 3,3/2,7/2,8/2,0 contra 2,7/2,4/1,9/1,4; Mónaco 3,3/3,3/2,9/2,5 contra 4,0/3,7/2,1/1,6; Monza 4,3/3,6/2,8/1,8 contra 1,9/1,7/2,6/1,0. El rango de `whatIf` (misma orden de ritmo) contiene el puesto final 24 a 50 % de las veces, con 1,4 a 4,2 puestos de ancho. Ese rango es el «Termina 13.º a 16.º» de las tarjetas y de «¿Y si…?», así que hoy promete más de lo que sabe. No mostramos `expectedFinish`.
- **nucleo + motor (simulacro):** `buildDrill` manda `laps: 12` con `startLap: 46` y el motor cuenta vueltas de carrera completa: los 22 autos abandonaban en la primera vuelta. La pantalla lo corrige (`ensayo` en `carrera/index.tsx`). Además **nadie lee `drill.forceScLap`**: el Safety Car «garantizado» no existía; la pantalla prueba hasta 14 semillas hasta dar con una que lo traiga (tarda 1 a 5 s). Cuando el motor lo lea, borrar `conSafety`. También: `sim.ts:102` aplica el tope de nafta antes de descontar las vueltas ya corridas (largaban con 9 kg para 12 vueltas y se quedaban todos secos), y **si abandonan los 22 autos la sesión no termina nunca** (queda en Safety Car).
- **nucleo / causas:** el abandono muestra la causa sin traducir («rotura en la vuelta 13: engine»).
- **interfaz (`Shell.tsx`):** con el fin de semana abierto, el botón celeste de arriba sigue diciendo «Ir al circuito». Convendría que diga la sesión que sigue («Ir a la práctica 1») y lleve a `carrera/<sesión>`.


## De interfaz (24/12/2026)
- **pantallas-auto:** el título partido en celular ya está resuelto en el kit (`.pant-tit`): se puede borrar el parche `.des .pant-cab > .u-crece` de `desarrollo.css` (hoy no hace nada).
- **nucleo / gestion:** `settings.delegate[area].mode = 'consultame'` no tiene efecto propio (en `pu` resuelve, en el resto espera al jugador). La pantalla ofrece «Decido yo / Hasta un límite / Resuelven»; el límite (`maxM`, `notIf`) sólo lo leen `manufacture`, `sponsors` y `staff`.
- **render / pantallas-carrera:** nadie lee `prefs.fpsCap`, `showFps`, `cameraShake`, `motionBlur` ni `subtitles`: por eso no se muestran en Opciones. Avisar cuando se usen.
- **negocio (texto):** «cae cerca de Gran Premio de Japón» debería decir «del Gran Premio de Japón».
- **guion / nucleo:** el primer correo dice «Bienvenido a Haas»: el juego no sabe el género del jugador. Alternativa: «Desde hoy, Haas es tuyo» o «Tu primer día en Haas».
- **tecnica:** exponer el margen real de `estimatedRatings` (cuánto pueden errar tus ingenieros por equipo y área). Hoy la ventana de comparar usa ±1,5 puntos fijos y el calendario ±1,6 (`calendario/pista.ts`, `kit/compare.tsx`).
- **negocio (texto):** con equipo propio, «Medirnos contra Cadillac» dice «Terminó 11.º el año pasado»: Cadillac no corrió en 2025.
- **interfaz:** en `correo`, la solapa dice «Sin leer 29» y el contador del menú 22 (uno cuenta los partes semanales y el otro no): unificar.
- **guion-historias:** hay dos Martas entre los personajes fijos (Marta Iriarte, jefa de mecánicos, y Marta Lindqvist, jefa de gabinete): cambiar un nombre.
