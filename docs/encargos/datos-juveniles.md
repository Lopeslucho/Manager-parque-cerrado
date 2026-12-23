# Encargo: datos-juveniles

Sos el investigador de categorías formativas para un simulador de mánager de F1. Primero leé /home/user/manager-parque-cerrado/docs/REGLAS-AGENTES.md y /home/user/manager-parque-cerrado/src/core/types/data.ts.

La carrera del jugador empieza en ENERO DE 2026. Hoy es diciembre de 2026: la temporada 2026 de F2 y F3 ya terminó; usá sus resultados para calibrar niveles y potencial, pero la grilla debe ser la del inicio de 2026. Verificá con WebSearch (cargala con ToolSearch si hace falta) y con el agente web-fetch; no confíes en la memoria.

Escribí:
1. `/home/user/manager-parque-cerrado/src/core/data/json/juniors.json`: RawDriver[] con las grillas completas de F2 2026 (22) y F3 2026 (30), más ~25 promesas reales de Fórmula Regional/F4/otras (series 'OTHER') de 2026, sólo pilotos de 16 años o más a enero de 2026. Incluí academia F1 real, equipo, fecha de nacimiento real, atributos realistas en escala común con F1 (F3 medio ~50-58, F2 medio ~60-66, campeón de F2 ~72-76) bien diferenciados, `potential` creíble según trayectoria (pocos 90+), superLicencePoints reales estimados, `career` de F1 en cero salvo que corresponda.
2. `/home/user/manager-parque-cerrado/src/core/data/json/juniorSeries.json`: {f2:{teams:[{id,name,nat,colors:[hex,hex],level 0-100}], calendar2026:[{circuit (ids de CircuitId), dates}], points sprint y feature, reglas de grilla invertida, nº de autos}, f3:{...}, superLicence:{tabla de puntos por posición y categoría, mínimo exigido}, costs:{asiento F2 y F3 en M USD}}.
3. `/home/user/manager-parque-cerrado/src/core/data/json/names.json`: bancos de nombres para generar pilotos y staff ficticios en temporadas futuras: por nacionalidad (al menos 30, con fuerte presencia de Argentina y países con automovilismo), {nat, weight, firstM:[...40+], firstF:[...20+], last:[...50+]}. Evitá que las combinaciones más frecuentes sean celebridades.
4. `/home/user/manager-parque-cerrado/research/juveniles.md`: fuentes y estimaciones.

Validá con un script (ids únicos, edades, rangos, conteos). Informe final breve con dudas.
