# Pendientes cruzados (de los informes de cierre)
- **UI:** de lo que `world/index.ts` exporta fuera de `WorldApi`, falta mostrar voces (`VOICE_TITLE`, `memoryText`), clima (`climateMods`, `climateOf`), `raceBoosts` y `documentary` (pantalla documental sin empezar; logros tampoco).
- **guion-historias:** faltan 76+ sucesos; `maqueta-dedo` y `estacionamiento` no citan un hecho; falla de tipografía en `correlacion/finSuerte`; sacar `juvenil-tentado` de `PENDIENTES` (mundo ya agregó `promise:<tipo>`).
- **guion-prensa:** sin empezar. **Hoy el juego no tiene ruedas de prensa ni notas largas.** Cambiaron nombre y género de tres voces fijas: ver `src/content/voices.ts`.
- **render (circuito y autos):** seguir con `WebGLRenderer`; cielo y nubes con `@takram/three-atmosphere`, `three-clouds` y `three-geospatial` (MIT), resolver sol bajo y noche. Sonido y voces: sin investigar.
- **Antes de publicar:** confirmar los términos de uso de OpenF1 (en el repo sólo hay constantes derivadas).
- **guion-prensa:** debe los textos `neg.*`, `mkt.*`, `src.*`, `rum.*`, `sco.*` y `people.*`; hoy salen de un respaldo.
- **Textos de técnica:** las claves `fac.*`, `dev.*`, `warn.*`, `concept.*`, `led.*`, `upd.*`, `dec.*` y `moment.*` (unas 75; cómo listarlas, en `tecnica.md`) no tienen texto en `src/content`.
- **guion (de negocio):** revisar que tengan texto `dec.*`, `mom.*`, `com.*`, `board.longTerm*`, `board.demand*`, `board.promise*`, `board.moneyAsked`, `boss.left`, `led.*`, `mor.lostFp1`.
- **tecnica:** la filosofía audaz del auto nuevo parece algo favorecida; medir con 25 partidas antes de tocarla.
- **guion-prensa (textos de personas):** sin texto en `src/content` ni `src/ui`: `dec.` asExpected, houseRules, rulesBroken, rulesHeld, scoutHigh, scoutLow, signing, staffSigning, release; `led.` academySign, buyout, buyoutIn, juniorSeat, scoutTrip, signOn, tpc; `mom.podiumGuest`; `people.` placedNow, placedNext.

## De geodatos (24/12/2026)
- **Usuario/main:** decidir si se acepta OpenF1 (CC BY-NC-SA, no comercial) y MultiViewer (sin licencia conocida) como base de `public/tracks/*/track.json` en un repo público.
- **render-circuito:** todavía no hay escenas ni lector; el formato propuesto está en `docs/progreso/geodatos.md`. En 7 circuitos la calle de boxes se encima con la pista (lista en la misma nota).

## De pantallas-carrera (24/12/2026)
- **motor (`insight.ts`, pronóstico de llegada):** `expectedFinish` y `whatIf` erran más que suponer que nadie se mueve. Medido el 24/12 en 22 carreras (Baréin 8, Mónaco 6, Monza 8; 6 autos por carrera, sólo los que terminan; `strategy.ts` cambió ese mismo rato, conviene repetirlo). Error medio en puestos de `expectedFinish` contra el puesto actual, al 15, 35, 55 y 75 % de carrera: Baréin 3,3/2,7/2,8/2,0 contra 2,7/2,4/1,9/1,4; Mónaco 3,3/3,3/2,9/2,5 contra 4,0/3,7/2,1/1,6; Monza 4,3/3,6/2,8/1,8 contra 1,9/1,7/2,6/1,0. El rango de `whatIf` (misma orden de ritmo) contiene el puesto final 24 a 50 % de las veces, con 1,4 a 4,2 puestos de ancho. Ese rango es el «Termina 13.º a 16.º» de las tarjetas y de «¿Y si…?», así que hoy promete más de lo que sabe. No mostramos `expectedFinish`.
- **motor (`undercutGain`):** promete de más. Medido el 24/12 en 24 carreras (Baréin, Monza, Barcelona; 82 casos en los que el de adelante contestó 1 a 3 vueltas después): con margen anunciado de 0,7 a 2 s se gana el puesto 50 % de las veces (n=16), de 0 a 0,7 s 19 % (n=16), de −0,7 a 0 s 36 % (n=14), menos de −0,7 s 13 a 19 % (n=36). Los rivales deciden con esta misma cuenta. La pantalla no muestra los segundos.
- **motor (bandera roja con lluvia):** Mónaco, `weatherSeed` 41×7717, partida de muestra. Colapinto tenía ordenada una parada, salió la roja, pasó a intermedios en la calle, corrió una vuelta y volvió a entrar solo a poner DUROS con la pista en 0,48; a la vuelta siguiente el muro pidió intermedios otra vez. Sospecha sin comprobar: la orden de parar sobrevive a la bandera roja y se cumple con la goma del plan de seco. Además `strategies()` sólo da planes de seco con la pista mojada (la pantalla los esconde desde 0,1 de agua).
- **interfaz (`Shell.tsx`):** con el fin de semana abierto, el botón celeste de arriba sigue diciendo «Ir al circuito». Convendría que diga la sesión que sigue («Ir a la práctica 1») y lleve a `carrera/<sesión>`.


## De interfaz (24/12/2026)
- **render / pantallas-carrera:** nadie lee `prefs.fpsCap`, `showFps`, `cameraShake`, `motionBlur` ni `subtitles`: por eso no se muestran en Opciones. Avisar cuando se usen.
- **interfaz:** en `correo`, la solapa dice «Sin leer 29» y el contador del menú 22 (uno cuenta los partes semanales y el otro no): unificar.
- **guion-historias:** hay dos Martas entre los personajes fijos (Marta Iriarte, jefa de mecánicos, y Marta Lindqvist, jefa de gabinete): cambiar un nombre.
- **voces y noticias (nucleo/mundo):** `SessionResult.orders` trae las órdenes de equipo de la carrera (`{lap, teamId, order, front, back, accepted, done, reason}`), propias y ajenas.
- **datos (circuits.json):** `tyreWear` no da las paradas reales en varias pistas (Miami, Montreal, Hungaroring y Zandvoort altos; Suzuka, Silverstone, Barcelona y Lusail bajos). El motor usa `WEAR_FIT` de `engine/tyres.ts` en su lugar; las pantallas que muestren desgaste por circuito deberían leer `circuitWear()` para no contradecirlo.
- **motor:** se aflojaron a ojo dos límites de tests que fallaban: velocidad con VSC (0,78 → 0,82) y vuelta con lluvia (1,07 → 1,03). Buscar el dato real y decidir si se corrige el motor o el límite.

## De gestion (24/12/2026)
- **gestion (sigue):** balance a 10 años, `bots.ts`, tabla de jefes y juveniles. Orden en `gestion.md`.
- **pantallas-carrera / interfaz:** las causas del informe se miden contra lo esperado: `Explanation.vs === 'expected'`, con `vars.esperado` y `vars.final`. Conviene titular «Esperábamos 16.º, terminó 6.º»; las causas suman esa diferencia.
- **interfaz / calendario:** usar `techApi.estimateError(s)` (`area` en puntos, `weightKg`) en vez de los ±1,5 y ±1,6 fijos.
- **interfaz (opciones):** `consultame` sigue sin efecto propio; el juego ya no lo pone por defecto salvo en `staff`.
- **guion:** faltan textos de `dec.swap` y la noticia `fin.sponsor.renewed` (renovación; antes usaba `fin.sponsor.new`).
- **tipos (de motor, `session.ts`):** pasar ahí lo que queda en `mgmt/augment.ts` (`PuElementState.km/since`) y borrar ese archivo.
- **gestion (`core/mgmt/decisions.ts`):** `base()` corta en el primer `:` y por eso `biz:pos:<equipo>` y `standing.team` no entran en `LOWER`: terminar 4.º cuando esperabas 2.º da «mejor». Cuaderno ya lo muestra bien; falta el correo de revisión y los contadores `core:goodCalls/badCalls`.
- **gestion (técnica):** `estimatedRatings`/`publicError` no usan `intelOn(s, equipo)`; el informe de GPS promete «el análisis rival ahora es más preciso» y hoy no cambia nada.
- **pantallas-equipo → gestion:** exponer `pitForecast(s, plan, semanas)` → {tipica, malas, cansancio, carreras}; hoy `boxes/datos.ts` repite la cuenta de `pitWeek` (lo usa solo si existe).
- **pantallas-equipo → gestion:** `warn.atrOver` suma como ocupadas las corridas que reservan proyectos que ya salieron del túnel (`tech/develop.ts`, `usedRuns`).
- **pantallas-equipo:** lo que falta de las nueve pantallas del equipo está en `pantallas-equipo.md`.
