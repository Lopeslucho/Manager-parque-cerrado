# prueba (integración y prueba con clics) — 25/12/2026

## Jugado con clics (Alpine, PC)
- Título → nueva partida → firma → simulacro → escritorio → guía (12 pasos) → correo → decisiones → tests → **Australia entero** (prácticas, clasificación y carrera en el mapa con sonido, informe) → **China**: práctica, clasificación sprint y sprint. Consola limpia.
- Sonido en carrera: cada auto con su ingeniero (`ing1`, `ing3`), cada piloto con su voz (`pil4`, `pil1`), el muro (`ing2`) y dirección de carrera hablan.

- **Japón** en vivo; después, avance rápido hasta diciembre, documental, invierno y **2027 hasta Hungría**; cerrar y volver a abrir en cada tramo. Consola limpia.
- **Equipo propio** desde cero (Escudería Pampa): firma, simulacro, escritorio, cinco fechas; su decoración se ve en título y en partidas guardadas.

## Arreglado
- **Clasificación: tus autos no salían nunca si no dabas la orden.** Ahora los mandan los ingenieros salvo que lo apagues; se acuerda de lo que elegiste (`ingenieroEnClasi` en `carrera/sesion.ts`).
- **Grilla con lluvia en el pronóstico: después de elegir la goma había cuatro minutos de espera real.** `Vivo.largar()` contesta y sigue solo hasta la largada.
- **3D: la primera imagen era una pared** (la cámara de largada arrancaba apuntando al origen): `camera/shots.ts`. **Sede 3D**: no abría (`world/forest.ts`); ya se ve en Fábrica › Instalaciones.
- **Muro en ventanas de 1000 a 1330 px** (notebook, o el juego dentro de otra página): texto en vertical y números encimados. Reglas nuevas al final de `carrera.css`.
- **El simulacro mandaba a boxes a los dos autos en la primera vuelta**; ahora corre hasta el final y el Safety Car te pregunta.
- **Calendario trabado para siempre** si no contestabas una votación de la Comisión (`cerrarVotadas`, `noSePudo`).
- Después de la carrera, el botón de arriba en el informe lleva a la fábrica. Tiempo del ganador con horas. «Quedó parado» en prácticas.
- Cartel del duelo en celular, decoración del equipo propio en `SaveMeta`, campo `dice` en el audio, textos sueltos.
- La guía se cierra sola después de la segunda carrera; escenas del documental en orden de fecha; dos ofertas de documental casi iguales en la misma semana.
- De PENDIENTES: preguntas de la presentación del auto, `facts.ts`, «consultame», `posRound` y día de carrera, socio minoritario, noticia `fin.stake`, créditos.

## Falta, en orden
1. Celular (390 px) hasta la primera carrera.
2. Versión publicable con `csp.cjs` y una carrera con sonido y 3D.
