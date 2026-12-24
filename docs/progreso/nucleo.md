# nucleo (src/core/mgmt/*.ts, src/core/data/index.ts)
Hecho y compila: data/index, hooks, common, subsystems, defaults, bridge, regs, standings, penalties, season, quickResult, debrief, records, weekend, stewards (M6, M7), newgame, career, scenarios.
En curso: decisions (I1) → horizon (I6) → advance → save → api → primera corrida completa.
Próximo: calibrar quickResult, season-report, bots (I8), pruebas en tests/mgmt, drill (I10), autopsia (M5).
Decisiones:
- `advanceDay` frena en la fecha del GP con `weekend`; sin equipo, las carreras se simulan solas.
- El motor real entra por `simulateWeekend(s, run, geom)`; hoy corre `quickSession`.
- Flags propios con prefijo `core:` (shutdown, parte, nextCal, seasonEnd, gridDrop, rk, fp1, venue, keepVenue, rainSeason).
- Fixtures que quedan: juniors, juniorSeries, names (pasar a ./json/ cuando existan).
