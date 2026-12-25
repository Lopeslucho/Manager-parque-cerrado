# gestion (src/core/mgmt, types/{game,api}.ts, tests/mgmt, tools/balance salvo engine-*, tools/season) — sigue `gestion-2`, 25-12-2026
Sigue a nucleo, negocio, personas, tecnica y mundo: sus notas valen salvo lo que se corrige acá.
## Hecho
1. **Nivel de equipos.** `teams.json` = auto de las fechas 1 a 6 (la partida arranca en enero y cada uno desarrolla). El generador (`tools/season/teams_pu.py`) usaba sensibilidades viejas y no descontaba al piloto; ahora usa las medidas en sesión (`tools/balance/sens-report.ts`) y `AUTO` = déficit sin piloto. `lapgain.ts` y `quickResult` usan la misma cuenta que el motor. Medido con `level-report.ts` (22 pistas × 6): los 11 a ±0,1 del real (Racing Bulls 2,20 → 1,57; real 1,56). Pole gana 58 % con el motor (56-65) y 55 % en rápido. P5 del motor 0,80 contra 0,62: es ruido de clasificación, pedido a `motor` en PENDIENTES.
2. **Tope.** A la IA se le guarda la plata de choques que faltan (`techBudget`): 4 excesos en 264 años-equipo, todos < 1 %. El equipamiento amortiza dentro del tope (`facilityDepreciationM`), hay impuesto y dividendos (plan.ts) y las indemnizaciones no cuentan.
3. **Patrocinio de los chicos** (`marketPotentialM` = 102 + 483·calor^3,6), con ingresos reales de 2025 (BlackBook/Sportico). Además la IA con la fábrica 8 niveles por debajo del promedio arma un plan de obras con aporte de los dueños (tech/ai.ts) y un equipo que gasta menos del 70 % del tope tres años seguidos busca comprador (sale.ts). Haas en manos de la IA, 4 partidas de 10 años: dos se venden y vuelven al 7.º-9.º, dos quedan 11.º (57 y 85 % del tope). Ya no se hunde siempre.
4. **Bot prolijo** (`manager-bot.ts`): reserva choques y auto siguiente, frena contrataciones y foco sin lugar en el tope, hasta tres obras a la vez. Desde hoy también entrena y hace descansar a los boxes y mejora esa instalación (antes no los tocaba: 53 puntos los seis años; ahora 70, parada 2,50 → 2,37 s). Puesto medio de Haas en 2029-31: 7,9 con el bot viejo (20 semillas) y 6,6 con el nuevo (24). La parada sola no explica tanto; el resto no lo separé.
5. **Errores:** `lowerIsBetter` en decisions.ts (terminar más atrás ya no da «mejor»); `publicError(s, equipo)` baja hasta 60 % con lo que averiguaste; `usedRuns` no cuenta proyectos fuera del túnel; `peopleApi.pitForecast`; `topCauses` muestra hasta dos renglones más si el resto pesa más que la causa principal, y hay causas de relargada y de «lo pasaron N veces»; rueda de prensa en la presentación del auto (`world:launchPress`); triunfos, podios y poles de 2025 en `newgame.ts`.
6. **Diez años (3 semillas, `season-report`):** 4 a 6 campeones de pilotos y 4 de equipos por partida, 2 a 8 ganadores por año, caja de los grandes 150-270 M sin dispararse, 5 → 48 retiros. Cambio de puesto de un año a otro 1,53 (real 1,41; antes 1,89) y siguen entre los cuatro primeros 3,04 (real 3,16; antes 2,81): se achicó el azar del auto nuevo con cambio de reglamento (`wildness`, tope de ±6,5 puntos en nextcar.ts; retoque de regs.ts). Se mide con `tools/balance/year-jump.py`.
7. **Juveniles:** aprenden al 76 % (`JUNIOR_PACE`), camadas inventadas 3,5 puntos mejores, menos reales de golpe: F2 66,7 → 72 (2029) → 67; F3 55,5 → 62 (2028) → 54. Antes 73,8 y 51-55. Sueldo tope en ofertas de la IA (llegaba a 122 M, ahora 95).
8. **Concepto audaz (25 partidas, Alpine):** cierre +0,21 s contra +0,07 del equilibrado y −0,02 del seguro: algo favorecido. Techo 5,5 → 4,5 y riesgo 0,27 → 0,32; la IA ya cuenta el azar extra del reglamento nuevo.
9. **Agenda y propuestas:** las reuniones de negocio usan las frases de `content/agenda.ts` más el dato (`vars.data`); la voz no elogia una recorrida que salió mal; al aceptar un puesto se cierran las otras propuestas.
10. **Registro de pases:** al guardar se tiraba lo nuevo (`slice(-400)`) y las noticias contaban pases viejos: corregidos save.ts, news.ts y hooks.ts.
11. **Butaca perdida por una lesión (corregido, trababa la partida):** `ensureDriver` (weekend.ts) usaba `setSeat` para un reemplazo de una carrera: si faltaban titular y suplente, el tercero se quedaba con la butaca sin contrato y el cierre de mes se cortaba (`teamOutlook`). Ahora `lendCar` (bridge.ts) presta sólo el auto, y drivers.ts tolera las partidas que ya estén así.
12. **Pruebas nuevas:** `tests/mgmt/gestion-reglas.test.ts` (21).
## Sigue `motor-2`, 25-12-2026 (en curso)
- **Salida para el equipo hundido:** faltaba plata, no técnica (Haas gastaba 57-62 % del tope con la caja en cero, dueño familiar y siete años sin comprador). Ahora un equipo que gastó menos del 75 % del tope dos de los últimos tres años consigue un **socio minoritario** (`investorSeason` en sale.ts: 18-30 % del equipo, parte entra a la caja y sube el aporte anual; modelo Otro Capital y Alpine, 2023). Vale también para el jugador, con correo y noticia. Además, al vender un equipo la IA seguía gastando como el dueño anterior (`spendProfile`). Haas último desde 2030: 28 de 36 años → 15.
- **Saltos de 5 puestos o más:** la mitad salía de los años de reglamento nuevo (11 de 66 equipos; real ~3 de 40). Sorpresas del auto nuevo más chicas (`CONCEPTS`, `FLOP_POINTS`, `wildness`) y con reglamento nuevo pesa más quién diseña.
- `archive`: `posRound` en cada fila y `date` en cada carrera; las canceladas ya no corren los índices. `consultame` retirado (las partidas viejas pasan a «resuelven» en motor y «yo» en el resto). `augment.ts` borrado.
## Tabla de jefes, puesto 2026-2031 (`boss-table.ts`, código final del 25-12)
| Equipo y jefe | Promedio por año | Notas |
|---|---|---|
| Haas prolijo (6 semillas) | 8,7 8,5 8,0 6,2 6,3 6,3 | tope 75 → 93 %; ritmo contra la mediana −0,5 s → 0 |
| Haas dejado (6) | 8,3 9,8 10,8 10,5 10,5 10,7 | 4 despidos |
| Haas manirroto (3) | 9,0 10,0 10,7 10,3 11 11 | caja cerca de cero desde 2028 |
| Racing Bulls prolijo (3) | 5,7 7,0 7,7 4,3 8,3 6,3 | tope 82 → 98 %; no mejora parejo |
| Racing Bulls dejado (3) | 6,0 8,3 10,0 8,7 10,7 10,0 | 1 despido |
| Racing Bulls manirroto (3) | 5,3 8,3 9,0 7,3 10,7 10,7 | en rojo desde 2028 |
| Equipo nuevo prolijo (6) | 11,7 12 11,8 11,3 10,0 9,2 | ninguna administración ni despido |

Parrilla: grandes 98-100 % del tope, medianos 79-90 % en 2026 y 91-97 % en 2031; caja de los grandes 150-205 M; 9 corridas de 6 años con 6 campeones distintos.
## Bots tramposos (`tools/balance/bots.ts`, Alpine, 5 años × 3 semillas; puesto medio)
Ninguna receta le gana al equilibrado. Con el bot final: equilibrado 5,5 · siempre audaz 5,5 (con 10 semillas del bot anterior, 5,7 los dos) · obras al máximo 6,1 · firma todo patrocinio 6,1 · siempre seguro 6,1 · dos paradas siempre 6,2 · ingenieros al máximo 6,5 · nada al auto próximo 8,7. Con el bot anterior (equilibrado también 5,5): nunca repara 6,3 (2 despidos) · sólo piso 8,1 · alternado 8,2 · todo al año próximo 8,6 · sólo alerones 8,6 · tacaño 8,7 (3 despidos) · comprador compulsivo 8,7 (en rojo) · sólo peso 8,7 · dejado 8,7.
## Sin comprobar
- El concepto audaz no se volvió a medir en segundos después de bajarlo (sólo en puesto: iguala al equilibrado).
- Los 10 años y Haas en manos de la IA se midieron antes del arreglo de la butaca (`lendCar`); no se repitieron.
- Nueve recetas de `bots.ts` son del bot anterior (están marcadas arriba).
- Haas en manos de la IA a 10 años: 4 semillas, dos siguen últimas; tabla de jefes: Racing Bulls prolijo con 3 semillas no muestra mejora.
## Falta, en orden
(a) repetir los 10 años con el código final: `npx tsx tools/balance/season-report.ts --years 10 --seeds 3 > /tmp/sr.txt; python3 tools/balance/year-jump.py /tmp/sr.txt`; (b) edad media de la F1: sube de 28 a 29,8 en diez años (mirar cuántos debutan); (c) saltos de 5 o más puestos en un año: 5 % contra 1,7 % real; (d) autopsia con `Session.fork`, `SessionResult.orders` en noticias; (e) puesto por fecha en `archive` (PENDIENTES).
## Trampas
6 años ≈ 14 s por partida. Todo cambio que gaste azar mueve las semillas: comparar promedios de 3 a 6. `calib2026.json` nunca se importa en el juego. Cada invierno se copia ~35 % de la distancia al mejor: 0,1 s más de desarrollo por año valen ~0,3 s a los 3-4 años; la calidad técnica pesa más que la plata sola.
