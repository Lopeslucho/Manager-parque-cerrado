# circuitos (datos de circuitos y calendarios)
**Hecho:** `circuits.json` (37), `calendar2026.json`, `calendar2027.json`, `sessionTimes.json`, verificados con fuentes directas; `research/circuitos.md`; `docs/creditos/circuitos.md`.
**En curso:** nada. Encargo cerrado.
**Segunda pasada:** pérdida en boxes rehecha con tres fuentes; fichas Pirelli y Brembo oficiales; SC/VSC con porcentajes de F1.com; nombres de curvas corregidos; clima de Monza; récord de Austria.
**Licencias:** OpenF1 y TracingInsights/RaceData son no comerciales. Se reemplazaron por TracingInsights MIT/Apache y F1.com; ningún valor final sale de ellas.
**Regenerar:** `python3 -s <scratch>/src/build.py`, `src/sess.py` y `src/doc.py` (research); validar con `python3 -I <scratch>/src/valid.py`. No editar los JSON a mano: los datos están en `src/base.py`.
**Scratch:** `/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/`.
**Decisiones:** rainProb = prob. diaria de lluvia ≥1 mm; trackMax = asfalto a pleno sol de media tarde; 12 meses por circuito; compuestos 2027 = 2026.
**Pendiente de fuente:** compuestos 2027, lado de la pole, nombres de curvas de Buenos Aires.
