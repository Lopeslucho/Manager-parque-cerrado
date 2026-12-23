# Progreso: mundo (src/core/mgmt/world/)
Hecho: contratos cerrados con nucleo, negocio, personas, guion-historias y guion-prensa (abajo). `ctx.ts` (lectura de situación).
En curso: motores (efectos, acciones, sucesos, historias, agenda, prensa, noticias, política, clima, logros, mánager).
Decisiones:
- Reglas: `applyPassedProposals(s, regs)` la llama núcleo en cada nextRegs nuevo; lo aprobado para nextRegs vigente lo aplico yo. Sedes: extra.calendarAdd/calendarDrop, se cierran el 15-sep. 12.ª escudería no se puede aprobar.
- `climateMods(s,team)` → {pace,pit,reliability,dev}; `raceBoosts(s)` → {strategy,setup} 0-10 (los lee buildSession).
- chooseInbox despacha `biz:*` a business.handleBusinessAction(s,item,choice) y `people:*` a people.peopleAction(s,action,item).
- Agenda boardMeeting/ownerCall/sponsorEvent/sponsorHunt/financeReview → business.onAgenda(s,slot) → {outcomeKey,vars:{text,tier}}; la fecha va en flags['world:ag.<act>'] DESPUÉS de llamar.
- Noticias por writeNews(key,vars,rnd,last) con flags['nv.'+key]; preguntas por pickPress. Descalificar: penalties.disqualify. Renunciar: evento 'core:resign'.
- Comisión 2026 real: mayoría normal = 4 de 11 equipos + FIA + FOM; supermayoría = 6. Protesta: depósito 20.000 € (cuenta en el tope si se pierde); apelación + 5.000 €.
