# prueba (integración y prueba con clics) — 25/12/2026

## Jugado con clics (Alpine, PC)
- Título → nueva partida → firma → simulacro de muro → escritorio → guía (12 pasos) → correo → decisiones → días → tests → Australia.

## Arreglado
- **Sede 3D** en `fabrica/Obras.tsx`, cartel del duelo en celular, decoración del equipo propio en `SaveMeta` (título y cargar), campo `dice` en `audio/carrera.ts`.
- **El simulacro (lo primero que juega cualquiera) mandaba a boxes a los dos autos en la primera vuelta**: ahora corre hasta el final y el Safety Car te pregunta. Textos propios del simulacro. El mapa no queda tapado por la franja de largada.
- **Calendario trabado para siempre** si no contestabas una votación de la Comisión: `cerrarVotadas` (`app/store.ts`), voto la víspera y `noSePudo` (`app/advance.ts`).
- Textos: carta de bienvenida del directorio, «huecos» de agenda siempre igual, tests con nombre propio, remitente repetido.
