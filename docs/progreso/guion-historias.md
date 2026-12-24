# Progreso: guion-historias (src/content/)
Hecho: text.ts, fx.ts, cast.ts, vars.ts, cond.ts, voices.ts (M1), storylines/ (32 historias: garaje 5, pilotos 8, tecnica 9, poder 10), tests/content/story.test.ts.
En curso (en este orden): events/ (130+) → inbox/ + INDICE.md → agenda.ts + weekend.ts (M8) → notebook.ts (I1), commitments.ts (I9), houseRules.ts (M3), wall.ts (I3), documentary.ts (M12) → scenarios, achievements, boards → pasada de mejora.
Cantidades hoy: 32 historias · 0 sucesos · 0 plantillas de correo.
Decisiones:
- Contrato con mundo: exporta EVENTS (src/content/events), STORYLINES (src/content/storylines), AGENDA, ACHIEVEMENTS, actorVars (vars.ts), voces {good,bad} con {hecho} y MOMENTS (clave → textos). Acciones separadas por coma.
- `outcome` de una etapa final = frase corta en minúscula, legible: sale en el documental como {final}.
- Las `reply` sólo usan variables básicas y de actores (no las de `vars()` propias).
- Las voces fijas se nombran con variables ({mecanico}, {cocinero}…), nunca con el nombre escrito.
- Dilemas personales: la pista dice quién gana y quién pierde, sin adjetivar.
- Falta en mundo: acción `promise:<tipo>` (la usa juvenil-tentado).
