# nucleo (src/core/mgmt/*.ts, src/core/data/index.ts)
**Estado (24-12, 14:53):** todo lo mío compila; `api.ts` tiene las 87 funciones de GameApi (comprobado) más las de `augment.ts`. Datos: todos JSON reales, sin fixtures.
**Módulos.** Partida: newgame, scenarios (12), career, save (migrate, compact). Tiempo: advance (`passDay`, `advanceDay`, `advance`), season, regs. Carrera: weekend (`startWeekend`→`buildSession`→`applySession`→`finishWeekend`, `simulateWeekend(s, run, geom)`), stewards (M6/M7), penalties, standings, debrief, records, quickResult. Diseño: decisions (I1), horizon (I6), whatif (I10, M5). Unión: hooks (contrato y quién asienta cada gasto), subsystems, bridge (respaldos), common, defaults, augment, api.
**Cómo se corre**
- Pruebas: `npx vitest run tests/mgmt/core.test.ts --reporter=verbose` (12 casos). Con la máquina cargada tarda más de 5 min; `-t "partida nueva|fin de semana"` tarda 15 s.
- Temporadas: `npx tsx tools/balance/season-report.ts --years 10 --seed 1` (`--engine` corre carreras y sprints con el motor real; ese modo entero no se corrió).
- Bots I8: `npx tsx tools/balance/bots.ts --years 5 --seeds 2`. **Escrito y compila; nunca se ejecutó.**
**Verificado**
- Después del último cambio (puesta a punto inicial de engine/setup.ts, `houseRules`, kilómetros de tests): sólo los 6 casos de «partida nueva» y «fin de semana», que pasan.
- Antes de ese cambio: también pasaban temporada completa, determinismo con guardar/cargar y seguir sin equipo. Los otros 3 (calendarios hasta 2030, desafíos, Buenos Aires) no llegaron a terminar: se cortaron, no fallaron.
- Antes de ese cambio, 7 temporadas (2026-2032) con los 4 subsistemas, sin errores: 2026 MER 736, FER 673, MCL 495, RBR 477; campeones Russell, Verstappen, Norris, Piastri, Norris, Antonelli, Russell; nadie pasó el tope. La corrida de 10 se cortó por cupo.
- Una carrera con el motor real pasó por applySession sin NaN.
- quickResult se calibró contra 2026 (pole gana 52 %, 44 pases, abandonos 16 %) **antes** del cambio de puesta a punto: hay que volver a medir.
**Falta, en orden**
1. Correr los 12 casos y season-report a 10 años con 3 semillas; recalibrar quickResult (perilla `st` en `prep`, `pm`, `pc`, probabilidad de pase).
2. Con `--engine`: ver que ninguna plancha de la IA pase de 1 y el desgaste de motor (daba 0,011 por carrera y debería dar cerca de 0,06; pedido a motor-fisica, en result.ts `energy / 5200` → `/ 725`).
3. Ejecutar bots.ts; agregar «siempre a fondo» con el motor real.
4. autopsy usa el modelo rápido: pasarla al motor (`Session.fork`) en un Worker. Límite conocido: rearma las tandas con juegos nuevos.
5. Textos en src/content para las claves `hz.*` y `doc.*` (doc.provisional, penalty, gridPenalty, fine, scrutineering, summonsFuel/Plank, dsqFuel/Plank, final).
6. Rendimiento: `restOfYear`/`monthPlan` de negocio eran un 35 % del tiempo (avisado). Toque de queda: cupo simplificado a 4 por año; el real es 6, 5 y 4 según el período.
**Decisiones:** `advanceDay` frena en la fecha del GP con `weekend`; sin equipo las carreras corren solas. `subsystems()` es función por los ciclos de importación. Flags propios con prefijo `core:`. Pedido de tipos: campo propio para el calendario siguiente (hoy flag `core:nextCal`). Boxes con lugar para 12 equipos.
Scratchpad: /tmp/claude-0/s/446207330628/scratchpad/nucleo (cal.ts calibración, eng.ts motor real, t1.ts perfil, r10.txt último reporte). Es temporal: si se borró, no hace falta para seguir.
