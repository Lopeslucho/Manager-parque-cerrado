# Progreso: guion-historias (src/content/)
Hecho: text.ts (fill/t), fx.ts (efectos), cast.ts (elenco + ocho voces), vars.ts (variables del guion), cond.ts (condiciones y actores).
En curso (en este orden): voices.ts (M1) → storylines/ → events/ → inbox/ + INDICE.md → agenda.ts + weekend.ts (M8) → notebook.ts (I1), commitments.ts (I9), houseRules.ts (M3), wall.ts (I3), documentary.ts (M12) → scenarios, achievements, boards → tests/content/story.test.ts.
Decisiones:
- Contrato con mundo: exporta EVENTS (src/content/events), STORYLINES (src/content/storylines), AGENDA, ACHIEVEMENTS, actorVars (vars.ts). Acciones separadas por coma.
- `outcome` de una etapa final = frase corta en minúscula, legible («la tregua duró hasta fin de año»): sale en el documental como {final}.
- Las `reply` sólo usan variables básicas y de actores (no las de `vars()` propias).
- Las voces fijas se nombran con variables ({mecanico}, {cocinero}…), nunca con el nombre escrito.
- Dilemas personales: la pista dice quién gana y quién pierde, sin adjetivar.
