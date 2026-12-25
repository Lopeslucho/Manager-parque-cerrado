# gestion-2 (sigue a gestion; mismas carpetas) — EN CURSO, 25-12-2026
**1. Nivel de equipos: hecho.** `teams.json` = auto de las fechas 1 a 6 (la partida arranca en enero y cada uno desarrolla). Causa de los niveles torcidos: el generador (`tools/season/teams_pu.py`) usaba sensibilidades viejas y no descontaba al piloto. Ahora usa las medidas en sesión (`tools/balance/sens-report.ts`) y `AUTO` = déficit sin piloto. `lapgain.ts` (SENS, PU_SENS) y `quickResult` (`carScore`, `areaWeights`, `DRIVER_PCT`, fallas como en `sim.ts`) usan la misma cuenta: motor y rápido dan lo mismo.
Medido con `tools/balance/level-report.ts` (22 pistas × 6, contra fechas 1-6 reales): los 11 equipos a ±0,1 (Racing Bulls 2,20 → 1,57, real 1,56). En partida, clasificación rápida: P5 0,52 (0,54), P10 1,24 (1,58); con motor completo P5 0,75 (antes 1,03). Pole gana 58 % en 88 carreras del motor (56-65), 55 % en `quickResult`. Puntos 2026 de 8 partidas casi calcados a los reales.
Lo que queda de P5 (motor 0,80, real 0,62) NO es `teams.json`: es ruido de vuelta y errores en clasificación (ver PENDIENTES, motor).
**2. IA y tope:** `techBudget` le guarda a la IA la plata de choques que faltan; excesos de 7 a 4 en 264 años-equipo, todos < 1 %.

# gestion (src/core/mgmt entero, types/{game,api}.ts, tests/mgmt, tools/balance salvo engine-*) — CORTADO a pedido el 25-12-2026
Sigue a nucleo, negocio, personas, tecnica y mundo (sus notas valen salvo lo que se corrige acá). Con el último cambio: `npx vitest run tests/mgmt` 147 de 147; tsc sin errores propios.
**Cambios de esta sesión y por qué**
1. **Amortización dentro del tope** (desde 2026 no hay límite aparte de inversión): `life`, `equipmentYearM`, `facilityDepreciationM` en tech/facilities.ts; `facilityInfo().next.capYearM` nuevo en api.ts. Se quitó `biz.assets`.
2. **Tope sin usar en medianos:** la IA contrata en serie y paga horas extra (tech/ai.ts); costos técnicos con inflación (`priceIndex` en parts.ts). **Mercedes acumulando:** impuesto a la ganancia (31/12), dividendo en dos pagos (30/6 y 31/12) y costo comercial de los socios grandes (`ACTIVATION`, `TAX` en business/config.ts; `profitTax`, `dividends` en plan.ts).
3. Las indemnizaciones de personal no cuentan en el tope; la IA ya no despide en masa. Se planifica al 98,5 % del tope (`CAP_MARGIN`, plan.ts) y, sin margen, el auto siguiente gasta un tercio (nextcar.ts): Ferrari se pasaba por 1 M.
4. **Gangas de fin de año** (`lateMarket`, people/model.ts): sin contrato para el año próximo el piloto pide menos desde octubre, y 38 % menos si quedó a pie. Había pilotos de 88 sin butaca pidiendo 17 M.
5. Herramientas: `tools/balance/boss-table.ts` (tabla de jefes; `--team`, `--newteam solid`, `--kinds`, `--seeds`, `--grid`), `manager-options.ts`, y en manager-bot.ts patrocinio en persona, aporte del dueño, pilotos y técnicos mejor elegidos, y perillas `TUNE`.
**Medido con todo junto, puesto 2026-2031, 3 semillas** (`boss-table.ts --seeds 3 --grid`)
| Equipo y jefe | Semillas 1, 2 y 3 | Promedio |
|---|---|---|
| Haas prolijo | 10-9-10-10-8-7 · 8-9-7-8-10-6 · 9-10-10-8-5-7 | 9,0 9,3 9,0 8,7 7,7 6,7 |
| Haas dejado | 10-10-11-11-11-11 · 8-10-11-9-11-11 · 9-11-10-10-10-11 | 9,0 10,3 10,7 10,0 10,7 11,0; 3 despidos (2028-31) |
| Haas manirroto | 10-11-11-11-11-11 · 9-11-11-11-11-11 · 9-11-11-11-11-11 | 9,3 y 11 fijo; 3 administraciones (2028-29) |
| Racing Bulls prolijo | 6-7-4-6-6-7 · 6-8-6-3-5-5 · 6-6-6-5-3-9 | 6,0 7,0 5,3 4,7 4,7 7,0 |
| Racing Bulls dejado | 6-7-10-9-10-10 · 6-9-10-8-9-9 · 6-9-8-8-10-10 | 6,0 8,3 9,3 8,3 9,7 9,7 |
| Racing Bulls manirroto | 7-10-9-9-10-10 · 7-5-11-11-10-11 · 7-7-10-9-10-10 | 7,0 7,3 10,0 9,7 10,0 10,3 |

Parrilla: grandes 97-100 % del tope; medianos 77-91 % en 2026-27 y 91-95 % en 2031 (12-23 M sin usar; antes 45-64); **Haas en manos de la IA se hunde**: del 68 al 49 % del tope y 11.º. Caja de cierre de Mercedes 146-180 M (antes 443). Campeones variados salvo una corrida con seis de Mercedes (tanda de Haas, 3.ª lista).
Haas prolijo con 6 semillas, sin `CAP_MARGIN` ni el cambio de nextcar: 8,8 9,2 9,0 8,3 8,7 7,3; ritmo contra la media de los rivales −0,55 → −0,04 s/vuelta.
**Meta a medias:** dejar el equipo solo se paga y llevarlo bien rinde, pero Haas mejora claro recién al 5.º o 6.º año (se pedía 3 a 5). Elegir concepto audaz, más obras, más foco en el auto siguiente o esperar a octubre por los pilotos no dio mejor puesto (6 semillas; diferencias dentro del azar).
**Problema visto:** Racing Bulls prolijo gasta 102-113 % del tope desde 2029: `manager-bot.ts` contrata ingenieros sin mirar el lugar en el tope. Sus puestos de esos años están inflados.
Equipo nuevo prolijo con todo junto: una sola semilla, 12-12-12-10-10-9, sin administración. Medición anterior a todo (prolijo 12-12-11,7-11,3-11-11, administración en 2 de 3).
**Por qué cuesta subir:** cada invierno se copia ~35 % de la distancia al mejor, así que 0,1 s más de desarrollo por año valen ~0,3 s recién a los 3-4 años. La calidad técnica (Haas 1,02; grandes 1,17) pesa más que la plata: 60 M extra por año no alcanzaron. En 2027-28 Haas queda corto de caja y pierde ingenieros.
**Sin comprobar:** `--newteam solid` con 3 semillas; efecto de `lateMarket` en sueldos y campeones.
**Falta, en orden:** (a) que el bot respete el tope, repetir la tabla y mirar la caja corta de 2027-28; (b) administración del equipo nuevo bien manejado; (c) `season-report` 10 años × 3 semillas; (d) juveniles (personas.md): F2 y F3 crecen de más hasta 2029; (e) `bots.ts`, nunca ejecutado: que `equilibrado` use `boss(s,'prolijo')`; (f) pruebas de prácticas 1 vendidas, dificultad, `spareMail`, amortización, impuesto, dividendo y `lateMarket`; (g) concepto audaz con 25 partidas (`tech-report.ts concepto 25 alpine`); (h) autopsia con `Session.fork`, `SessionResult.orders` en noticias, `augment.ts`, exportaciones de `world/index.ts`; (i) triunfos 2025 en 0 (newgame.ts:49).
**Trampas:** 6 años ≈ 14 s por partida; ~1 min por tanda en 2 procesos. Todo cambio que gaste azar mueve las semillas: comparar promedios de 6. `calib2026.json` nunca se importa en el juego.
