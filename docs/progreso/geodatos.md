# geodatos (circuitos 3D)
**Pipeline:** `tools/geo/` (axis → ref/of1 → build_track → scene → index). Config por circuito: `tools/geo/circuits.py`.
**Hecho:** track.json de monza y spa (eje OSM/TUMFTM, línea real, altura, meta, sectores, boxes y grilla medidos con OpenF1).
**En curso:** track.json de monaco y del resto de 2026; después escena (terreno, edificios, agua, árboles, suelo).
**Regenerar:** `. <scratch>/venv/bin/activate; PYTHONPATH=tools/geo python tools/geo/build_track.py <id>` y `python tools/geo/index.py`.
**Scratch:** `/tmp/claude-0/s/446207330628/scratchpad/circuitos/` (venv, cache/, dl/, img/t-<id>.png = control visual).
**Decisiones:** s=0 = línea de cronometraje; la largada está `startOffset` m más adelante (Monza 309, Spa 124), por eso `grid.slot0` puede ser > 0. Escala local ≤1 % para que la longitud sea la oficial.
