# Pendientes cruzados (de los informes de cierre)
- **Antes de publicar:** confirmar los términos de uso de OpenF1 (en el repo sólo hay constantes derivadas).

## De geodatos (24/12/2026)
- **Usuario/main:** decidir si se acepta OpenF1 (CC BY-NC-SA, no comercial) y MultiViewer (sin licencia conocida) como base de `public/tracks/*/track.json` en un repo público.

## De interfaz (24/12/2026)
- **datos (circuits.json):** `tyreWear` no da las paradas reales en varias pistas (Miami, Montreal, Hungaroring y Zandvoort altos; Suzuka, Silverstone, Barcelona y Lusail bajos). El motor usa `WEAR_FIT` de `engine/tyres.ts` en su lugar, y las pantallas leen `circuitWear()`. Convendría corregir el dato.

## De gestion-2 (25/12/2026)
- **motor (energía):** lo eléctrico casi no vale en sesión: 10 puntos más de `ersHarvest` dan 0,00 s en clasificación y 0,01 en carrera; de `ersDeploy`, 0,07 y 0,04 (en la vuelta teórica, 0,09 y 0,13). El umbral de reparto (`thetaFor`, `cal.thetas`) sale del auto de referencia, así que un auto que recupera o gasta mejor termina con batería sin usar. Habría que corregir el umbral con el `hEff`/`kEff` de cada auto. Después, medir de nuevo con `npx tsx tools/balance/sens-report.ts Q 0|1` y pasar los valores a `mgmt/tech/lapgain.ts` y al generador `tools/season/teams_pu.py`.
- **motor (clasificación):** los niveles de `teams.json` ya son los reales; lo que infla al 5.º (0,80 % contra 0,62 en las fechas 1-6) es ruido: el mejor auto de cada equipo varía 0,55 de una fecha a otra (real 0,36-0,41) y el segundo de los cuatro grandes queda a 0,43 de su compañero (real 0,20). Sólo en clasificación, con `lapNoise` y `cornerNoise` a la mitad el 5.º baja a 0,75, y con `errRate` 0,3 a 0,73. Además la pista mejora poco de Q1 a Q3 (0,45 %; real cerca de 0,9): por eso los últimos quedan a 3,3 % y no a 4,1. Medir con `tools/balance/level-report.ts` (acepta `TUNE='{...}'`).
- **guion (de gestion-2), `content/press/temporada.ts`:** la rueda de la presentación del auto (`launch`) ya sale, y es antes de los ensayos: sacarle `launch` a `t-pretemporada` («En los ensayos nadie muestra todo») y sumar tres o cuatro preguntas propias de ese día.
- **guion (de gestion-2), `content/press/facts.ts`:** `transferLog` tiene lo más nuevo adelante; el `.reverse()` de la línea 62 hace que `L.find` tome el pase más viejo de los últimos 45 días. Sacarlo.
- **créditos (de gestion-2), `docs/creditos/negocio.md`:** sumar las fuentes de ingresos 2025 por equipo (BlackBook Motorsport, «F1 team financial performance»; Sportico) y la del tope de Williams (formula1.com, revisión del tope 2025).

## De gestion (24/12/2026)
- **gestion:** `consultame` sigue sin efecto propio (opciones no lo muestra); borrarlo del tipo o darle uno.
- **tipos (de motor, `session.ts`):** pasar ahí lo que queda en `mgmt/augment.ts` (`PuElementState.km/since`) y borrar ese archivo.

## De guion-prensa (25/12/2026)
- **motor y pantallas (de `guion-2`):** la plancha tiene en 2026 un mínimo de 8 mm (sección C, art. C3.6.1.d, edición 21), y el juego usa 9 mm en `mgmt/stewards.ts`, `engine/setup.ts` y `ui/screens/finde/datos.ts`.
- **audio (de `guion-2`), `src/audio/carrera.ts`:** cada línea de radio trae ahora `dice` (clave grabada que significa lo mismo). Usarla cuando `dicho(...)` da null hace sonar 152 frases más; el cambio exacto y las frases por grabar están en `audio-frases.md`.
- **motor (de `guion-2`):** con Safety Car hay autos que intercambian puestos en pista varias veces (Silverstone, semilla 1, clima 7, vueltas 50-51: 15 pases con bandera `sc`, los mismos dos autos ida y vuelta). La radio ya no los cuenta, pero la torre sí se mueve.
- **main:** las muestras de `node_modules/.cache/parque` son viejas y dicen «Marta Lindqvist» (la jefa de gabinete es Signe Halvorsen): rehacerlas con `npx tsx src/app/muestra.mts`.

## De pantallas-2 (25/12/2026)
- **mundo o gestion:** guardar en `archive` el puesto por fecha y las fechas de cada carrera archivada: el documental y la historia hoy los recalculan con `perRound`.
- **motor y stewards:** cuando pasen la plancha a 8 mm, avisar para cambiar `ui/screens/finde/datos.ts` a la vez.

## De main (25/12/2026)
- **motor (falla `tests/engine/session.test.ts`, «lluvia de punta a punta», 34 de 35):** desde que cambiaron los niveles de `teams.json`, la semilla 1 da 20 vueltas con goma de agua (se piden más de 30) y todas a paso de Safety Car (la mejor, 2,01 de la pole). Medido en Spa, 14 vueltas, `rainProb` 1 y `startWetness` 0,35, semillas 1 a 6: 20, 56, 38, 47, 36 y 17 vueltas de agua; de unas 250 vueltas, entre 60 y 200 son con blandos. Antes de tocar la prueba, mirar por qué con lluvia segura casi toda la carrera se corre en seco. Los tiempos con intermedias (1,14 a 1,16) están bien.
- **gestion:** en el informe a 10 años, semilla 3, Haas en manos de la IA queda muerto: 0 puntos en 2033-35, a 4 s de la pole y con la caja en −2 M. Un equipo así en la realidad se vende o recibe plata: darle una salida (venta, inversor o ayuda técnica). Los saltos de 5 o más puestos son 5,1 % (real 1,7 %).

## De visual (25/12/2026)
- **pantallas-carrera, `carrera/carrera.css` línea 80:** en el celular el cartel del duelo queda de 50 px de ancho y el texto se sale del fondo: `.car-pista .car-due { max-inline-size: calc(100% - 340px) }` le gana a la regla de `.es-movil`. Cambiar esa línea a `.car:not(.es-movil) .car-pista .car-due { … }`.
- **mundo (`SaveMeta`) y pantallas `titulo` y `cargar`:** el auto de un equipo propio sale siempre con el diseño «flecha», porque la ficha de la partida no guarda la decoración elegida. Guardar `livery` en `SaveMeta` y usarlo en `titulo/index.tsx` y `cargar/index.tsx`.
