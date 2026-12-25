# gestion (src/core/mgmt, types/{game,api}.ts, tests/mgmt, tools/balance salvo engine-*, tools/season) — sigue `gestion-2`, 25-12-2026
Sigue a nucleo, negocio, personas, tecnica y mundo: sus notas valen salvo lo que se corrige acá.
## Hecho
1. **Nivel de equipos.** `teams.json` = auto de las fechas 1 a 6 (la partida arranca en enero y cada uno desarrolla). El generador (`tools/season/teams_pu.py`) usaba sensibilidades viejas y no descontaba al piloto; ahora usa las medidas en sesión (`tools/balance/sens-report.ts`) y `AUTO` = déficit sin piloto. `lapgain.ts` y `quickResult` usan la misma cuenta que el motor. Medido con `level-report.ts` (22 pistas × 6): los 11 a ±0,1 del real (Racing Bulls 2,20 → 1,57; real 1,56). Pole gana 58 % con el motor (56-65) y 55 % en rápido. P5 del motor 0,80 contra 0,62: es ruido de clasificación, pedido a `motor` en PENDIENTES.
2. **Tope.** A la IA se le guarda la plata de choques que faltan (`techBudget`): 4 excesos en 264 años-equipo, todos < 1 %. El equipamiento amortiza dentro del tope (`facilityDepreciationM`), hay impuesto y dividendos (plan.ts) y las indemnizaciones no cuentan.
3. **Patrocinio de los chicos** (`marketPotentialM` = 102 + 483·calor^3,6), con ingresos reales de 2025 (BlackBook/Sportico). Además la IA con la fábrica 8 niveles por debajo del promedio arma un plan de obras con aporte de los dueños (tech/ai.ts) y un equipo que gasta menos del 70 % del tope tres años seguidos busca comprador (sale.ts). Haas en manos de la IA, 4 partidas de 10 años: dos se venden y vuelven al 7.º-9.º, dos quedan 11.º (57 y 85 % del tope). Ya no se hunde siempre.
4. **Bot prolijo** (`manager-bot.ts`): reserva choques y auto siguiente, frena contrataciones y foco sin lugar en el tope, hasta tres obras a la vez. Desde hoy también entrena y hace descansar a los boxes y mejora esa instalación (antes no los tocaba: 53 puntos los seis años; ahora 70, parada 2,50 → 2,37 s). En 24 semillas de Haas el puesto medio de 2029-31 pasa de 7,9 a 6,6.
5. **Errores:** `lowerIsBetter` en decisions.ts (terminar más atrás ya no da «mejor»); `publicError(s, equipo)` baja hasta 60 % con lo que averiguaste; `usedRuns` no cuenta proyectos fuera del túnel; `peopleApi.pitForecast`; `topCauses` muestra hasta dos renglones más si el resto pesa más que la causa principal, y hay causas de relargada y de «lo pasaron N veces»; rueda de prensa en la presentación del auto (`world:launchPress`); triunfos, podios y poles de 2025 en `newgame.ts`.
6. **Diez años (3 semillas, `season-report`):** 4 a 6 campeones de pilotos y 4 de equipos por partida, 2 a 8 ganadores por año, caja de los grandes 150-270 M sin dispararse, 5 → 48 retiros. Cambio de puesto de un año a otro 1,53 (real 1,41; antes 1,89) y siguen entre los cuatro primeros 3,04 (real 3,16; antes 2,81): se achicó el azar del auto nuevo con cambio de reglamento (`wildness`, tope de ±6,5 puntos en nextcar.ts; retoque de regs.ts). Se mide con `tools/balance/year-jump.py`.
7. **Juveniles:** aprenden al 76 % (`JUNIOR_PACE`), camadas inventadas 3,5 puntos mejores, menos reales de golpe: F2 66,7 → 72 (2029) → 67; F3 55,5 → 62 (2028) → 54. Antes 73,8 y 51-55. Sueldo tope en ofertas de la IA (llegaba a 122 M, ahora 95).
8. **Concepto audaz (25 partidas, Alpine):** cierre +0,21 s contra +0,07 del equilibrado y −0,02 del seguro: algo favorecido. Techo 5,5 → 4,5 y riesgo 0,27 → 0,32; la IA ya cuenta el azar extra del reglamento nuevo.
9. **Agenda y propuestas:** las reuniones de negocio usan las frases de `content/agenda.ts` más el dato (`vars.data`); la voz no elogia una recorrida que salió mal; al aceptar un puesto se cierran las otras propuestas.
10. **Registro de pases:** al guardar se tiraba lo nuevo (`slice(-400)`) y las noticias contaban pases viejos: corregidos save.ts, news.ts y hooks.ts.
11. **Butaca perdida por una lesión (corregido, trababa la partida):** `ensureDriver` (weekend.ts) usaba `setSeat` para un reemplazo de una carrera: si faltaban titular y suplente, el tercero se quedaba con la butaca sin contrato y el cierre de mes se cortaba (`teamOutlook`). Ahora `lendCar` (bridge.ts) presta sólo el auto, y drivers.ts tolera las partidas que ya estén así.
12. **Pruebas nuevas:** `tests/mgmt/gestion-reglas.test.ts` (21).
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
## Bots tramposos (`tools/balance/bots.ts`, Alpine, 5 años × 3 semillas; puesto medio)
Equilibrado 5,5. Ninguna receta gana por más de un puesto: dejado 8,7 · tacaño 8,7 (3 despidos) · comprador compulsivo 8,7 (en rojo) · todo al año próximo 8,6 · nada al próximo 8,1 · alternado 8,2 · sólo piso 8,1 · sólo alerones 8,6 · sólo peso 8,7 · siempre seguro 6,0 · ingenieros al máximo 5,9 · obras al máximo 5,9 · nunca repara 6,3 (2 despidos) · firma todo patrocinio 5,9 · dos paradas siempre 6,0. Siempre audaz dio 4,7 con 3 semillas; con 10 queda igual al equilibrado (5,68 y 5,70).
## Falta, en orden
Primero: repetir la tabla de jefes y la de bots, que son anteriores al bot con boxes y al arreglo de la butaca.
(a) edad media de la F1: sube de 28 a 29,8 en diez años (mirar cuántos debutan); (b) pasos de 5 o más puestos en un año: 5 % contra 1,7 % real; (c) autopsia con `Session.fork`, `SessionResult.orders` en noticias; (d) puesto por fecha en `archive` (PENDIENTES).
## Trampas
6 años ≈ 14 s por partida. Todo cambio que gaste azar mueve las semillas: comparar promedios de 3 a 6. `calib2026.json` nunca se importa en el juego. Cada invierno se copia ~35 % de la distancia al mejor: 0,1 s más de desarrollo por año valen ~0,3 s a los 3-4 años; la calidad técnica pesa más que la plata sola.
