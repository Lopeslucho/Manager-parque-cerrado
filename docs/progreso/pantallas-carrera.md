# pantallas-carrera (`finde`, `carrera`): traspaso
Encargo: docs/encargos/pantallas-comun.md y pantallas-carrera.md. Diseño que manda: docs/DISENO-JUEGO.md §5. Kit: docs/UI-GUIA.md. Lo que falta de otras áreas: PENDIENTES.md, sección «De pantallas-carrera».

## Estado (24/12)
- **`carrera` se juega entera** (Baréin, Chromium a 1440×900, con clics, sin errores de consola, 60 cuadros por segundo a 1× y a 32×): entrar, largada, torre, mapa, dos autos con órdenes, «A boxes», decisiones, Safety Car, bandera roja, saltos, repeticiones, teclas (`?`), final con causas y comparación con el de adelante, informe y vuelta a la fábrica.
- **Práctica 1 y clasificación** corridas enteras: programa por auto que sale solo, puesta a punto en vivo con franjas, corte, última salida posible, tráfico, lo aprendido llega a `weekend.practiceGain`.
- **`finde`: ver abajo qué hay.**

## Cómo está armado `carrera/`
- `index.tsx`: carga pista y motor, crea `Vivo`, retoma `weekend.liveSave`, guarda cada 40 s y al ocultar la pestaña, aplica el resultado. En desarrollo queda `window.vivo`.
- `sesion.ts` (`Vivo`): motor + `src/app/raceLoop.ts` + `registro.ts`. Todo pasa por `v`: `usePulso(ms)`, `useUi(sel)`, `v.mandar(cmd, aviso)`, `v.orden/puesto` (corrige el cuadro del motor tras la bandera), `v.proxima/tramo/caida/juegos/nafta`, `v.muro` (`insight`), `v.garaje` (prácticas), `v.repetir`.
- `registro.ts`: hora de paso cada ~50 m, vueltas, paradas (también las de bandera roja, `roja`), momentos para repetir. `dibujo.ts`/`geo.ts`/`Mapa.tsx`: mapa en dos canvas; si algo fijo depende de un estado nuevo, sumarlo a la firma de `pistaFija`.
- Paneles: `Muro` (rejilla y teclas), `Barra`, `Torre`, `Auto`, `Parar`, `Decision`, `Garaje`, `Puesta`, `Radio`, `Estrategia`, `Diferencias` (solapa Ritmo), `Vueltas`, `Clima`, `Final`. Textos en `textos.ts`; programa de prácticas en `programa.ts` (queda en `localStorage`).
- Nafta: `fuelDelta` del motor sale mal (ver PENDIENTES); la pantalla proyecta con lo gastado y acierta el final (5,0 previstas contra 4,9 reales).

## Falta
1. `finde` entero. 2. Guardar a mitad, recargar y seguir: escrito, sin probar con partida real. 3. Simulacro de punta a punta. 4. Celular: no hay CSS para menos de 760 px. 5. Mónaco, lluvia y 1920×1080 sin mirar. 6. 3D cuando exista `RaceView`. 7. Regla 18: comparar con el muro real y corregir las tres diferencias más grandes.
