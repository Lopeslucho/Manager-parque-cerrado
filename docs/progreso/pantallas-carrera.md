# pantallas-carrera (`finde`, `carrera`): traspaso (cerrado el 25/12)
Carpetas: `src/ui/screens/{carrera,finde}` y `src/app/raceLoop.ts`. Encargo: docs/encargos/pantallas-comun.md y pantallas-carrera.md. Diseño que manda: docs/DISENO-JUEGO.md §5. Kit: docs/UI-GUIA.md. Lo de otras áreas: PENDIENTES.md, «De pantallas-carrera». Compila; un fin de semana se juega entero.

**25/12, `carrera-vivo` (cerrado).** Hecho y mirado en el navegador:
- **Franja del duelo** sobre el mapa (`duelo.ts` elige y calcula, `Duelo.tsx` dibuja): quién persigue a quién, hueco, tendencia, las últimas 8 vueltas en barras (amarillo = a menos de 1 s) y si le alcanza la carrera. Una sola pelea por vez: la tuya, o la de la punta si es cerrada.
- **Radio con lo que pasa** (`relato.ts`): caza, defensa, cuenta regresiva de las últimas cinco, paradas de los de al lado, quejas del piloto. Una frase por auto y por vuelta como mucho; sin azar, así una carrera retomada dice lo mismo.
- **Final** (`raceLoop.direct`): con pelea a menos de 1,3 s, las tres vueltas anteriores van a 2× y la última a 1×; sin pelea, la última va a 4× y frena al 70 %. Vale para autos doblados. Cuando llegaron los tuyos, 8×.
- Puesto de llegada por auto (`insight().finishRange`, `.field`); «Esperábamos 12.º, terminó 14.º» en cartel e informe (también en celular); botón de arriba con la sesión que sigue; undercut en palabras («4 de cada 5») con la chance ya calibrada; el fantasma «Si para» sólo si hay parada prevista o SC.
- `src/content/race` sigue vacío: la radio usa textos propios.

## Vista 3D (`carrera-3d`, 25/12)
- `camara.ts`: lo elegido (`useCamara`, guardado en `localStorage` `pc-vista-pista`) y el estado de la vista. `Vista3D.tsx`: crea `RaceView` con import diferido la primera vez que se pide y la deja armada mientras dure la sesión; nombres sobre los autos, rótulo, barra de cámaras, subtítulos de radio, contador de cuadros. En desarrollo queda `window.vista3d`.
- Vistas: Mapa, Diferencias, 3D, 3D y mapa (M). Cámaras: U transmisión, O a bordo, J persecución, H helicóptero, Y boxes; K agranda la imagen. Tocar un auto lo sigue; en transmisión queda fijo hasta soltarlo.
- Sucesos: `v.oyentes` (en `sesion.ts`). `director.propose(auto)` lleva la cámara al auto por el que la dirección bajó la velocidad.
- Vuelve al mapa si no carga, si se pierde WebGL más de 4 s o si va a menos de 8 cuadros/s durante 12 s («Seguir en 3D» lo fuerza).
- Mirado con el motor real en Baréin: grilla, largada, a bordo, Safety Car, choque de Colapinto, repetición, bandera roja y parada. Corregido: grilla vacía antes de arrancar (`history.ts`), la cámara repetía el mismo suceso 25 s, boxes y repetición con el auto corrido de carril, calle de boxes a oscuras de noche (`TrackWorld.torres`).
- Mirado además: práctica 1 (sin nadie en pista la transmisión muestra tu garaje; en clasificación se cambió igual, sin volver a mirar), Monza con lluvia, imagen ancha, ojos del piloto, teclas, clic en la torre y vuelta sola al mapa por lentitud. Al salir quedan 0 geometrías, 0 texturas y el contexto de WebGL suelto.
- Reloj de la parada en el rótulo (`v.cajon`). El apellido de Zhou Guanyu salía al revés: corregido en `v.apellido`.
- **Sin mirar:** celular (el CSS está, sin una sola captura); decisión abierta con la imagen ancha (K); subtítulos de radio; sonido con la cámara 3D (se conecta con `raceView`, no se escuchó); clasificación con un auto tuyo en vuelta; tocar un auto en la imagen (el clic falló a 1 cuadro/s, se cambió a la hora del evento en `rig.ts` y no se volvió a probar); bandera roja con la toma nueva desde arriba; el Safety Car en persona (se vio la fila, no el auto); reloj de la parada; choque en repetición (se miró un sobrepaso); pérdida de WebGL.
- **Calidad alta y ultra sin mirar:** Mónaco en alta no llegó a dibujar en 100 s por software. Todo lo mirado es en baja.
- **Falta, en orden:** 1. fluidez y calidades en una PC con placa de verdad. 2. Lo de «Sin mirar». 3. Un poste puede tapar la toma en Baréin. 4. Explanadas vacías de los callejeros, Safety Car y mecánicos de cerca (`pista3d.md`).
- **Trampas:** `insiste` en `pc-vista-pista` evita que una prueba por software vuelva sola al mapa. El 3D tapado no dibuja, pero sigue en memoria. `director.reset()` corre en cada salto de tiempo y conserva el suceso pendiente. Los sucesos entran a `RaceView` una sola vez. En clasificación tus autos no salen solos: `autoStrategy` en los guiones.
- Guiones: `cd /tmp/claude-0/s/446207330628/scratchpad/carrera-3d && node j3.mjs ./b1.mjs` (largada y a bordo), `b2` (Safety Car, choque, repetición, roja), `b3` (parada), `b4` (`SES=Q|FP1`, imagen ancha y fugas al salir). 1600×900, WebGL por software: 1 cuadro por segundo, así que saltan con `loop.jump` y tapan el 3D mientras tanto.

## Qué hay en `carrera/`
- `index.tsx`: carga pista y motor, crea `Vivo`, retoma `weekend.liveSave`, guarda cada 20 s y al ocultar la pestaña, aplica el resultado. En desarrollo queda `window.vivo`.
- `sesion.ts` (`Vivo`): une motor, `raceLoop.ts` y `registro.ts`. Todo pasa por `v`: `usePulso(ms)`, `useUi(sel)`, `v.mandar(cmd, aviso)`, `v.orden/puesto` (corrige el cuadro del motor tras la bandera), `v.tiempoSeg` (tiempo del segmento en clasificación), `v.proxima/tramo/caida/juegos/nafta`, `v.muro` (`insight`), `v.antes` (undercut), `v.garaje` (prácticas), `ultimaSalida` (frena si un auto tuyo se queda sin vuelta), `llegadas` (puesto final por radio).
- `registro.ts`: hora de paso cada ~50 m, vueltas, paradas (también con bandera roja, `roja`), momentos para repetir. `dibujo.ts`, `geo.ts`, `Mapa.tsx`: mapa en dos canvas; lo fijo que dependa de un estado nuevo se suma a la firma del fondo.
- Paneles: `Muro` (rejilla, teclas, solapas de celular), `Barra`, `Torre`, `Auto`, `Parar`, `Decision`, `Garaje`, `Puesta`, `Radio`, `Estrategia`, `Diferencias` (solapa Ritmo), `Vueltas`, `Clima`, `Final`. Textos en `textos.ts`; programa de prácticas en `programa.ts` (queda en `localStorage`).
## Qué hay en `finde/`
`index.tsx` (cabecera, recorrido, solapas por `param`, novato, simulacro, novedades), `datos.ts` (`useConsulta`: clona la partida, porque `buildSession` de carrera cambia la grilla), `Previa`, `Puesta`, `Plan` («Si pasa…»), `Jefe`, `Informe` (también `Resultado` y `Papeles`). Reusa `car-mandos` y `car-nota` de `carrera.css`.

## Probado en Chromium con clics, sin errores de consola
Baréin: fin de semana entero. Mercedes en Barcelona con roja forzada en la 22, y en Monza; Haas en Hungría; Alpine en Spa con lluvia hasta el final (y sus informes). Miami: clasificación sprint y sprint. Celular a 390: novato en práctica 1, práctica, clasificación, carrera, cartel final, informe y papeles, sin desborde. «Al próximo segmento», simulacro, guardar y retomar. Fluidez: 60 fps a 1440 y 1920 en 1×, 8× y 32× (p95 17 ms); con el procesador ocupado por otra tarea bajó a 51.
**Sin probar:** entrar al simulacro desde `nueva`; Cadillac y equipo propio; roja con decisión en celular.

## Regla 18: contra la transmisión 2026 y el muro real
Primera pasada: batería del rival, cuándo se alcanzan, undercut permanente (hecho). Segunda pasada, 25/12, las tres más grandes: (1) faltaba el pronóstico de la pelea que la transmisión pone en pantalla: franja del duelo; (2) la radio no tenía urgencia: `relato.ts`; (3) el final pasaba a la misma velocidad que el resto: `raceLoop`. La vista de TV y el sonido ya están (25/12).
## Fallas conocidas
En la regla «Si para ahora» se pisan nombres muy juntos.
## Falta, en orden
1. Vista 3D: medir fluidez en una PC con placa de verdad; celular sin mirar. 2. Más variantes de radio (hoy 2-3 por situación). 3. En el informe, «perdió lo demás de a poco» puede ser la causa más grande: PENDIENTES (`debrief.ts`).

## Guiones de prueba
Están en `/tmp/claude-0/s/446207330628/scratchpad/pantallas-carrera/` (temporal: puede borrarse). Desde ahí: `SZ=pc|hd|m Q=muestra=alpine node j.mjs ./guion.mjs`; capturas en `cap/<nombre>-<SZ>.png`; imprime la consola si hay errores. Usan el Vite de :5317. `g3` carrera entera hasta la fábrica, `g6` práctica 1, `g8` clasificación, `q3` tiempos de Q3, `q5` última salida, `f1`/`f2` `finde`, `sp` sprint, `s1` simulacro, `mo` Mónaco (con `SZ=hd`), `ll` lluvia, `r1`/`r2` guardar y retomar, `m1` celular (con `SZ=m`), `en` batería y estrategia, `cl` final con Dirección (`PISTA`, `D` = vueltas que faltan), `eq` carrera entera con otro equipo (`ROJA=22`), `rl` lluvia entera, `s2` sprint, `nv` celular, `uk` undercut y saltos, `fp` fluidez. Mediciones del motor, desde la raíz del repo: `npx tsx --tsconfig ./tsconfig.json <ruta>/pred.ts bahrain 1,2,3` (pronóstico), `uc.ts` (undercut), `nafta.ts`, `soc.ts` (batería).
