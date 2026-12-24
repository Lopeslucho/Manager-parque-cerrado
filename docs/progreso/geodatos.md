# geodatos (circuitos 3D) — cierre 24/12/2026, para quien siga sin otro contexto

## Estado
- **Hecho:** `public/tracks/<id>/track.json` de los 24 circuitos de 2026 + imola (≤ 114 KB c/u) y `public/tracks/index.json` (25 miniaturas).
- **No existe todavía ninguna escena:** ni `scene.json`/`scene.bin`, ni `ground.webp`, ni `src/render/geo/sceneFormat.ts`, ni `tools/geo/FORMATO.md`. Sólo está el descargador de fuentes (`scene_src.py`), probado con monza y monaco.
- **Sin trazado:** portimao e istanbul (tienen config, fallan porque OpenF1 no da vueltas: `ref.Ref` → `laps[0]` vacío; hay que permitir `R=None`), sepang, buenos-aires, paul-ricard (bacinger lo dibuja al revés: `rev=True`), hockenheim, nurburgring, kyalami, estoril, mugello, magny-cours, indianapolis (sin config en `circuits.py` ni lista manual de curvas).

## Cómo se corre (Python 3.13)
```
python3 -m venv ~/geo && . ~/geo/bin/activate && pip install -r tools/geo/requirements.txt
export GEO_CACHE=~/geo/cache GEO_SRC=~/geo/dl      # fuera del repo; si no, usa el scratchpad de la sesión vieja
tools/geo/todos.sh                 # todo: fuentes + trazados + índice + control (HILOS=2 por defecto)
tools/geo/todos.sh monza spa       # sólo ésos; índice y control abarcan todos
PYTHONPATH=tools/geo python tools/geo/validar.py          # sólo control numérico
PYTHONPATH=tools/geo python tools/geo/scene_src.py monza  # baja fuentes de escena e imprime conteos
```
Imagen de control por circuito: `$GEO_CACHE/../img/t-<id>.png` (planta, curvas, boxes, altura, velocidad): **mirarla siempre**. Logs: `$GEO_CACHE/log/p_<id>.log`.
El caché actual (1,5 GB) está en `/tmp/claude-0/s/446207330628/scratchpad/circuitos/cache` y se pierde con la máquina; se vuelve a bajar solo. No probé una corrida completa con el caché vacío.

## Módulos de `tools/geo/`
`circuits.py` config por circuito (ancho `w`/`wseg`, `so` largada, `side` boxes, `banks` peraltes, `ro` escapatorias, `tunnels`, `corners` manuales) · `fuentes.py` ejes y numeración · `of1.py` OpenF1 · `osm.py` Overpass · `ref.py` línea medida → marco local · `axis.py` eje y proyección `Proj` · `geom.py` suavizado, trazada, vuelta teórica · `build_track.py` arma track.json · `index.py` · `validar.py` · `overture.py`, `dem.py`, `scene_src.py` fuentes de la escena.

## Qué se baja y de dónde
| Dato | Fuente | Uso | Licencia |
|---|---|---|---|
| Eje | bacinger/f1-circuits; TUMFTM/racetrack-database; OSM `highway=raceway` (Overpass; overpass-api.de corta seguido, anda el espejo maps.mail.ru) | track.json | MIT; LGPL-3.0; ODbL |
| Línea real, altura, meta, sectores, boxes, grilla | api.openf1.org | track.json | **CC BY-NC-SA 4.0 (no comercial)** |
| Posición y número de curvas | api.multiviewer.app | track.json | **sin licencia conocida** |
| Edificios, agua, calles, uso de suelo | Overture (S3, lector propio por rangos) | escena | ODbL |
| Tribunas, árboles, muelles, barreras | OSM/Overpass | escena | ODbL |
| Terreno | Copernicus GLO-30 (S3); terrarium donde falta (Bakú) | escena | libre con atribución |
| Tipo de suelo | ESA WorldCover 2021 | escena | CC BY 4.0 |

**Ojo:** las reglas del proyecto piden sólo licencias redistribuibles y el repo es público. OpenF1 y MultiViewer no cumplen claramente; lo tiene que decidir el usuario. Detalle en `docs/creditos/geodatos.md`.

## track.json (metros; x=este, z=sur, y=arriba; y=0 en el punto más bajo)
- Arrays de `n` puntos cada `ds` m, `s=i*ds`, `lengthM=n*ds` = longitud oficial. Izquierda = (tz, −tx) con t la tangente en (x,z).
- `x,y,z` eje; `wl,wr` semianchos; `bank` grados (+ cae a la derecha); `k` curvatura (+ izquierda); `rl` desvío de la trazada (+ izquierda) y `rk` su curvatura.
- **s=0 es la línea de cronometraje.** La largada está `startOffset` m adelante (Monza 309); por eso `grid.slot0` puede ser > 0 y las filas de atrás van hacia s menores (módulo `lengthM`).
- `sectors`, `speedTrap`, `corners[{n,s,s0,s1,dir,radius,name?}]`, `straightZones`, `overtakeDetect/Activate`, `kerbs`, `start.heading`=atan2(dz,dx), `bbox`=[x0,z0,x1,z1].
- `pit`: `entryS/exitS` en s de pista; `limitS0/limitS1/boxS` en metros **sobre la calle de boxes**; `x,y,z` propios; 12 puestos.
- `runoff.l/r` tramos {s0,s1,type,dist}; `runoff.dl/dr` distancia a la barrera por punto. `tunnels` [{s0,s1}] (Mónaco). `street`.
- `geo{lat0,lon0,scale,y0}`: toda capa de escena debe pasar por `axis.Proj(lat0,lon0,scale)`; altura local = cota − `y0`.

## Qué quedó flojo
Medido: largo (exacto en los 25, porque se escala ≤ 1-2 % para que dé), cantidad de curvas (coincide en los 25), altura, sectores. Vi la imagen de los 24 de 2026 (la mayoría en baja resolución); no los comparé contra foto satelital.
- **baku, singapore, las-vegas:** vuelta teórica 8-9 % más rápida que la pole real (el resto, hasta 6 %): el eje redondea esquinas o el ancho es excesivo. En baku las curvas 8 y 9 caen en el mismo punto.
- **Eje corrido** para que la línea real entre en la pista: monaco 7,8 m, baku 6,8, singapore 6,0, las-vegas 5,5, spa 4,8 (máximos).
- **Boxes encimados con la pista:** la calle mide 12 m de ancho y su centro queda a sólo 3-5 m del borde de pista en madring, las-vegas, singapore, montreal, jeddah, zandvoort y albert-park. Separarla o angostarla en `build_pit`.
- **madring:** las 22 curvas las numeré yo a partir de la curvatura y los nombres de `circuits.json`; sin confirmar con un plano oficial.
- **albert-park:** pequeño quiebre en la zona rápida entre curvas 8 y 9.
- **Estimado a mano, no medido:** anchos, peraltes, escapatorias, pianos y barreras. **suzuka:** falta confirmar el gálibo del cruce.

## Formato de escena (DISEÑO, sin implementar; ajustarlo con quien haga `src/render/world`)
- `scene.json`: `version`, `box` (cuadrado ±h centrado en 0; h = `scene_src.boxes()`, ≥ 2500 m), tabla de secciones {nombre, tipo, offset, cantidad, escala} y listas legibles: `landmarks` {type,name,x,y,z,rot,h,params}, tribunas {polígono, frente, altura, filas, techada}, puentes sobre pista {s, ancho, gálibo}, túneles.
- `scene.bin`: gzip (se lee con `DecompressionStream`), little-endian. Secciones: (1) terreno cercano ~512² en 16 bit, fila 0 = norte; (2) terreno lejano ±11 km ~150²; (3) clase de suelo 512² u8; (4) edificios: polígono, altura, base, clase, techo (tope ~4000); (5) agua: anillos + nivel; (6) árboles x,z,altura,tipo (tope ~14000); (7) calles: polilínea + ancho + clase; (8) muelles y barcos.
- Terreno: ya bajado al nivel de pista en el corredor de ±25 m y fundido en 40-60 m; en el cruce de Suzuka manda el tramo bajo. GLO-30 incluye copas y techos: filtrar y ajustar al promedio de altura de la pista. Nunca árboles dentro de pista + escapatoria.
- `ground.webp` 2048² del mismo cuadrado, norte arriba, y `ground_near.webp` (~1,2 km). Fotos candidatas, **licencias sin verificar**: PNOA (España), NAIP/USGS (EE. UU.), PDOK (Países Bajos), basemap.at (Austria), IGN (Francia), GSI (Japón); en el resto, Sentinel-2. Nada de Esri ni Google.
- Presupuesto: scene.bin ~1,5 MB y ground.webp ~700 KB por circuito.

## Qué sigue, en orden
1. Decidir el tema de licencias de OpenF1/MultiViewer.
2. Escribir `sceneFormat.ts` + `FORMATO.md` y el armador `scene.py` (parte de `scene_src.load/overture/osm_near/worldcover/dem_grid`); probar con monza, monaco y spa; después el resto de 2026.
3. Lugares emblemáticos a mano: noria de Suzuka, Marina Bay Sands y Flyer, Sphere, Flame Towers, hotel de Yas Marina, torre de COTA, puerto de Mónaco, Foro Sol, etc.
4. `ground.webp`. 5. Corregir lo flojo. 6. Circuitos de 2027 y extras.
