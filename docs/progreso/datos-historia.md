# datos-historia: terminado
**Hecho** (en `src/core/data/json/`)
- `history.json` 195 KB: 1950-2025, nada posterior. `meta.notes` explica cada criterio.
- `strategyStats.json` 41 KB: 2019-2025, método en `meta.method`.
- `calib2026.json` 53 KB: resultados reales de 2026. No importarlo en el juego.
- `docs/creditos/datos-historia.md`.

**Rehacer:** `tools/history/fetch.sh <trabajo>` y después `python3 -I tools/history/build_{history,strategy,calib2026}.py <trabajo>` (necesita PyYAML).
**Verificar:** `python3 -I tools/history/verify.py <trabajo>/rel/x` (JSON del release f1db v2025.24.2). Última corrida: 590 valores, 0 diferencias.

**Decisiones**
- Pole: 1.º en la grilla; en los fines de semana con sprint de 2022, el más rápido de la clasificación. Coincide con f1db.
- Largadas de escuderías: grandes premios, no autos. Puntos de escuderías: los del campeonato de constructores.
- Rachas: se cortan si el piloto falta a un GP; las 500 Millas no cuentan.
- Paradas: sin pases por boxes detrás del SC, sin cambios con bandera roja, sin Qatar 2023/2025 ni Mónaco 2025 (paradas impuestas).
- Fuera de todo: Bélgica 2021 y Sakhir 2020.

**Flojo:** muestras de 1 a 5 carreras en varios circuitos; 6 carreras de 2019 sin estado de pista; `overtakes` cuenta netos por vuelta.
**Scratchpad:** `/tmp/claude-0/s/446207330628/scratchpad/historia/` (f1db, ti, rel, caché).
