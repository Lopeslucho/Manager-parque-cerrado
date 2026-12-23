# circuitos (datos de circuitos y calendarios)
**Hecho:** `circuits.json` (37), `calendar2026.json`, `calendar2027.json`, `sessionTimes.json` escritos y validados (primera versión completa).
**En curso:** verificar con fuentes directas (OpenF1, fichas Pirelli, F1.com, Wikipedia): pérdida en boxes, fichas de neumáticos, nombres de curvas, clima.
**Falta:** `research/circuitos.md`, `docs/creditos/circuitos.md`.
**Regenerar:** `python3 -s <scratch>/src/build.py` y `src/sess.py`; validar con `python3 -I <scratch>/src/valid.py`. No editar los JSON a mano: los datos están en `src/base.py`.
**Scratch:** `/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/` (of1/, power/, wiki/, web/, src/).
**Decisiones:** clima = normales de estación 1991-2020 (Wikipedia) + NASA POWER para viento; rainProb = prob. diaria de lluvia ≥1 mm; trackMax = asfalto a pleno sol de media tarde; clima de los 12 meses para todos los circuitos.
