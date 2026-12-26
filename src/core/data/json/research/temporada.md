# Temporada 2026: fuentes, calibración y estimaciones

Alcance: `teams.json`, `pu.json`, `drivers.json`, `staff.json`, `regs.json`, `sponsors.json`. Plantillas, staff y contratos son los conocidos a enero de 2026. Los niveles se calibraron con lo que pasó en 2026.
Validación: `python3 src/core/data/json/research/validar_temporada.py`.

## Ritmo de los equipos
Déficit de clasificación contra el mejor auto de la misma tanda, en %. Promedio entre mi cálculo sobre F1DB y `calib2026.json`. Inicio = primeras fechas; fin = últimas.

| # | Equipo | Inicio | Fin | Parada media (s) |
|---|---|---|---|---|
| 1 | Mercedes | 0,00 | 0,03 | 2,80 |
| 2 | McLaren | 0,50 | 0,40 | 2,91 |
| 3 | Ferrari | 0,50 | 0,60 | 2,73 |
| 4 | Red Bull | 0,76 | 0,27 | 2,78 |
| 5 | Alpine | 1,32 | 1,30 | 2,98 |
| 6 | Audi | 1,42 | 1,15 | 2,81 |
| 7 | Racing Bulls | 1,55 | 1,02 | 2,83 |
| 8 | Haas | 1,65 | 1,70 | 3,36 |
| 9 | Williams | 1,75 | 1,85 | 3,02 |
| 10 | Aston Martin | 2,75 | 2,45 | 2,93 |
| 11 | Cadillac | 2,85 | 2,80 | 3,45 |

- `car` más `pu` reproduce el déficit de inicio con error menor a 0,01 puntos, con la sensibilidad por área que pasó `tecnica` (`gen/teams_pu.py`). El reparto entre áreas (recta, curva lenta, etc.) es criterio propio sobre crónicas técnicas.
- Paradas: OpenF1, media de las detenciones de menos de 5 s. Su repositorio tiene licencia CC BY-NC-SA (no comercial): acá sólo quedan 11 promedios y 11 colores.
- Contra la pole de la sesión entera el déficit es mayor (Williams ~2,5; Aston ~3,75; Cadillac ~3,85) porque la pista mejora entre Q1 y Q3.

## Reglamento
Leído de los PDF de la FIA: 2026 sección B ed. 9 (1-oct-2026) y C ed. 21 (19-oct-2026); 2027 secciones A, D y E ed. 1, B y F ed. 2, C ed. 5 (10-dic-2026). Cada bloque de `regs.json` lleva su `source`.
- **2026:** Q 18/15/13 min, 22→16→10, pausas de 7 min. Tope de 215 M USD con 24 carreras. ATR de 70 a 115 %. Eléctrico 350 kW, batería 4 MJ, recarga 8,5 MJ por vuelta.
- **Ajuste de abril de 2026 (desde Miami):** recarga en clasificación de 8 a 7 MJ, recarga a fondo de 250 a 350 kW, 250 kW en sectores marcados.
- **2027:** 290 km, 10 sprints, térmico ~420 kW, eléctrico 300 kW (350 con adelantamiento), batería 4,5 MJ, vuelve el C6.
- **2028:** térmico ~450 kW, batería 5 MJ, artículo F4 nuevo para todo el desarrollo aerodinámico.
- **2030:** marco V8 2.1 turbo aprobado en diciembre de 2026 (150 kg, ~100 kW más 100 kW de adelantamiento).
- Mónaco 2026 no tiene mínimo especial de paradas (RaceFans, 28-feb-2026). El juego pedía dos hasta el 26/12/2026: corregido.
- **Tope desde 2027 (D4.1.2):** la base sigue en 215 M y sólo se ajusta por inflación: ~223 M. Integrar el motor descuenta 3 M entre 2026 y 2027 y otros 3 M entre 2027 y 2028 (D6.1.1.q).
- **GM** debuta con motor propio en 2030, con el V8; Cadillac sigue con Ferrari hasta 2029 (Motorsport, nov-2026).
- **Peso 2030:** la meta es unos 80 kg menos (The Race): 688 kg, estimado.

**Estimado en `regs.json`:** tope de gastos 2027-2030 (3 % anual), potencia térmica, masa y energía de 2030, multiplicadores `reset`, combustible por carrera (~75 kg), masa de neumáticos, reparto de premios y su bolsa (el real es confidencial), cambio euro/dólar, déficits del ADUO por motorista. 2029 repite 2028 por falta de texto aprobado.

## Pilotos
- 72 pilotos: 22 titulares, reservas y mercado. Carreras hasta fin de 2025 desde F1DB; coinciden con `history.json` en todos los récords comparables.
- Atributos y potencial: criterio propio sobre resultados 2023-2026.
- Contratos: The Race, Motor Sport Magazine y Formula1.com. Los equipos no publicaron la duración de Norris, Hülkenberg y Bortoleto: el año es estimado. Los contratos son los de enero de 2026: Albon y Wolff hasta fines de 2026, Stroll 2026 como mínimo, Leclerc 2027 como mínimo (Formula1.com; Crash dice 2029). Salarios: estimaciones de prensa.
- Puntos en la licencia a la primera carrera: Formula1.com. Bottas arrastra 5 puestos de sanción.
- Categorías 2026 verificadas: WEC (inscriptos y Le Mans), IMSA, IndyCar, Super Formula y Fórmula E.
- Doohan figura libre: Haas lo anunció el 3 de febrero de 2026.
- Superlicencia: 40 significa habilitado; el resto es estimación.

## Staff
- 207 personas: 154 en equipos y 53 libres. Los ids con `x-` son ficticios.
- **Confirmados con fuente de 2025-26:** jefes de equipo, directores técnicos, ingenieros de carrera, Schmitz, Jain, Singh, Courtenay, Cridelich, Smeets, Rueda, Perrone, Lowe, Dreyer, Kakuda, Gualtieri, Hodgkinson, Rocquelin, McNish, Gandolfi, Teixeira, McQuilliam, Tomlinson, O'Blenes, Hooper, Redding.
- **Puesto real conocido, sin fuente que lo confirme para 2026:** Wait, Meadows, Deane, Murphy, Stevenson, Hall, Hughes, Caller, Knowles, Sanders, Giorgetti, Dennington, Bower, Slack, Battiston, Sordo, y los jefes de mecánicos Cherry y Stevenson (Audi).
- **Jefes de aerodinámica, diseño y rendimiento:** salen de notas de prensa encontradas por búsqueda; no todas dicen si el cargo seguía en enero de 2026.
- **Encajes a los puestos del juego:** Nielsen (director general de Alpine) como director deportivo, Krack como jefe de rendimiento de Aston, Hynes (Cadillac) y McNish (Audi) en academia, Hooper, Cherry, Stevenson (Audi) y Redding como jefes de mecánicos. Binotto, Resta, Cowell, Symonds y Adami quedan como segundos en su puesto; el juego usa al primero de la lista.
- Santi es el ingeniero de Hamilton (Adami dejó el puesto el 16 de enero de 2026). Owen avisó el 20 de enero que se va: contrato hasta 2026.
- Libres reales: algunos pueden tener trabajo fuera de la F1. Atributos, sueldos y vencimientos del staff son estimados.

## Patrocinadores
74 marcas inventadas. No hice búsqueda de marcas registradas una por una; cambié las que reconocí como reales.
