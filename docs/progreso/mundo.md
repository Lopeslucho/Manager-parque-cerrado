# Progreso: mundo (src/core/mgmt/world/)
Hecho (compila): todo el módulo. ctx, content (puerta de textos), neighbors, vars, effects, climate, manager (18 rasgos), proposals (31), politics, rivals (S3), legal (M7), intel, news, commitments (I9), hooks, mail (chooseInbox), events, storylines, press, voices (M1), agenda (23 actividades), weekend (M8), horizon (siembra I6), documentary (M12), achievements (~65), index (subsystem + worldApi).
Pruebas: tests/mgmt/world.test.ts y world-season.test.ts (fixture con banco de prueba) pasaban 36 de 37 y se corrigió el -0; tools/balance/world-report.ts anda (3 equipos x 2 años).
Medido con banco de prueba: 1,6 decisiones por semana (máx. 5), 10 ruedas de prensa por año, 3-5 propuestas aprobadas por año, ninguna actividad supera el 25 % de las semanas.
Mejora (regla 18): rivalMoves.ts (los jefes rivales llaman, cobran, contestan), decisiones de peso al cuaderno (I1), un protagonista no acapara dos semanas.
En curso (24-dic, 2.ª reanudación): palabra de voto en el libro de compromisos (promiseVote) y pruebas de rivalMoves.
Falta: volver a correr pruebas e informe; activar wire.ts cuando entregue guion; informe final.
Decisiones:
- Reglas: `applyPassedProposals(s, regs)` la llama núcleo en cada nextRegs nuevo; lo aprobado para nextRegs vigente lo aplico yo. Sedes: extra.calendarAdd/calendarDrop, se cierran el 15-sep. 12.ª escudería no se puede aprobar.
- `climateMods(s,team)` → {pace,pit,reliability,dev}; `raceBoosts(s)` → {strategy,setup} 0-10 (los lee buildSession).
- chooseInbox despacha `biz:*` a business.handleBusinessAction(s,item,choice) y `people:*` a people.peopleAction(s,action,item).
- Agenda boardMeeting/ownerCall/sponsorEvent/sponsorHunt/financeReview → business.onAgenda(s,slot) → {outcomeKey,vars:{text,tier}}; la fecha va en flags['world:ag.<act>'] DESPUÉS de llamar.
- Noticias por writeNews(key,vars,rnd,last) con flags['nv.'+key]; preguntas por pickPress. Descalificar: penalties.disqualify. Renunciar: evento 'core:resign'.
- Comisión 2026 real: mayoría normal = 4 de 11 equipos + FIA + FOM; supermayoría = 6. Protesta: depósito 20.000 € (cuenta en el tope si se pierde); apelación + 5.000 €.
