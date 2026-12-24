# motor-estrategia (src/core/engine: clima, dirección de carrera, estrategia, puesta a punto, prácticas/clasificación)
- Hecho y corriendo con el Sim real: weather, setup, racecontrol, stratmodel (planes por programación dinámica), wall (lo que ve el muro), lapsim (whatIf, llegada esperada, autopsia M5), strategy (createBrain), insight, decisions, quali + practice + planner (createPlanner).
- createPlanner: listo; falta que motor-fisica lo sume a modules.ts (avisado).
- En curso: sanciones por carrera, paradas, órdenes de equipo de la IA; después decisiones con auto del jugador, EVENTOS.md, tests strat-*, bots I8.
- Cruces de goma: CROSS en weather.ts, derivados de waterLoss (intermedio 0,095, lluvia 0,477 de agua en la línea).
- Decisiones: rainProb = prob. DIARIA (ventana de 2 h = ×0,55); radar «honesto»; la IA nunca ve el futuro ni datos ocultos.
- Medir: `PC_DEVTRACKS=… npx tsx tools/balance/strat-run.ts [semillas] [circuitos] [--wet] [-v]` (carreras) y `strat-quali.ts Q|SQ|FP2 [semillas] [circuitos]`.
- Pistas de prueba: PC_DEVTRACKS=/tmp/claude-0/s/446207330628/scratchpad/motor/tracks
- Scratchpad: /tmp/claude-0/s/446207330628/scratchpad/motor-estrategia (p1.ts planes, fit3.ts calibración de gomas, prof.sh perfil, w1/s1 clima y setup)
