# pantallas-gente (src/ui/screens/{pilotos,mercado,personal,academia,boxes})
Hecho: `pilotos/gente.ts` (textos de respaldo, lecturas del estado y puerta `ask()` a personas).
En curso, en este orden: mercado → pilotos → personal → academia → boxes. Después, segunda vuelta con capturas.
Decisiones:
- Título de cada pantalla = la respuesta («Te falta un piloto para 2027»), no el nombre de la sección.
- `mercado/<x>`: x es una solapa (butacas, mesa, pilotos, personal, personal:<puesto>, ojeadores) o el id de una persona.
- personas ya sumó a `peopleApi`: releaseCost, offerReading, pitCrews, crewFor, chemistry, etc. (people/augment.ts).
- Partidas de prueba reales: scratchpad `pantallas-gente/fx/*.json` (generadas con fix.ts) y capturas con shot.mjs.
