# Encargo: geodatos

Construís los circuitos 3D reales para un simulador de mánager de F1 (three.js, PC y celular). Primero leé /home/user/manager-parque-cerrado/docs/REGLAS-AGENTES.md y el comentario de ids CircuitId en /home/user/manager-parque-cerrado/src/core/types/data.ts.

Fuentes accesibles ya comprobadas por red: 
- Ejes de pista: https://raw.githubusercontent.com/bacinger/f1-circuits/master/f1-circuits.geojson (40 circuitos, MIT) y https://github.com/TUMFTM/racetrack-database (CSV con x,y,ancho derecho/izquierdo y línea de carrera; LGPL-3.0).
- Elevación: https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png (hasta z15 donde haya).
- Edificios, agua, uso del suelo, calles, infraestructura (derivado de OSM, ODbL): Overture Maps en S3, https://overturemaps-us-west-2.s3.amazonaws.com/release/2026-12-16.0/ (GeoParquet; usá duckdb con httpfs/spatial desde PyPI y filtros por bbox; si duckdb no puede bajar sus extensiones, usá pyarrow con S3 anónimo y estadísticas de row groups).
- Satélite Sentinel-2 L2A en COG: https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/... (10 m, TCI.tif) — elegí escenas de verano/primavera sin nubes y atribuí Copernicus.
- Cobertura del suelo ESA WorldCover 10 m: https://esa-worldcover.s3.eu-central-1.amazonaws.com/ .
Herramientas en un venv propio (rasterio, pyproj, shapely, numpy, scipy, duckdb, pillow…). El pipeline va en /home/user/manager-parque-cerrado/tools/geo/ y debe ser reproducible con un comando por circuito y uno para todos.

Marco local: origen en el centro del bounding box del eje; proyección local métrica; **x = este, z = sur, y = altura** en metros (three.js, mano derecha, y arriba), y=0 en la altura mínima de la pista.

Salida por circuito en /home/user/manager-parque-cerrado/public/tracks/<circuitId>/ :
A) `track.json` (lo usan el motor de carrera y el render; objetivo < 250 KB), con:
 {id, version:1, lengthM (oficial aprox.), ds (paso ~4-5 m constante), n, closed:true,
  x[],y[],z[] (eje suavizado, muestreo uniforme por longitud de arco, SIN duplicar el primer punto, s=0 en la línea de meta y sentido real de marcha), wl[],wr[] (semiancho izq./der. en m, 10-15 m de ancho total según sector y circuito; Mónaco/Bakú angosto), bank[] (peralte en grados, + inclina hacia la derecha; Zandvoort T3/T14, Madring La Monumental, Indianápolis, etc.), k[] (curvatura firmada, + a la izquierda, suavizada, 1/m), rl[] (desplazamiento lateral de la línea de carrera, + a la izquierda, optimizado por mínima curvatura respetando anchos), rk[] (curvatura de la línea de carrera),
  sectors:[s1,s2] (fin de S1 y de S2 en metros), speedTrap: s, 
  corners:[{n, s (ápice), s0, s1, dir:'L'|'R', radius, name?}] con la numeración oficial,
  straightZones:[{s0,s1}] zonas de modo recta 2026 (rectas de más de ~3 s), overtakeDetect:s, overtakeActivate:s,
  grid:{poleSide:'L'|'R', slot0: s, spacing:8},
  pit:{side:'L'|'R', entryS, exitS, x[],y[],z[] (eje de la calle de boxes desde que se separa hasta que se une, paso ~4 m), lengthM, limitS0, limitS1 (metros dentro del pit lane donde rige el límite), boxS:[11-12 posiciones], garageSide}, 
  runoff:{ l:[], r:[] } (por punto o por tramos: tipo 'grass'|'gravel'|'asphalt'|'wall'|'sand'|'astro' y distancia a la barrera en m),
  kerbs:[{s0,s1,side}], start:{heading}, bbox, minY,maxY }
 La elevación real de la pista tiene que quedar bien suavizada (sin escalones del DEM) y coincidir con lo conocido (Spa ~100 m de desnivel, Interlagos ~40 m, COTA T1 ~40 m, etc.). El cierre debe ser perfecto y la autointersección de Suzuka (paso elevado) correcta en altura. En los circuitos sin CSV de TUMFTM los puntos de bacinger son escasos: densificá con spline y corregí radios para que la curvatura sea creíble (horquillas de radio realista, chicanes marcadas); ajustá con trazas de OSM si aparecen. Comprobá que la longitud quede a ±1 % de la oficial.
B) `scene.bin` + `scene.json` (objetivo total < 700 KB por circuito): mapa de alturas de ~5×5 km alrededor (malla p. ej. 256², más resolución cerca de la pista si conviene, cuantizada a 16 bits), con el terreno ajustado a la pista para que no la tape ni quede flotando; edificios (huella simplificada + altura + color/tipo cuantizados; priorizá cercanía y altura, tope ~2500), polígonos de agua (mar incluido: Mónaco, Bakú, Yas Marina, Jeddah, Miami, Singapur, Melbourne, Montreal), posiciones de árboles según WorldCover (tope ~12000, con tipo: templado, conífera, palmera, arbusto según región), calles principales, y `landmarks` hechos a mano por circuito (tipo + posición + rotación + escala) para hitos reconocibles: vuelta al mundo de Suzuka, Marina Bay Sands y el Flyer de Singapur, la Sphere y hoteles de Las Vegas, Torres de las Llamas de Bakú, hotel de Yas Marina, torre de COTA, puerto con yates de Mónaco, estadio Foro Sol de México, noria de Zandvoort/Bahréin torre, etc. Documentá el formato binario con precisión en tools/geo/FORMATO.md e incluí un lector TypeScript de referencia en /home/user/manager-parque-cerrado/src/render/geo/sceneFormat.ts (sin dependencias).
C) `ground.webp` 1024×1024 (< 250 KB): color del suelo satelital para el mismo cuadro, corregido de contraste y color para que se vea natural, con la pista vieja disimulada si molesta.
D) `/home/user/manager-parque-cerrado/public/tracks/index.json`: [{id,name,lengthM,elevation,bytes, outline: "path SVG de ~120 puntos normalizado a 0..100, orientado con el norte arriba"}] para dibujar miniaturas.

Circuitos: los 40 que hay en bacinger mapeados a los ids de CircuitId (28 obligatorios: todos los de 2026 y 2027 + imola, buenos-aires; el resto, si el pipeline anda, también). Empezá con 3 bien distintos (monza, monaco, spa), verificá en imagen (mapa 2D con la pista, línea de carrera, boxes, curvas numeradas y perfil de elevación; mirá las imágenes con Read), escribí track.json de esos tres PRIMERO y avisá a `main` con SendMessage en cuanto estén, porque el motor de carrera los espera. Después el resto. Podés usar hasta 3 procesos en paralelo para descargas.

Verificá circuito por circuito (longitud, sentido de giro, posición de meta, boxes del lado correcto, curvas numeradas bien). Créditos en docs/creditos/geodatos.md. Informe final breve con tabla de circuitos, tamaños y lo que quedó aproximado.
