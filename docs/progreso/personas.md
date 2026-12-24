# personas (src/core/mgmt/people/)
Hecho: model.ts (medias, salario, interés, superlicencia), gen.ts (ficticios), seats.ts (setSeat, firmar/rescindir, cambio de año), drivers.ts (crecimiento, moral, fatiga, lesiones, retiro), market.ts (IA), commitments.ts (I9), staff.ts.
En curso: negotiation.ts → pit.ts → juniors.ts → academy.ts → wall.ts (I3, M3, M10) → index.ts → pruebas y tools/balance/people-report.ts.
Decisiones:
- Estado extra en flags `people:*`; pay drivers en `biz.payDriver.<id>` (lo lee negocio). Superlicencia: Anexo L 2026 (40 pts/3 años), verificado.
- team.drivers = titular contratado; cars[].driverId = quién corre hoy.
- Pedidos en correos: `people:<acción>:<args>` → peopleAction(s, action, item).
- Compromisos con métrica `people:*`: world.renegotiate debe llamar a people.renegotiateCommitment(s,id).
Scratch: /tmp/claude-0/s/446207330628/scratchpad/personas
