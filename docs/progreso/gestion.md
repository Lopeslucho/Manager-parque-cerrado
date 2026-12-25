# gestion (src/core/mgmt, types/{game,api}.ts, tests/mgmt, tools/balance salvo engine-*, tools/season) — sigue `gestion-2`, 25-12-2026
Sigue a nucleo, negocio, personas, tecnica y mundo: sus notas valen salvo lo que se corrige acá.
## Hecho
1. **Nivel de equipos.** `teams.json` = auto de las fechas 1 a 6 (la partida arranca en enero y cada uno desarrolla). El generador (`tools/season/teams_pu.py`) usaba sensibilidades viejas y no descontaba al piloto; ahora usa las medidas en sesión (`tools/balance/sens-report.ts`) y `AUTO` = déficit sin piloto. `lapgain.ts` y `quickResult` usan la misma cuenta que el motor. Medido con `level-report.ts` (22 pistas × 6): los 11 a ±0,1 del real (Racing Bulls 2,20 → 1,57; real 1,56). Pole gana 58 % con el motor (56-65) y 55 % en rápido. P5 del motor 0,80 contra 0,62: es ruido de clasificación, pedido a `motor` en PENDIENTES.
2. **Tope.** A la IA se le guarda la plata de choques que faltan (`techBudget`): 4 excesos en 264 años-equipo, todos < 1 %. El equipamiento amortiza dentro del tope (`facilityDepreciationM`), hay impuesto y dividendos (plan.ts) y las indemnizaciones no cuentan.
3. **Patrocinio de los chicos** (`marketPotentialM` = 85 + 500·calor^3,6), con ingresos reales de 2025 (BlackBook/Sportico): Haas en manos de la IA ya no se hunde al 49 % del tope: 74 → 66 % en cinco años, puesto 8,7 → 9,3.
4. **Bot prolijo** (`manager-bot.ts`): reserva choques y auto siguiente, frena contrataciones y foco sin lugar en el tope, hasta tres obras a la vez.
5. **Errores:** `lowerIsBetter` en decisions.ts (terminar más atrás ya no da «mejor»); `publicError(s, equipo)` baja hasta 60 % con lo que averiguaste; `usedRuns` no cuenta proyectos fuera del túnel; `peopleApi.pitForecast`; `topCauses` muestra hasta dos renglones más si el resto pesa más que la causa principal, y hay causas de relargada y de «lo pasaron N veces»; rueda de prensa en la presentación del auto (`world:launchPress`); triunfos, podios y poles de 2025 en `newgame.ts`.
6. **Pruebas nuevas:** `tests/mgmt/gestion-reglas.test.ts` (16).
## Tabla de jefes, puesto 2026-2031, 3 semillas (`boss-table.ts --seeds 3 --grid`)
| Equipo y jefe | Promedio por año | Notas |
|---|---|---|
| Haas prolijo | 9,0 7,7 8,7 7,3 8,0 7,3 (con 6 semillas: 8,7 7,8 7,2 6,2 6,8 7,3) | tope 69 → 88 % |
| Haas dejado | 8,3 10,7 11,0 9,7 10,7 10,0 | 2 despidos (2028) |
| Haas manirroto | 9,7 10,7 11 11 11 11 | caja en rojo desde 2027 |
| Racing Bulls prolijo | 7,0 6,0 6,0 8,0 3,5 6,5 (2 semillas) | tope 96-100 % (antes 102-113) |
| Racing Bulls dejado | 6,3 8,7 8,0 7,3 9,3 10,0 | 1 despido |
| Racing Bulls manirroto | 5,7 6,3 7,7 8,3 10,7 10,3 | en rojo desde 2029 |
| Equipo nuevo prolijo | 12 12 12 10,0 8,7 10,3 | sin administración ni despido |

Parrilla: grandes 98-100 % del tope, medianos 79-90 % en 2026 y 91-97 % en 2031; caja de los grandes 150-205 M; 9 corridas de 6 años con 6 campeones distintos.
## Falta, en orden
(a) `season-report` 10 años × 3 semillas; (b) F2 y F3 crecen de más hasta 2029 (`developMonth`, `rollPotential`); (c) `bots.ts` y concepto audaz con 25 partidas; (d) autopsia con `Session.fork`, `SessionResult.orders` en noticias.
## Trampas
6 años ≈ 14 s por partida. Todo cambio que gaste azar mueve las semillas: comparar promedios de 3 a 6. `calib2026.json` nunca se importa en el juego. Cada invierno se copia ~35 % de la distancia al mejor: 0,1 s más de desarrollo por año valen ~0,3 s a los 3-4 años; la calidad técnica pesa más que la plata sola.
