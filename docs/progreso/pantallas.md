# pantallas (todo `src/ui` y `src/app`, menos `raceLoop.ts` y `audio.ts`)
Nota única: reemplaza a `pantallas-mundo.md` y `pantallas-equipo.md`. Kit y patrones: `docs/UI-GUIA.md`. Base y armazón: `interfaz.md`.

**Estado (25/12):** todas las pantallas existen; ninguna dice «se está armando».

## Hecho en esta tanda
- **`documental`**: afiche del año (foto de satélite real de `public/tracks/<id>/foto.webp` con el trazado alineado) y función a pantalla completa (`Cine.tsx`): avanza sola, pausa, anterior/siguiente, flechas y espacio, y abajo el año como línea de tiempo con la curva del campeonato. `planos.ts` arma el guion (qué se ve en cada momento) y tapa agujeros de más de 75 días con «La caída» / «El salto» u otro momento. El año en curso sale como «avance». Rutas `documental/<año>:season|fired`. Probado con clics: 2026, 2027, despido, y a 390.
- **`logros`**: vitrina con copas torneadas y placas dibujadas (`Trofeo.tsx`), «lo que tenés más cerca» con la cuenta de cada uno (`avance.ts`, repite las condiciones de `core/mgmt/world/achievements.ts`). Ruta `logros/<id>`. Un logro nuevo del núcleo aparece solo en el último estante; su dibujo va en `PIEZA`.

## Cómo probar
Servidor único en :5317 (no levantar otro ni frenarlo). En `/tmp/claude-0/s/446207330628/scratchpad/pantallas-2/` (temporal): `shot.mjs <partida> "ruta1,ruta/param" pc|m|xs|hd` (capturas en `cap/`, avisa desborde y errores; `FULL=1`, `TAG=`), `act.mjs <partida> <ruta> <nombre> [tamaño] <<< "código"` (clics: `p, shot(n), val(expr con s y t), click, btn, log`), `hoja.py <columnas> <ancho> <salida> capturas…`. Cortan la recarga de Vite. Partidas en `fx/`: alpine-pr y alpine-jul (julio 2026), ferrari-abr, mercedes-oct, cadillac-feb, alpine-despido, merc-28 (sin equipo, dos años archivados).
