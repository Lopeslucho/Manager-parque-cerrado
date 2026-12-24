# personas (src/core/mgmt/people/)
Hecho y compila: model, gen, seats, drivers, market, commitments (I9), staff, negotiation, scouting, pit, crews, juniors, academy, dynamics (M3, I3, M10, M2), actions, augment, index. tests/mgmt/people.test.ts en verde. tools/balance/people-report.ts (20 años).
En curso: calibrar 20 años (nivel de grilla, sueldos, staff) y pasada de mejora contra referencias reales.
Falta: docs/creditos/personas.md, prueba de temporada, informe final.
Decisiones:
- Estado extra en flags `people:*`; pay drivers en `biz.payDriver.<id>` (lo lee negocio). Superlicencia: Anexo L 2026 (40 pts/3 años), verificado.
- team.drivers = titular contratado; cars[].driverId = quién corre hoy.
- Pedidos en correos: `people:<acción>:<args>` → peopleAction(s, action, item).
- Compromisos con métrica `people:*`: world.renegotiate debe llamar a people.renegotiateCommitment(s,id).
- I3: el motor debe emitir al resolver una decisión `type:'decision'`, data {choice, recommended, right?}. M10: evento con data.podiumGuest = staffId.
- seats.ts avisa el cambio de asiento sin importar subsystems.ts (armaba un ciclo al cargar).
- La interfaz lee por `api`: consultas extra tipadas en people/augment.ts.
Scratch: /tmp/claude-0/s/446207330628/scratchpad/personas (b1/b2 = corridas de balance)
