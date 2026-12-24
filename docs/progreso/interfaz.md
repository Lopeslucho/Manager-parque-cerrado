# interfaz (ui-base)

**Hecho**
- `src/ui/kit/` completo, con `EntityLink`/fichas, `Causes`, `ChoiceList`, `LinkRow`. Muestrario en `/?muestra#muestrario`.
- `src/app/` completo (store, api, saves, cloud, router, advance, milestones, raceLoop, audio, prefs, devState). `src/main.tsx`, `src/ui/App.tsx`.
- `src/ui/shell/` (riel, barra, avanzar, panel de días, buscador, atajos, barra de celular).
- `src/ui/screens/registry.ts` + stubs de las pantallas ajenas. `docs/UI-GUIA.md`.

**En curso:** mis pantallas (título, nueva, escritorio, correo, calendario, opciones, cargar, desafíos, créditos).

**Falta:** ayuda contextual de la jefa de gabinete, simulacro de muro, 8 rondas de capturas (van 2 sobre el kit), probar en vivo precinto, guardado y raceLoop.

**Decisiones:** tablas con `slot` para celular; dentro de una fila-botón los nombres no son botón (`InButton`); colores de gráficos se resuelven de variables CSS.

**Capacidades que `main` debe declarar al publicar:** db, user, downloads.

**Scratchpad:** `/tmp/claude-0/s/446207330628/scratchpad/interfaz/` (`shot.mjs` saca capturas y detecta desborde; Vite en 5317, pid en `vite.pid`).
