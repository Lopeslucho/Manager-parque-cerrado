# motor-fisica (src/core/engine: física, neumáticos, energía, bucle de sesión)
- Hecho: track, physics, laptime (calibración por circuito contra refPole), tyres, energy, pace, car, sim (bucle 0,1 s), fight, incidents, pits, frame, result, session, modules. **`createSession` corre una carrera completa (Monza, 22 autos).**
- En curso: rendimiento (4,6 s → meta < 1,5 s por carrera), calibración estadística (adelantamientos, errores, fallas), clasificación y prácticas con el planner real.
- Falta: tests/engine/*.test.ts, tools/balance/engine-report.ts, docs/creditos/motor-fisica.md, pasada de mejora (regla 18).
- Perillas estadísticas en src/core/engine/tune.ts; físicas en physics.ts (BASE, MAP).
- modules.ts conecta los módulos reales; brain y planner pasan de stubs a los de motor-estrategia cuando existan.
- Scratchpad: /tmp/claude-0/s/446207330628/scratchpad/motor (of1/ = OpenF1 2026, run1.ts, dbg.ts, stats.ts).
