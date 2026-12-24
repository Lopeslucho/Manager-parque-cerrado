# motor-estrategia (src/core/engine: clima, dirección de carrera, estrategia, puesta a punto, prácticas/clasificación)
- Hecho: weather.ts, setup.ts, racecontrol.ts, stratmodel.ts (planes por programación dinámica), wall.ts (lo que ve el muro), lapsim.ts (whatIf, llegada esperada, autopsia M5), strategy.ts (Brain: IA + autos del jugador), insight.ts, decisions.ts. Compilan; falta probarlos con el motor real.
- En curso: planner.ts/practice.ts/quali.ts → EVENTOS.md → tests strat-* → calibración con el motor completo.
- Cruces de goma: salen de waterLoss (CROSS en weather.ts: intermedio 0,095, lluvia 0,477 de agua en la línea).
- Decisiones: rainProb = prob. DIARIA (ventana de 2 h = ×0,55); radar «honesto»; la IA nunca ve el futuro ni datos ocultos.
- Enviado a motor-fisica: notas de enganche + propuesta de COMPOUNDS (paso 0,30 %, desgaste ×1,25 por escalón).
- tools/balance/strat-common.ts arma SessionConfig con equipos y pilotos reales. Pistas de prueba: PC_DEVTRACKS=/tmp/claude-0/s/446207330628/scratchpad/motor/tracks
- Scratchpad: /tmp/claude-0/s/446207330628/scratchpad/motor-estrategia (p1.ts planes, fit.ts calibración, w1/s1 clima y setup)
