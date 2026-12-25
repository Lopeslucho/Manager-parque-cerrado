# Pendientes cruzados (de los informes de cierre)
- **UI:** de lo que `world/index.ts` exporta fuera de `WorldApi`, falta mostrar voces (`VOICE_TITLE`, `memoryText`), clima (`climateMods`, `climateOf`), `raceBoosts` y `documentary` (pantalla documental sin empezar; logros tampoco).
- **guion-historias:** faltan 76+ sucesos; `maqueta-dedo` y `estacionamiento` no citan un hecho; falla de tipografía en `correlacion/finSuerte`; sacar `juvenil-tentado` de `PENDIENTES` (mundo ya agregó `promise:<tipo>`).
- **Antes de publicar:** confirmar los términos de uso de OpenF1 (en el repo sólo hay constantes derivadas).
- **tecnica:** la filosofía audaz del auto nuevo parece algo favorecida; medir con 25 partidas antes de tocarla.

## De geodatos (24/12/2026)
- **Usuario/main:** decidir si se acepta OpenF1 (CC BY-NC-SA, no comercial) y MultiViewer (sin licencia conocida) como base de `public/tracks/*/track.json` en un repo público.
- **geodatos:** en 7 circuitos la calle de boxes se encima con la pista (lista en `docs/progreso/geodatos.md`).

## De pantallas-carrera (24/12/2026)
- **nucleo (`mgmt/debrief.ts`, `topCauses`), de `carrera-vivo` 25/12:** con 3 renglones, «perdió lo demás de a poco, por varias causas menores» puede ser el más grande (Russell en Barcelona: −6 de un total de −4). Si lo que se junta pesa más que la causa mayor, mostrar un renglón más, y sumar «perdió N puestos en la relargada» y «lo pasaron N en pista» (`overtaken`).
- **datos (teams.json), de `carrera-vivo` 25/12:** en clasificación el motor da bien la forma de la grilla, pero el nivel de algunos equipos no es el de 2026 (diferencia media con la pole, motor contra real, 22 pistas): Racing Bulls 2,26 % contra 1,40; Red Bull 0,69 contra 0,47; Audi 1,42 contra 1,76; Haas 1,90 contra 2,26; Williams 2,09 contra 2,72; Aston Martin 2,62 contra 3,90; Cadillac 3,45 contra 3,96. Es lo que infla el 5.º puesto (0,80 % contra 0,54). En partida se nota más: jugando la clasificación de 14 fechas en seco de la muestra, el 5.º queda a 1,03 % de media (real 0,52), el 10.º a 1,9 (1,52) y el 20.º a 4,0 (3,93). Si los valores representan otro momento del año, borrar esta línea.


## De interfaz (24/12/2026)
- **opciones (de `carrera-3d`):** faltan los mandos de temblor de cámara (`cameraShake`, 0-1), desenfoque (`motionBlur`), tope de cuadros (`fpsCap`), contador de cuadros (`showFps`) y subtítulos de radio (`subtitles`). La pantalla de carrera ya los respeta a los cinco; hoy sólo se elige la calidad.
- **opciones o créditos (de `pista3d`):** mostrar en el juego los créditos obligatorios: «© colaboradores de OpenStreetMap (ODbL)», Overture Maps, Copernicus DEM, ESA WorldCover (CC BY 4.0) y «Contains modified Copernicus Sentinel data». Textos en `docs/creditos/pista3d.md`.
- **interfaz:** en `correo`, la solapa dice «Sin leer 29» y el contador del menú 22 (uno cuenta los partes semanales y el otro no): unificar.
- **guion-historias:** hay dos Martas entre los personajes fijos (Marta Iriarte, jefa de mecánicos, y Marta Lindqvist, jefa de gabinete): cambiar un nombre.
- **voces y noticias (nucleo/mundo):** `SessionResult.orders` trae las órdenes de equipo de la carrera (`{lap, teamId, order, front, back, accepted, done, reason}`), propias y ajenas.
- **datos (circuits.json):** `tyreWear` no da las paradas reales en varias pistas (Miami, Montreal, Hungaroring y Zandvoort altos; Suzuka, Silverstone, Barcelona y Lusail bajos). El motor usa `WEAR_FIT` de `engine/tyres.ts` en su lugar; las pantallas que muestren desgaste por circuito deberían leer `circuitWear()` para no contradecirlo.

## De gestion (24/12/2026)
- **guion (de gestion):** falta texto de `led.tax` (impuesto a la ganancia); revisar el del correo `dividendInterim` (business/texts.ts).
- **pantallas-auto y equipo (de gestion):** mostrar `facilityInfo().next.capYearM` al ampliar: «suma X M al tope por año».
- **gestion (sigue):** balance a 10 años, `bots.ts`, tabla de jefes y juveniles. Orden en `gestion.md`.
- **interfaz / calendario:** usar `techApi.estimateError(s)` (`area` en puntos, `weightKg`) en vez de los ±1,5 y ±1,6 fijos.
- **interfaz (opciones):** `consultame` sigue sin efecto propio; el juego ya no lo pone por defecto salvo en `staff`.
- **tipos (de motor, `session.ts`):** pasar ahí lo que queda en `mgmt/augment.ts` (`PuElementState.km/since`) y borrar ese archivo.
- **gestion (`core/mgmt/decisions.ts`):** `base()` corta en el primer `:` y por eso `biz:pos:<equipo>` y `standing.team` no entran en `LOWER`: terminar 4.º cuando esperabas 2.º da «mejor». Cuaderno ya lo muestra bien; falta el correo de revisión y los contadores `core:goodCalls/badCalls`.
- **gestion (técnica):** `estimatedRatings`/`publicError` no usan `intelOn(s, equipo)`; el informe de GPS promete «el análisis rival ahora es más preciso» y hoy no cambia nada.
- **pantallas-equipo → gestion:** exponer `pitForecast(s, plan, semanas)` → {tipica, malas, cansancio, carreras}; hoy `boxes/datos.ts` repite la cuenta de `pitWeek` (lo usa solo si existe).
- **pantallas-equipo → gestion:** `warn.atrOver` suma como ocupadas las corridas que reservan proyectos que ya salieron del túnel (`tech/develop.ts`, `usedRuns`).
- **pantallas-equipo:** lo que falta de las nueve pantallas del equipo está en `pantallas-equipo.md`.

## De guion-prensa (25/12/2026)
- **interfaz (de `guion-2`), ayudas:** `src/content/help` ya tiene glosario (150 términos en diez grupos), guía de 12 pasos, tres consejos por pantalla y ayudas de atributos, rasgos, piezas, instalaciones, modos, gomas, áreas y puestos. Hoy sólo se ve el glosario, y en dos lugares. Falta: una pantalla o panel de glosario con buscador (`GLOSSARY`, `GRUPOS`), `ONBOARDING` en el primer día, `SCREEN_TIPS` en `shell/consejos.ts` (hoy tiene siete frases propias) y los `*_HELP` en los `Tip` de cada barra o botón. `Ayuda` abre el `Modal` adentro de un `<p>`: React avisa por anidado inválido en finanzas; conviene montarlo en un portal.
- **motor y pantallas (de `guion-2`):** la plancha tiene en 2026 un mínimo de 8 mm (sección C, art. C3.6.1.d, edición 21), y el juego usa 9 mm en `mgmt/stewards.ts`, `engine/setup.ts` y `ui/screens/finde/datos.ts`.
- **audio (de `guion-2`), `src/audio/carrera.ts`:** cada línea de radio trae ahora `dice` (clave grabada que significa lo mismo). Usarla cuando `dicho(...)` da null hace sonar 152 frases más; el cambio exacto y las frases por grabar están en `audio-frases.md`.
- **motor (de `guion-2`):** con Safety Car hay autos que intercambian puestos en pista varias veces (Silverstone, semilla 1, clima 7, vueltas 50-51: 15 pases con bandera `sc`, los mismos dos autos ida y vuelta). La radio ya no los cuenta, pero la torre sí se mueve.
- **guion (sigue):** faltan `content/race`, `content/help`, 76 o más sucesos y los arreglos de historias. Orden y formatos en `guion-prensa.md`.
- **mundo:** el contexto de prensa `launch` (presentación del auto) no tiene disparador, así que esas preguntas no salen.
- **interfaz (`app/devState.ts`):** la partida de muestra usa «Marta Iriarte»; revisar que coincida con el nombre de `content/cast.ts` cuando se resuelva lo de las dos Martas.

## De audio (25/12/2026)
- **créditos:** agregar a la pantalla «Voces generadas por computadora con VoxCPM2 y ZONOS3-Mini. No imitan a personas reales. Música y efectos originales.» (lo pide la ficha de VoxCPM2; detalle en `docs/creditos/audio.md`).
- **carrera (de `audio`), `Vista3D.tsx`:** cuando el 3D cae al mapa, los rótulos de autos («6 HAM», «4 VER») quedan flotando sobre el mapa: `Nombres` les pone `visibility: visible`, que gana al contenedor oculto. Alcanza con `display: none` en `.car3.es-oculta .car3-sobre`.
