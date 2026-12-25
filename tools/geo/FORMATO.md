# Escena real de un circuito: `public/tracks/<id>/`

La arma `python tools/geo/scene.py <id> …` (antes, `scene_src.py <id>` baja y guarda en caché las fuentes). La lee `src/render/geo/sceneFormat.ts`.
Ejes: x = este, z = sur, m, con el mismo origen que `track.json`. Alturas en m respecto del `y` de la pista.

## escena.bin (gzip)
`'PCE1'` · u32 largo del encabezado · encabezado JSON (relleno a múltiplo de 4) · datos.
Encabezado: `h` media caja cercana (m) · `far` media caja lejana · `nn`/`nf` lado de las grillas · `mar` nivel del mar o null · `tribunas` [ax,az,bx,bz,fondo,alto,nombre] con la pista a la derecha de a→b · `puentes` [s,ancho,vx,vz,tipo] · `sec` {nombre: [tipo, desplazamiento, cantidad]}.

| sección | contenido |
|---|---|
| `cerca`, `lejos` | alturas int16 en dm, diferencia con el vecino de la izquierda; fila 0 = norte |
| `edifN/V/H/C` | puntos por anillo · x,z ×4 (int16) · alto en dm · clase (0 casa, 1 departamentos u oficinas, 2 industrial, 3 chico, 4 torre, 5 religioso, 7 techo solo) |
| `aguaN/V/T` | anillos de agua; bit 0 mar, bit 1 isla del anterior |
| `pileN/V`, `muelleN/V` | piletas, muelles |
| `arbol` | x,z ×4 de árboles mapeados |
| `autos` | x,z ×4, ángulo ×1000 de autos estacionados |

## Imágenes (norte arriba, WebP)
- `suelo.webp` 2048²: R bosque · G pavimento o ciudad · B seco o arena · A = 1 − agua.
- `foto.webp` 1024² (caja cercana) y `lejos.webp` 1024² (caja lejana, A = 1 − agua): color real del suelo, sin nubes.

## Fuentes y licencias
Ver `docs/creditos/pista3d.md`. Los datos OSM y Overture son ODbL: el crédito tiene que verse en el juego.

## calles.bin (JSON con gzip; opcional)
Lo arma `python tools/geo/calles.py <id> …` con la caché de Overture, a 330 m de margen. Lo lee `src/render/world/streets.ts`.
`{v, k, calles: [[tipo, ancho, radio inicial, radio final, [x, z, …]]], verde, arena, plaza}` · x,z en m × `k`; `verde`, `arena` y `plaza` son listas de polígonos.
