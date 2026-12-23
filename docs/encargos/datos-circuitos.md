# Encargo: datos-circuitos

Sos el investigador de circuitos y calendarios para un simulador de mánager de F1 realista. Primero leé /home/user/manager-parque-cerrado/docs/REGLAS-AGENTES.md y /home/user/manager-parque-cerrado/src/core/types/data.ts.

Hoy es diciembre de 2026. Verificá con WebSearch (cargala con ToolSearch si hace falta) y con el agente web-fetch; no confíes en tu memoria para 2026/2027.

Escribí en /home/user/manager-parque-cerrado/src/core/data/json/ :
1. `calendar2026.json`: RawRound[] con el calendario 2026 ORIGINAL de 24 fechas tal como estaba aprobado antes de empezar la temporada (el juego arranca en enero de 2026; si alguna fecha se canceló o movió en la realidad, dejala como estaba planeada y anotalo en el informe). Sprints reales, compuestos reales de Pirelli 2026 donde se conozcan.
2. `calendar2027.json`: RawRound[] con el calendario 2027 oficial de 24 fechas (con Portimão y Estambul, 10 sprints: Bahréin, Australia, Japón, Canadá, Mónaco, Gran Bretaña, Italia, Brasil, Catar, Abu Dabi; confirmalo). Compuestos estimados.
3. `circuits.json`: RawCircuit[] de TODOS los ids listados en CircuitId (los de 2026, 2027 y los extra, que el juego usará en calendarios futuros). Cuidá especialmente: lengthM y laps oficiales, refPole 2026 real si se corrió (las poles 2026 difieren de 2025), pérdida en boxes, límite de velocidad en boxes, probabilidad de SC/VSC/roja a partir de estadísticas publicadas, desgaste según fichas de Pirelli, facilidad de adelantamiento, clima mensual realista (el mes del GP y los vecinos), nombres reales de curvas. Para los extra, estimá con reglamento 2026 a partir de su último GP o de categorías equivalentes; para Buenos Aires usá el trazado que corresponda al proyecto actual del Autódromo Oscar y Juan Gálvez.
4. `/home/user/manager-parque-cerrado/research/circuitos.md`: fuentes, estimaciones, y por circuito 2-3 datos útiles para el motor (zonas de modo recta 2026, sectores aproximados, lado de la pole, particularidades de estrategia).
5. `sessionTimes.json`: horarios locales típicos de un fin de semana normal y uno sprint 2026 y duración de cada sesión.

Validá con un script (ids, laps*length≈305 km salvo Mónaco, climas presentes para el mes de cada GP). Informe final breve con dudas.
