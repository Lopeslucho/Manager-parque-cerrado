# Pendientes cruzados (de los informes de cierre)
- **Antes de publicar:** confirmar los términos de uso de OpenF1 (en el repo sólo hay constantes derivadas).

## De geodatos (24/12/2026)
- **Usuario/main:** decidir si se acepta OpenF1 (CC BY-NC-SA, no comercial) y MultiViewer (sin licencia conocida) como base de `public/tracks/*/track.json` en un repo público.

## De guion-prensa (25/12/2026)
- **main:** las muestras de `node_modules/.cache/parque` son viejas y dicen «Marta Lindqvist» (la jefa de gabinete es Signe Halvorsen): rehacerlas con `npx tsx src/app/muestra.mts`.

## De nucleo (25/12/2026)
- **prueba, `src/app/advance.ts` y `carrera/index.tsx`:** ya están en el núcleo el plan del simulacro (`buildDrill`, los dos primeros en seco), el cierre de la carta de voto (`resolveVote`) y `expires` = víspera de la votación. Con eso `mustDecide` pregunta dos días antes: el `votoDe(i) ? 1 : 0` ya puede ser 0. Lo de `cerrarVotadas` sigue haciendo falta sólo para partidas guardadas antes.
- **prueba, caja de Alpine:** es lo buscado. El dueño arma en enero el año entero suponiendo que se gasta en desarrollo; si nadie construye, esa plata queda. En enero siguiente pone menos (Alpine sin jefe: 72 → 32 → 8 M; caja 94, 94, 97 M). Los asuntos repetidos del correo ya varían.

## De prueba (25/12/2026)
