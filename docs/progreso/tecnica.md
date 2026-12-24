# tecnica (src/core/mgmt/tech/)
Hecho: los 18 módulos compilan y `index.ts` ya exporta `subsystem` y `techApi` (dejó de ser stub). augment, circuits, lapgain, parts, level, facilities, finance, mails, atr, develop, factory, track, nextcar (I7), pu, ai, audit (I5), init, extras.
En curso: calibración con temporadas simuladas. Primera corrida 2026: desarrollo 0,5-1,0 s por equipo y ~20 % de piezas que no correlacionan (bien); toda la IA elegía concepto audaz (mal, corrigiéndose).
Próximo: pruebas en tests/mgmt/tech*.test.ts, tools/balance/tech-report.ts, docs/creditos/tecnica.md, pasada de mejora (regla 18), informe.
Decisiones:
- `stats` de una pieza = aporte total REAL (oculto); se muestra `measured ?? expected`. En proyectos y previsión, `expected` = delta.
- La verdad del proyecto se sortea al empezar (`hidden`), no al terminar. La etapa se deduce de workDone (mundo lo empuja con devBoost).
- Noticias: evento 'world:news' {key,vars,about}. Celos: `team.tech.asym`. Concepto: se revela al terminar los tests.
- Reglas FIA usadas: ATR 320/2000 por período, ADUO 2-4 % = 1 mejora, >4 % = 2; motorista antes del 1/6; sin límite aparte de capex.
- Mientras `business/index.ts` sea stub, finance.ts usa una cuenta propia equivalente.
Arnés: /tmp/claude-0/s/446207330628/scratchpad/tecnica/sim (sync.sh copia src; t2.ts corre temporadas: semilla, años, equipo).
