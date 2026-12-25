# prueba (integración y prueba con clics) — 25/12/2026

## Jugado con clics
- **Alpine, PC:** título → nueva partida → firma → simulacro → escritorio → guía → correo → decisiones → tests → Australia y Japón con clasificación y carrera en vivo (mapa) → China con sprint en vivo y carrera delegada → avance rápido hasta diciembre → documental → invierno → 2027 hasta Hungría. Se cerró y se volvió a abrir en cada tramo.
- **Equipo propio:** Escudería Pampa desde cero, simulacro y cinco fechas delegadas. Su decoración se ve en título y en partidas guardadas.
- **Celular (390 px):** de la partida nueva a la vuelta 32 de Australia. Pantallas sin desborde.
- **Sonido (Alpine, mapa):** en las líneas que sonaron, cada auto usó su ingeniero (`ing1`, `ing3`) y hablaron el muro (`ing2`) y dirección de carrera. Los pilotos tienen voz propia asignada (`pil4`, `pil1`), pero no se registró ninguna frase suya sonando.
- **3D:** grilla de China, sede, y la largada y el primer tramo del simulacro en movimiento (versión publicable, dibujado por software: no dice nada de la fluidez).
- **Versión publicable** (`dist`, marco aislado con CSP estricta, PC 1100×700): título, partida de Alpine, simulacro entero con sonido y 3D, escritorio, cerrar, volver y Continuar. El simulacro son 12 vueltas; un fin de semana entero no se corrió ahí.

## Arreglado
- **Clasificación:** tus autos no salían si no dabas la orden. Ahora los mandan los ingenieros salvo que lo apagues (`ingenieroEnClasi`, `carrera/sesion.ts`).
- **Grilla con lluvia en el pronóstico:** después de elegir la goma había casi cuatro minutos de espera real. `Vivo.largar()` sigue solo hasta la largada.
- **3D:** la primera imagen era una pared (`camera/shots.ts`). La sede no abría (`world/forest.ts`); ya se ve en Fábrica › Instalaciones.
- **Muro en ventanas de 1000 a 1330 px:** texto en vertical, números encimados y cartel del duelo cortado (`carrera.css`).
- **Simulacro:** mandaba a boxes a los dos autos en la primera vuelta.
- **Decisiones:** en el simulacro y hasta la primera carrera frenan el reloj en cualquier nivel, como pide el diseño.
- **Calendario trabado** si no contestabas una votación de la Comisión (`cerrarVotadas`, `noSePudo`).
- **Informe:** el botón de arriba lleva a la fábrica; tiempo del ganador con horas; en prácticas dice «quedó parado» o «chocó».
- **Guía:** se cierra sola después de la segunda carrera; en el celular se achica fuera del escritorio. El resumen de avance no tapa otras pantallas. Documental en orden de fecha. Dos ofertas de documental ya no se repiten.
- **Celular:** cartel del duelo, desborde en «Antes de la clasificación» y en Desarrollo, margen del mapa (este último, sin mirar en pantalla).
- **De PENDIENTES:** campo `dice`, `SaveMeta.livery`, preguntas de la presentación, `facts.ts`, «consultame», `posRound` y día de carrera, socio minoritario, noticia `fin.stake`, créditos.

## Falta, en orden
1. Carrera entera en 3D en una PC con placa de video: fluidez y cámaras.
2. Oír a los pilotos por radio en una carrera.
3. Celular: final de la primera carrera, informe y semana siguiente; mirar el margen nuevo del mapa.
4. Rehacer las muestras con `npx tsx src/app/muestra.mts`.
5. Mirar en pantalla lo arreglado sin ver: línea del socio minoritario en Directorio, guía que se cierra sola, orden del documental, resumen de avance al cambiar de pantalla, vista 3D ancha en ventana angosta.

El núcleo contestó lo del correo (los asuntos ya varían) y la caja de Alpine (es lo buscado).
