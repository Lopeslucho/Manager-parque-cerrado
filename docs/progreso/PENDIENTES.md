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
- **Curvas propias:** `tools/geo/curvas_propias.json` tiene la numeración propia de los 25 circuitos (423 curvas), controlada contra `k`: orden, lado y pico. Todavía no la usa nadie: falta conectarla en `build_track.py` y regenerar curvas, pianos, escapes, peralte y puntos de adelantamiento de una vez, y después volver a medir los pases. Interlagos va con 15 curvas, como la FIA. Fuentes y dudas: https://claude.ai/artifact/QL5mv3utbEEXaQUxADwHTV.
- **Albert Park:** el eje zigzaguea de 2440 a 2760 m, donde el mapa 2026 no numera curvas.
- **Mónaco:** unos 10 pases netos por carrera contra 4 reales; el eje zigzaguea en el túnel (1640 a 1810 m).
- **Sin uso:** `crisisDone` (texts.ts) y `CABINET_HELP` (voices.ts).
- **Cuadrilla de boxes:** ahora es una sola para los dos autos, como en la realidad.
- **Desafíos nuevos (8), calibrados:** https://claude.ai/artifact/84bvkQWXYyn68WgLjgg6Kd. En Mercedes, Red Bull y McLaren no decidir nada rinde igual o mejor que gestionar prolijo: averiguar por qué antes de sumarlos.
- **Correos técnicos y de personal:** los 48 (3 variantes cada uno) están en `src/content/inbox/tecnica.ts` y `personal.ts`, controlados con `fill()`. **Todavía no los usa nadie.** Cada clave dice de qué línea sale, qué trae cada variable y qué partes cambian. Al conectarlos:
  - Elegir una variante y usarla para asunto, texto y partes; reemplazar cada `{parte}` antes de `fill()`.
  - Pasar a mano `{pos}` (atr, pitBlame) y `{edad}` (scoutFind, reviewSeats): ya existen con otro sentido. En `scoutFind`, sacar la rotación propia de 5 asuntos.
  - Montos con `dinero()`: crashTestFailed, puAssigned y puOwnReady hoy salen sin moneda.
  - Nombrar al motorista y no al modelo del motor: puAssigned, puAduo, puUpgrade y puDecide. Los firma "Motorista" y hablan como el equipo: pasar a Dirección técnica.
  - "la ojeo" → "el ojeo" en vacancy y promoteInternal.
  - Los otros cinco técnicos (`nextcar.ts` 108 y 113; `facilities.ts` 111, 132 y 134) están en `tecnica2.ts`. En facilityDone, `{efecto}` sale de llamar a `EFFECT[key](...)`: no copiar el texto. conceptOpen usa los nombres de los tres conceptos de la pantalla.
  - `EFFECT.pitTraining` se contradice por debajo de nivel 6: "entrena con lo justo: menos errores y paradas más parejas".
- **Estrategia real, para comparar:** https://claude.ai/artifact/RGTu2rA5vrsy5RwAosan2t. El costo de parada del juego coincide con 2025 (diferencia de hasta 1 s), salvo Spa: 18,3 s contra 20,5 s medidos. En 2026 las paradas reales cuestan algo más. No copiar la tabla al repo: no está claro qué derechos tienen los tiempos.
