# Pendientes cruzados (de los informes de cierre)
- **UI:** mostrar lo que `world/index.ts` exporta fuera de `WorldApi`.
- **negocio:** leer `politics.concorde.shares`.
- **personas:** respetar `pactUntil`.
- **nucleo:** `-0` en `quickResult.ts` (inofensivo).
- **guion-historias:** faltan 76+ sucesos; `maqueta-dedo` y `estacionamiento` no citan un hecho; falla de tipografía en `correlacion/finSuerte`; sacar `juvenil-tentado` de `PENDIENTES` (mundo ya agregó `promise:<tipo>`).
- **guion-prensa:** sin empezar. **Hoy el juego no tiene ruedas de prensa ni notas largas.** Cambiaron nombre y género de tres voces fijas: ver `src/content/voices.ts`.
- **render (circuito y autos):** seguir con `WebGLRenderer`; cielo y nubes con `@takram/three-atmosphere`, `three-clouds` y `three-geospatial` (MIT), resolver sol bajo y noche. Sonido y voces: sin investigar.
- **nucleo:** `houseRules` ya llega y el motor la cumple; sobra la ampliación de `SessionConfig` en `mgmt/augment.ts`.
- **nucleo / causas:** en el informe de Baréin el texto dice «la estrategia perdió 6 puestos» y el valor al lado dice −4; las tres causas suman −5 y los dos autos ganaron 2 puestos desde la largada. Las causas tienen que cerrar con el resultado (contra lo esperado o contra la largada, y decir cuál).
- **nucleo:** correr las 12 pruebas y `season-report` a 10 años con 3 semillas; `bots.ts` nunca se ejecutó; recalibrar `quickResult`; dificultad: ancho de los informes y paciencia del directorio.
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
- **main (tipos):** pasar `src/core/mgmt/people/augment.ts` a `types/api.ts`.
- **personas:** F2/F3 suben de más en 2028-29; repetir el balance de 20 años. Detalle en `personas.md`.

## De geodatos (24/12/2026)
- **Usuario/main:** decidir si se acepta OpenF1 (CC BY-NC-SA, no comercial) y MultiViewer (sin licencia conocida) como base de `public/tracks/*/track.json` en un repo público.
- **render-circuito:** todavía no hay escenas ni lector; el formato propuesto está en `docs/progreso/geodatos.md`. En 7 circuitos la calle de boxes se encima con la pista (lista en la misma nota).

## De pantallas-carrera (24/12/2026)
- **motor (`insight.ts`, pronóstico de llegada):** `expectedFinish` y `whatIf` erran más que suponer que nadie se mueve. Medido el 24/12 en 22 carreras (Baréin 8, Mónaco 6, Monza 8; 6 autos por carrera, sólo los que terminan; `strategy.ts` cambió ese mismo rato, conviene repetirlo). Error medio en puestos de `expectedFinish` contra el puesto actual, al 15, 35, 55 y 75 % de carrera: Baréin 3,3/2,7/2,8/2,0 contra 2,7/2,4/1,9/1,4; Mónaco 3,3/3,3/2,9/2,5 contra 4,0/3,7/2,1/1,6; Monza 4,3/3,6/2,8/1,8 contra 1,9/1,7/2,6/1,0. El rango de `whatIf` (misma orden de ritmo) contiene el puesto final 24 a 50 % de las veces, con 1,4 a 4,2 puestos de ancho. Ese rango es el «Termina 13.º a 16.º» de las tarjetas y de «¿Y si…?», así que hoy promete más de lo que sabe. No mostramos `expectedFinish`.
- **pantallas-carrera (simulacro):** el motor ya lee `drill.forceScLap` (relativo o absoluto), entiende `laps` como vueltas que se corren, carga la nafta justa y termina aunque abandonen los 22. Se pueden borrar `ensayo` y `conSafety` de `carrera/index.tsx`; también vuelve a ser confiable `fuelDelta` (sobran 1 a 4 kg al llegar) y `SessionFrame.order` con la bandera a cuadros.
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
- **voces y noticias (nucleo/mundo):** `SessionResult.orders` trae las órdenes de equipo de la carrera (`{lap, teamId, order, front, back, accepted, done, reason}`), propias y ajenas.
- **datos (circuits.json):** `tyreWear` no da las paradas reales en varias pistas (Miami, Montreal, Hungaroring y Zandvoort altos; Suzuka, Silverstone, Barcelona y Lusail bajos). El motor usa `WEAR_FIT` de `engine/tyres.ts` en su lugar; las pantallas que muestren desgaste por circuito deberían leer `circuitWear()` para no contradecirlo.
