# Pendientes cruzados (de los informes de cierre)
- **Antes de publicar:** confirmar los términos de uso de OpenF1 (en el repo sólo hay constantes derivadas).

## De geodatos (24/12/2026)
- **Usuario/main:** decidir si se acepta OpenF1 (CC BY-NC-SA, no comercial) y MultiViewer (sin licencia conocida) como base de `public/tracks/*/track.json` en un repo público.


## De nucleo (25/12/2026)
- **prueba, caja de Alpine:** es lo buscado. El dueño arma en enero el año entero suponiendo que se gasta en desarrollo; si nadie construye, esa plata queda. En enero siguiente pone menos (Alpine sin jefe: 72 → 32 → 8 M; caja 94, 94, 97 M). Los asuntos repetidos del correo ya varían.

## Del usuario y de los documentos externos (26/12/2026)
- **Celular (usuario):** incómodo en prácticas, clasificación y carrera. Arreglado: la pista desaparecía al volver de otra solapa y se encimaban los dos autos en práctica. Falta el rediseño de `screens/carrera` en celular (sale de un prototipo que apruebe el usuario).
- **Estrategia (usuario):** en dificultad 2 de 4 siente que una buena estrategia rinde poco. Sin medir: comparar plan bueno contra plan malo con el mismo auto y las mismas semillas.
- **Por integrar:** 20 sucesos de segunda temporada (condiciones nuevas en `cond.ts`: temporada cerrada en el equipo, recorte de túnel, cambio técnico, 2027 con 10 sprints, puesto contra objetivo), 8 desafíos y numeración propia de curvas (`tools/geo/build_track.py` usa `corners` también para pianos, escapatorias, peraltes y zonas de adelantamiento: hay que regenerar).
- **Curvas propias:** `tools/geo/curvas_propias.json` guarda la numeración propia (9 de 25 circuitos, controlados contra `k`: orden, lado y pico). Todavía no la usa nadie: conectarla en `build_track.py` cuando estén los 25 y regenerar todo de una vez.
- **Albert Park:** el eje zigzaguea de 2440 a 2760 m, donde el mapa 2026 no numera curvas.
- **Mónaco:** unos 10 pases netos por carrera contra 4 reales; el eje zigzaguea en el túnel (1640 a 1810 m).
- **Sin uso:** `crisisDone` (texts.ts) y `CABINET_HELP` (voices.ts).
