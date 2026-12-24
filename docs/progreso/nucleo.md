# nucleo (src/core/mgmt/*.ts, src/core/data/index.ts)
Hecho y compila: data/index (todo con JSON reales), hooks, common, subsystems, defaults, bridge, regs, standings, penalties, season, quickResult, debrief, records, weekend, stewards (M6, M7), newgame, career, scenarios (12), decisions (I1), horizon (I6), advance, save, whatif (I10, M5), api, augment.
Probado: temporada 2026 completa con los cuatro subsistemas reales, sin NaN ni excepciones. 10 temporadas sólo con tecnica real, sin errores (11 s).
quickResult calibrado contra 2026 real: mec 11,3 %, acc 4,9 %, paradas 1,54, adelantamientos 44, pole gana 52 %, SC 51 %, VSC 42 %, roja 14 %.
En curso:
- tests/mgmt/core.test.ts: 6 de 12 pasaban; 5 fallan por tiempo límite (perfilar advance y simulateWeekend) y 1 porque el simulacro o la autopsia modifica la partida (ver scratchpad/nucleo/diff.ts).
- Correr season-report a 10 años con todos los subsistemas y revisar dominio (Mercedes ganaba 9 de 10 sin personas ni negocio), caja, fichajes y despidos.
Próximo: bots tramposos (I8), motor real en season-report cuando exista engine/session.ts, equipo propio y desafíos revisados jugando.
Decisiones:
- `advanceDay` frena en la fecha del GP con `weekend`; sin equipo, las carreras se simulan solas.
- El motor real entra por `simulateWeekend(s, run, geom)`; hoy corre `quickSession`.
- `subsystems()` es función, no constante: hay ciclos de importación.
- Flags propios con prefijo `core:` (shutdown, parte, nextCal, seasonEnd, gridDrop, rk, rkMail, fp1, venue, keepVenue, rainSeason, dsq, drills).
Scratchpad: /tmp/claude-0/s/446207330628/scratchpad/nucleo (cal.ts calibración, t1.ts una temporada, diff.ts).
