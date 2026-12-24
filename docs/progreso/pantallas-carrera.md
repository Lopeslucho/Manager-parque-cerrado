# pantallas-carrera (`finde`, `carrera`): traspaso
Encargo: docs/encargos/pantallas-comun.md y pantallas-carrera.md. Diseño que manda: docs/DISENO-JUEGO.md §5. Kit: docs/UI-GUIA.md.

## Estado real (24/12)
- **El jugador todavía no ve nada nuevo:** `src/ui/screens/carrera/index.tsx` y `src/ui/screens/finde/index.tsx` siguen siendo los carteles de «se está armando».
- En `src/ui/screens/carrera/` están los cimientos: compilan con `tsc`, pero **nunca se vieron en un navegador** ni tienen pruebas. No hay CSS, ni capturas, ni segunda vuelta.
- Sí se probó: el motor corre una carrera entera de Monza por consola (53 vueltas, ~10 s, 4 decisiones, clasificación válida).

## Cómo está armado `carrera/`
- `sesion.ts`: clase `Vivo` = motor + `RaceLoop` (`src/app/raceLoop.ts`) + memoria + repetición. `cargarMotor()` importa `@core/engine`. Se crea con `new Vivo(cfg, motor, s.teams, {clave, pausaDecisiones, saved?, alTerminar})` y se reparte con `<CtxVivo.Provider>`. Paneles: `useVivo()`, `usePulso(ms)` (cuadro actual; el objeto se reutiliza, no guardarlo), `useUi(sel)` (velocidad, decisión, pausa, salto). Órdenes siempre por `v.mandar(cmd, aviso)`. `v.muro` = `insight` de cada auto propio; `v.planes` y `v.proxima(i)` = plan vigente; `v.foco` = auto y rival elegidos; `v.repetir(momento)`. `guardarVivo/leerVivo/borrarVivo` usan `weekend.liveSave` (~330 KB).
- `registro.ts`: `Registro` anota la hora de paso cada ~50 m. Da `brecha`, `tendencia` (s por vuelta), `comparar` (dos vueltas), `ritmo`, `vueltas`, `paradas`, `momentos` (clips de 14 s) y `fraccion(s)` para el reloj.
- `geo.ts` + `dibujo.ts` + `Mapa.tsx`: mapa 2D en dos canvas. El fijo se redibuja sólo si cambia la vista, la bandera o el agua; el móvil, en cada cuadro con interpolación. `<MapaVivo modo="circuito|reloj" mini siPara />` y `<SelectorVista>`. Hace: giro que mejor llena, zoom, arrastre, dos dedos, seguir, tocar un auto, sectores, curvas, zonas, banderas, agua, boxes, SC, viento, peleas, nombres sin pisarse, fantasma «si para» y mecha hasta la entrada de boxes.
- `textos.ts`: todo el español (órdenes, decisiones, radio con `linea()`, motivos de rechazo, acto y pregunta, alerta única, devoluciones de puesta a punto).

## Conexión con createSession
`loadTrack(circuito)` → `api.buildSession(s, kind, geom)` → `new Vivo(...)` → al terminar `run((a, s) => a.applySession(s, v.sim.result()))`, borrar `liveSave` e ir a `finde`. `startWeekend` pide fecha ≥ jueves (`dates[0]-1`). Auto del jugador: `idx % 2` = lugar 0 o 1. Simulacro: `buildDrill`, no se aplica. `whatIf` tarda ~300 ms (pedirlo a mano y de a uno); `insight`, ~85 ms la primera vez por vuelta.

## Falta en `carrera`, en orden
1. `index.tsx` (carga, retomar, salida visible, `blockLeaving`) y `carrera.css` en `@layer screens` (clases `car-…`; `.car-mapa` relativa con los dos canvas absolutos). Ver el mapa andando en Baréin y Mónaco.
2. Torre de tiempos: fila tocable, al de adelante / al líder / vuelta / gomas, corte en clasificación.
3. Barra: vuelta, bandera, acto y pregunta, clima, velocidades 1 a 32, dirección automática con su motivo, saltos.
4. Dos paneles de auto con los 7 datos fijos, órdenes con nombre y «A boxes» (juegos, alerón, puesto esperado).
5. Tarjeta de decisión con cuenta física, recomendación y respuesta planeada. Después «¿Y si…?».
6. Paneles Radio, Estrategia, Diferencias, Vueltas, Clima (radar con el pronóstico) y repeticiones.
7. Práctica y clasificación: garaje, programas, cuándo salir, tráfico, corte. El motor ya las tiene (`practice.ts`, `quali.ts`).
8. Final: tres causas, decisión que más pesó, qué hizo mejor el rival, lo que viene. Teclado completo. 3D cuando exista `RaceView` (src/render/index.ts) y audio.

## Falta en `finde` (todo), en orden
Recorrido jueves a domingo con la próxima sesión → puesta a punto con rangos y programa de práctica → plan de carrera con «si pasa…» (I2) → resultado provisional y papeles FIA (M6) → informe con causas → huecos del jefe (M8), novedades (I5), novato FP1, simulacro (I10), autopsia.

## Decisiones de diseño
- La sesión en vivo es siempre `#carrera/<FP1|Q|RACE|simulacro>`; `finde` prepara, aplica e informa.
- 1440×900: torre 268 px a todo el alto, mapa al centro, panel derecho 344, dos autos debajo del mapa. 1920: 300 y 420. Celular: mapa, solapas y decisión como hoja inferior.
- Dos vistas de la pista: circuito y reloj de diferencias (la vuelta es una esfera medida en segundos). La mecha es el rasgo propio: el plazo se ve como pista que se acorta.
- Diferencias con dos decimales por debajo de 1,5 s: la televisión 2026 pasó a uno y se criticó que no se ve quién está a tiro. Opciones de decisión sin verde ni rojo. Chances en palabras («3 de cada 4»).
- Teclas: espacio pausa, 1 a 6 velocidad, A automática, M vista, Z/X auto propio, B boxes, Enter confirma.

## Pedidos a otros dueños (sin enviar)
- motor: agua por sector en `SessionFrame` (`sectorWet`; el mapa ya lo lee si aparece) y el plan vigente de cada auto.
- núcleo: `breakParcFerme`, `finalizeResult`, `countDrill` y una acción para `liveSave` en `GameApi`; los `link.screen` de las causas (car, weekend, pu…) no coinciden con los ids del registro.

Fuentes: autosport.com (RaceWatch), sportsvideo.org (Strategy Insight), gpfans.com (torre 2026), the-race.com (clasificación 2026).
Scratchpad: /tmp/claude-0/s/446207330628/scratchpad/pantallas-carrera/ (`run1.ts` carrera por consola, `bench2.ts` tiempos). Capturas: copiar scratchpad/interfaz/shot.mjs. Servidor compartido: localhost:5317, partida de prueba `/?muestra=ferrari`.
