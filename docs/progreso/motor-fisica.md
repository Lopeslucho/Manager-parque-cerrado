# motor-fisica (src/core/engine: física, neumáticos, energía, bucle)
- Hecho: internal.ts (contrato con motor-estrategia), descarga OpenF1 2026 en scratchpad/motor/of1 (dl.py la retoma; dl.log).
- En curso: track.ts, laptime.ts, tyres.ts, energy.ts, pace.ts, session.ts.
- Próximo: análisis de telemetría (scratchpad/motor/*.py) → constantes; pruebas tests/engine; tools/balance/engine-report.ts.
- Decisiones: tick 0,1 s; perfil de velocidad por auto × nivel de agarre × masa; factor de agarre por circuito calibrado a refPole; adelantamientos semiguiados (decisión probabilística, ejecución física).
