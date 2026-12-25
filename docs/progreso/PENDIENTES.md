# Pendientes cruzados (de los informes de cierre)
- **UI:** de lo que `world/index.ts` exporta fuera de `WorldApi`, falta mostrar voces (`VOICE_TITLE`, `memoryText`), clima (`climateMods`, `climateOf`), `raceBoosts` y `documentary` (pantalla documental sin empezar; logros tampoco).
- **guion-historias:** faltan 76+ sucesos; `maqueta-dedo` y `estacionamiento` no citan un hecho; falla de tipografía en `correlacion/finSuerte`; sacar `juvenil-tentado` de `PENDIENTES` (mundo ya agregó `promise:<tipo>`).
- **render (circuito y autos):** seguir con `WebGLRenderer`; cielo y nubes con `@takram/three-atmosphere`, `three-clouds` y `three-geospatial` (MIT), resolver sol bajo y noche. Sonido y voces: sin investigar.
- **Antes de publicar:** confirmar los términos de uso de OpenF1 (en el repo sólo hay constantes derivadas).
- **tecnica:** la filosofía audaz del auto nuevo parece algo favorecida; medir con 25 partidas antes de tocarla.

## De geodatos (24/12/2026)
- **Usuario/main:** decidir si se acepta OpenF1 (CC BY-NC-SA, no comercial) y MultiViewer (sin licencia conocida) como base de `public/tracks/*/track.json` en un repo público.
- **render-circuito:** todavía no hay escenas ni lector; el formato propuesto está en `docs/progreso/geodatos.md`. En 7 circuitos la calle de boxes se encima con la pista (lista en la misma nota).

## De pantallas-carrera (24/12/2026)
- **motor (undercut):** sigue prometiendo de más. Medido el 25/12 en 44 carreras: cuando anuncia 60 a 80 % de chance, sale 49 % (n 41). Las pantallas no deben mostrar el porcentaje.
- **interfaz (`Shell.tsx`):** con el fin de semana abierto, el botón celeste de arriba sigue diciendo «Ir al circuito». Convendría que diga la sesión que sigue («Ir a la práctica 1») y lleve a `carrera/<sesión>`.


## De interfaz (24/12/2026)
- **render / pantallas-carrera:** nadie lee `prefs.fpsCap`, `showFps`, `cameraShake`, `motionBlur` ni `subtitles`: por eso no se muestran en Opciones. Avisar cuando se usen.
- **interfaz:** en `correo`, la solapa dice «Sin leer 29» y el contador del menú 22 (uno cuenta los partes semanales y el otro no): unificar.
- **guion-historias:** hay dos Martas entre los personajes fijos (Marta Iriarte, jefa de mecánicos, y Marta Lindqvist, jefa de gabinete): cambiar un nombre.
- **voces y noticias (nucleo/mundo):** `SessionResult.orders` trae las órdenes de equipo de la carrera (`{lap, teamId, order, front, back, accepted, done, reason}`), propias y ajenas.
- **datos (circuits.json):** `tyreWear` no da las paradas reales en varias pistas (Miami, Montreal, Hungaroring y Zandvoort altos; Suzuka, Silverstone, Barcelona y Lusail bajos). El motor usa `WEAR_FIT` de `engine/tyres.ts` en su lugar; las pantallas que muestren desgaste por circuito deberían leer `circuitWear()` para no contradecirlo.
- **motor:** siguen a ojo dos límites de tests: velocidad con VSC (0,82) y vuelta con lluvia (1,03). Dato real ya buscado (2019-26): vuelta con VSC 1,345 veces la verde; mejor vuelta con intermedias 1,06 a 1,20 de la pole seca. Falta medir el motor igual y corregirlo.

## De gestion (24/12/2026)
- **guion (de gestion):** falta texto de `led.tax` (impuesto a la ganancia); revisar el del correo `dividendInterim` (business/texts.ts).
- **pantallas-auto y equipo (de gestion):** mostrar `facilityInfo().next.capYearM` al ampliar: «suma X M al tope por año».
- **gestion (sigue):** balance a 10 años, `bots.ts`, tabla de jefes y juveniles. Orden en `gestion.md`.
- **pantallas-carrera / interfaz:** las causas del informe se miden contra lo esperado: `Explanation.vs === 'expected'`, con `vars.esperado` y `vars.final`. Conviene titular «Esperábamos 16.º, terminó 6.º»; las causas suman esa diferencia.
- **interfaz / calendario:** usar `techApi.estimateError(s)` (`area` en puntos, `weightKg`) en vez de los ±1,5 y ±1,6 fijos.
- **interfaz (opciones):** `consultame` sigue sin efecto propio; el juego ya no lo pone por defecto salvo en `staff`.
- **tipos (de motor, `session.ts`):** pasar ahí lo que queda en `mgmt/augment.ts` (`PuElementState.km/since`) y borrar ese archivo.
- **gestion (`core/mgmt/decisions.ts`):** `base()` corta en el primer `:` y por eso `biz:pos:<equipo>` y `standing.team` no entran en `LOWER`: terminar 4.º cuando esperabas 2.º da «mejor». Cuaderno ya lo muestra bien; falta el correo de revisión y los contadores `core:goodCalls/badCalls`.
- **gestion (técnica):** `estimatedRatings`/`publicError` no usan `intelOn(s, equipo)`; el informe de GPS promete «el análisis rival ahora es más preciso» y hoy no cambia nada.
- **pantallas-equipo → gestion:** exponer `pitForecast(s, plan, semanas)` → {tipica, malas, cansancio, carreras}; hoy `boxes/datos.ts` repite la cuenta de `pitWeek` (lo usa solo si existe).
- **pantallas-equipo → gestion:** `warn.atrOver` suma como ocupadas las corridas que reservan proyectos que ya salieron del túnel (`tech/develop.ts`, `usedRuns`).
- **pantallas-equipo:** lo que falta de las nueve pantallas del equipo está en `pantallas-equipo.md`.

## De guion-prensa (25/12/2026)
- **guion (sigue):** faltan `content/race`, `content/help`, 76 o más sucesos y los arreglos de historias. Orden y formatos en `guion-prensa.md`.
- **pantallas-carrera:** `ui/screens/carrera/textos.ts` dice que usa `src/content/race` si existe, pero no lo importa. Cuando exista, conectarlo con `import.meta.glob`, como hace `ui/kit/text.ts` con `help`.
- **mundo:** el contexto de prensa `launch` (presentación del auto) no tiene disparador, así que esas preguntas no salen.
- **interfaz (`app/devState.ts`):** la partida de muestra usa «Marta Iriarte»; revisar que coincida con el nombre de `content/cast.ts` cuando se resuelva lo de las dos Martas.
