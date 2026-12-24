# gestion (src/core/mgmt entero, types/{game,api}.ts, tests/mgmt, tools/balance salvo engine-*) — CORTADO a pedido el 24-12-2026
Sigue a nucleo, negocio, personas, tecnica y mundo. Cada nota de área está al día; acá va lo cruzado. `npx vitest run tests/mgmt`: 147 de 147 en 46 s. tsc sin errores propios.
**Hecho**
1. Pilotos y personal se firman dentro de `salaryBudget` (`driverBudget`, `room` en people/market.ts; `staffRoom` en staff.ts). Además: piezas compradas ya no se cuentan dos veces (`biz.partsPaid`), curva de patrocinio contra Forbes, premios +6 % anual hasta 2030, el que está lejos aprende de los de adelante (`CATCH_UP`).
2. Causas del informe: se compara contra **lo esperado** (`expectedOrder`: puesto que dan auto, motor y piloto). `Explanation.vs = 'expected'`, `vars.esperado` y `vars.final`; las causas de cada auto suman `esperado − final`. Prueba: tests/mgmt/debrief.test.ts.
3. Las 12 pruebas de core terminan (había un bucle infinito en `play`, no era lentitud).
4. `politics.concorde.shares` y `bonusM` en premios; pactos de personal respetados y su ruptura detectada; prácticas 1 vendidas se corren de verdad (4); noticia doble de patrocinador; dificultad: `reportFog` (ancho de informes) y `boardMercy` (paciencia) en common.ts; tipos sueltos pasados a types/; `scoutTrips()` y `techApi.estimateError()`; `logDecision` al cambiar de piloto. `houseRules`, `initialKnowledge` y `suggestSetup` ya estaban.
5. `quickResult` recalibrado (tabla en nucleo.md) con el informe nuevo tools/balance/quick-report.ts.
**Medido: Haas del jugador, puesto 2026-2031** (`--bot`; ANTES de los puntos 4 y 5: repetir)
| Jefe | Resultado |
|---|---|
| Antes de todo | 8.º → 11.º y administración en 2030, 3 de 3 semillas |
| prolijo, sem. 1-6 | 9-9-11-9-8-8 · 8-9-11-10-10-8 · 8-10-11-9-10-9 · 8-7-9-9-10-9 · 8-10-11-6-10-10 · 8-8-10-8-6-6; sin administraciones; ingresos 235→290 M; ingenieros 190→245; tope usado 62→68 % |
| dejado, 3 sem. | 9.º a 11.º; despido en 2028 en dos |
| manirroto, 3 sem. | 11.º fijo, caja negativa; despido en 2030 en dos |

La meta se cumple a medias: el prolijo no quiebra y mejora desde 2028, pero en 6 años sólo una semilla de seis termina claramente mejor (6.º).
**Liga, 6 años, sem. 4-6** (también antes de 4 y 5): campeones MER-MCL-RBR-FER-MER-RBR, MER-MCL-MCL-MER-RBR-FER, MER-MER-FER-FER-FER-MCL. Mercedes gana 2026 casi siempre y es **correcto**: en la realidad ganó con 736 puntos y 13 triunfos (Antonelli campeón).
**Falta, en orden:** (a) repetir la tabla de jefes con `tools/balance/business-report.ts --bot prolijo|dejado|manirroto`, 3 semillas; (b) `season-report` 10 años × 3 semillas, nunca hecho entero; (c) juveniles (ver personas.md); (d) `bots.ts`, nunca ejecutado: que `equilibrado` use `boss(s,'prolijo')` de manager-bot.ts; (e) medianos con 45-60 M de tope sin usar y Mercedes con más de 500 M de margen de caja; (f) historial 2025 de equipos con triunfos en 0 (newgame.ts:49).
**Trampas:** 1 año ≈ 3 s, 6 años × 3 semillas ≈ 45 s: partir en tandas. Cualquier cambio que gaste azar mueve todas las semillas: comparar promedios, no una corrida. `transferLog` va de lo más nuevo a lo más viejo. `calib2026.json` nunca se importa en el juego.
