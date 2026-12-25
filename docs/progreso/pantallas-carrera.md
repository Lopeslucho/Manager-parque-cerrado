# pantallas-carrera (`finde`, `carrera`): traspaso (cerrado el 24/12)
Carpetas: `src/ui/screens/{carrera,finde}` y `src/app/raceLoop.ts`. Encargo: docs/encargos/pantallas-comun.md y pantallas-carrera.md. Diseño que manda: docs/DISENO-JUEGO.md §5. Kit: docs/UI-GUIA.md. Lo de otras áreas: PENDIENTES.md, «De pantallas-carrera». Compila; un fin de semana se juega entero.

**25/12: no se tocó ninguna pantalla** (el cupo se fue en el motor); sólo se corrió `g3`, una carrera entera en Baréin, y anda. Cambió lo que el motor les da, y falta mirarlo en el navegador:
- `expectedFinish` y `whatIf` ya sirven: error 1,09 puestos contra 1,45 de «nadie se mueve» y el rango acierta 82 % (44 carreras). Se puede mostrar el puesto esperado por auto; al final de la carrera casi no agrega nada.
- `insight().undercut.chance` es nuevo pero NO está calibrado (dice 71 %, sale 49 %): no mostrarlo como porcentaje.
- `strategies()` ahora da planes de agua con la pista mojada; `Estrategia` los esconde desde 0,1 de agua: sacar eso y mirar cómo se ven.
- Pendiente del encargo, sin empezar: informe con «Esperábamos 16.º, terminó 6.º», segunda pasada de la regla 18 y todo «Sin probar».

## Qué hay en `carrera/`
- `index.tsx`: carga pista y motor, crea `Vivo`, retoma `weekend.liveSave`, guarda cada 20 s y al ocultar la pestaña, aplica el resultado. En desarrollo queda `window.vivo`.
- `sesion.ts` (`Vivo`): une motor, `raceLoop.ts` y `registro.ts`. Todo pasa por `v`: `usePulso(ms)`, `useUi(sel)`, `v.mandar(cmd, aviso)`, `v.orden/puesto` (corrige el cuadro del motor tras la bandera), `v.tiempoSeg` (tiempo del segmento en clasificación), `v.proxima/tramo/caida/juegos/nafta`, `v.muro` (`insight`), `v.antes` (undercut), `v.garaje` (prácticas), `ultimaSalida` (frena si un auto tuyo se queda sin vuelta), `llegadas` (puesto final por radio).
- `registro.ts`: hora de paso cada ~50 m, vueltas, paradas (también con bandera roja, `roja`), momentos para repetir. `dibujo.ts`, `geo.ts`, `Mapa.tsx`: mapa en dos canvas; lo fijo que dependa de un estado nuevo se suma a la firma del fondo.
- Paneles: `Muro` (rejilla, teclas, solapas de celular), `Barra`, `Torre`, `Auto`, `Parar`, `Decision`, `Garaje`, `Puesta`, `Radio`, `Estrategia`, `Diferencias` (solapa Ritmo), `Vueltas`, `Clima`, `Final`. Textos en `textos.ts`; programa de prácticas en `programa.ts` (queda en `localStorage`).
## Qué hay en `finde/`
`index.tsx` (cabecera, recorrido, solapas por `param`, novato, simulacro, novedades), `datos.ts` (`useConsulta`: clona la partida, porque `buildSession` de carrera cambia la grilla), `Previa`, `Puesta`, `Plan` («Si pasa…»), `Jefe`, `Informe` (también `Resultado` y `Papeles`). Reusa `car-mandos` y `car-nota` de `carrera.css`.

## Probado en Chromium con clics, sin errores de consola
Baréin: práctica 1, clasificación y carrera enteras, final, informe, papeles, vuelta a la fábrica. Mónaco a 1920×1080: 16 vueltas en vivo y salto al final. Miami con sprint: `finde` entero, delegando las cinco sesiones. Guardar y retomar con partida real (botón y recarga brusca). Simulacro entero. Celular a 390: `finde` antes de la carrera y las cuatro solapas de `carrera`. Lluvia en Mónaco: sólo hasta la vuelta 18.
## Sin probar
Clasificación sprint y sprint en vivo; práctica y clasificación en celular; informe y papeles en celular; carrera con lluvia hasta el final; novato en práctica 1 (los botones no se tocaron); entrar al simulacro desde `nueva`; otros equipos; fluidez después de sumar la batería.

## Regla 18: contra RaceWatch y la transmisión 2026
Las tres diferencias más grandes: (1) no se veía la batería del rival: hecho, en cada auto y como lectura de la torre; (2) no se decía cuándo se alcanzan: hecho («a tiro en 5 v»), pero falta «dónde termina cada uno», que ya se puede hacer porque el pronóstico se corrigió el 25/12; (3) amenaza de undercut permanente: hecha a medias («El que para primero», en palabras), porque el margen del motor promete de más. Los números están en PENDIENTES. Falta también la vista de TV, que espera al 3D.
## Fallas conocidas
En la regla «Si para ahora» se pisan nombres muy juntos.
## Falta, en orden
1. Lo de «Sin probar», empezando por sprint en vivo y lluvia entera. 2. Puesto esperado por auto (el pronóstico ya está bien) e informe contra lo esperado; el margen del undercut espera al motor. 3. Vista 3D cuando exista `RaceView` (`SelectorVista` ya tiene `con3d`).

## Guiones de prueba
Están en `/tmp/claude-0/s/446207330628/scratchpad/pantallas-carrera/` (temporal: puede borrarse). Desde ahí: `SZ=pc|hd|m Q=muestra=alpine node j.mjs ./guion.mjs`; capturas en `cap/<nombre>-<SZ>.png`; imprime la consola si hay errores. Usan el Vite de :5317. `g3` carrera entera hasta la fábrica, `g6` práctica 1, `g8` clasificación, `q3` tiempos de Q3, `q5` última salida, `f1`/`f2` `finde`, `sp` sprint, `s1` simulacro, `mo` Mónaco (con `SZ=hd`), `ll` lluvia, `r1`/`r2` guardar y retomar, `m1` celular (con `SZ=m`), `en` batería y estrategia. Mediciones del motor, desde la raíz del repo: `npx tsx --tsconfig ./tsconfig.json <ruta>/pred.ts bahrain 1,2,3` (pronóstico), `uc.ts` (undercut), `nafta.ts`, `soc.ts` (batería).
