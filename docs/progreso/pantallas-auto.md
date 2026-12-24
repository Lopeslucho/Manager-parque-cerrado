# pantallas-auto (`auto`, `desarrollo`, `fabrica`, `motor`)
**Hecho:** `auto/` primera versión (Mapa, Brecha, Pieza, Mejoras) y `auto/comun.ts`, vocabulario y consultas que usan las cuatro pantallas.
**En curso:** capturas de `auto`. **Próximo:** `desarrollo`, `fabrica`, `motor`; después la segunda vuelta de defectos.
**Decisiones**
- Se muestra siempre lo que el equipo cree (`measured ?? expected`), nunca `stats`, `correlated` ni `hidden`.
- Los segundos salen de `lapValue`, `paceBreakdown`, `projectOutlook` y `designReport` (técnica); el cupo de motores, de `puAllowance` (núcleo).
- Detalle por ruta: `auto/<pieza|unidad>`, `desarrollo/<proyecto>|nuevo|nuevo-<pieza>|proximo`, `fabrica/<pieza|instalación>`, `motor`.
**Scratchpad:** /tmp/claude-0/s/446207330628/scratchpad/pantallas-auto/ (`mk.mts` arma partidas reales, `shot.mjs` captura con ellas, `*.json` partidas).
