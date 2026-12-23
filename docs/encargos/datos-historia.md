# Encargo: datos-historia

Preparás los datos históricos de la F1 para un simulador de mánager. Primero leé /home/user/manager-parque-cerrado/docs/REGLAS-AGENTES.md y /home/user/manager-parque-cerrado/src/core/types/data.ts.

Fuente principal: f1db (github.com/f1db/f1db, CC BY 4.0). La API de GitHub sin credenciales puede devolver 403; probá la página de releases (https://github.com/f1db/f1db/releases/latest redirige al tag) y bajá el asset JSON o CSV del release que incluya hasta 2025 (o más nuevo). Si hace falta, clonado superficial del repo.

Generá en /home/user/manager-parque-cerrado/src/core/data/json/ :
1. `history.json` (compacto, objetivo < 350 KB): 
   - `seasons`: [{year, driverChampion:{name,nat,constructor}, constructorChampion, races, driversTop10:[{name,nat,constructor,points,wins}], constructorsTop10:[{name,points,wins}]}] 1950-2025.
   - `driverRecords`: top 60 por cada ranking (victorias, podios, poles, vueltas rápidas, puntos, largadas, títulos), con nombre, nat, valor y si sigue activo en 2026 (con id slug 'nombre-apellido' si está activo).
   - `constructorRecords`: ídem top 30 (y `teamId` de juego para los equipos 2026 que correspondan).
   - `gpWinners`: por circuito (ids de CircuitId de data.ts) los últimos 12 ganadores {year, driver, constructor, pole}.
   - `youngest/oldest` y otros récords curiosos (victoria más joven, más cambios de líder, remontadas, etc.) calculables con los datos.
2. `strategyStats.json`: a partir de los pit stops y resultados 2019-2025 de f1db, por circuito: media de paradas por auto en seco, tiempo medio de parada en pit lane, tasa de abandono, vueltas típicas de la primera parada, media de posiciones ganadas/perdidas por auto (proxy de adelantamientos), % victorias desde la pole, y distribución de la diferencia de clasificación (déficit % del P5, P10, P15, P20 respecto de la pole) por temporada 2022-2025. Esto calibra el motor de carrera, así que cuidá la calidad y documentá el método.
3. Si el release trae 2026 completo: `calib2026.json` con, por carrera 2026: pole (s), déficits % de clasificación por equipo (mejor auto), vuelta media de carrera del ganador, vuelta rápida, número de abandonos con causa, paradas por auto, posición de largada vs. llegada. Sólo para calibración interna.
4. `/home/user/manager-parque-cerrado/docs/creditos/datos-historia.md`.

Los scripts de extracción van en /home/user/manager-parque-cerrado/tools/history/. Verificá contra hechos conocidos (títulos de Schumacher, Hamilton, Verstappen, campeón 2025, etc.). Informe final breve con tamaños de archivo y las cifras clave de calibración (media de abandonos, déficits, paradas).
